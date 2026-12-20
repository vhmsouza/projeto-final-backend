// Dashboard e relatórios do admin, usando aggregation do MongoDB.
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Feedback = require('../models/Feedback');
const asyncHandler = require('../utils/asyncHandler');
const { PAID_STATUS } = require('../services/order.service');

const TIMEZONE = 'America/Sao_Paulo';
const r2 = (n) => Math.round((n || 0) * 100) / 100;

const revenuePipeline = (match) => [
  { $match: { status: { $in: PAID_STATUS }, ...match } },
  { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
];

// GET /api/admin/dashboard
exports.summary = asyncHandler(async (req, res) => {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const lowStockLimit = Number(process.env.LOW_STOCK_LIMIT || 5);

  const [customers, products, activeProducts, byStatus, allTime, thisMonth, lowStock, recentOrders, unreadFeedbacks] =
    await Promise.all([
      User.countDocuments({ role: 'customer' }),
      Product.countDocuments(),
      Product.countDocuments({ active: true }),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.aggregate(revenuePipeline({})),
      Order.aggregate(revenuePipeline({ createdAt: { $gte: startOfMonth } })),
      Product.find({ active: true, stock: { $lte: lowStockLimit } }).select('name stock images').sort('stock').limit(10),
      Order.find().sort('-createdAt').limit(5).populate('user', 'name email').select('orderNumber total status createdAt user'),
      Feedback.countDocuments({ read: false }),
    ]);

  const total = allTime[0] || { revenue: 0, orders: 0 };
  const month = thisMonth[0] || { revenue: 0, orders: 0 };

  res.json({
    customers,
    products: { total: products, active: activeProducts },
    orders: {
      total: byStatus.reduce((s, x) => s + x.count, 0),
      byStatus: Object.fromEntries(byStatus.map((x) => [x._id, x.count])),
    },
    revenue: {
      total: r2(total.revenue),
      thisMonth: r2(month.revenue),
      ordersThisMonth: month.orders,
      averageTicket: total.orders ? r2(total.revenue / total.orders) : 0,
    },
    lowStock,
    recentOrders,
    unreadFeedbacks,
  });
});

function parsePeriod(query) {
  const to = query.to ? new Date(`${query.to}T23:59:59.999`) : new Date();
  const from = query.from ? new Date(`${query.from}T00:00:00`) : new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);
  return { from, to };
}

// GET /api/admin/reports/sales?from=2026-11-01&to=2026-11-30&groupBy=day|month
exports.salesReport = asyncHandler(async (req, res) => {
  const { from, to } = parsePeriod(req.query);
  const format = req.query.groupBy === 'month' ? '%Y-%m' : '%Y-%m-%d';

  const rows = await Order.aggregate([
    { $match: { status: { $in: PAID_STATUS }, createdAt: { $gte: from, $lte: to } } },
    {
      $group: {
        _id: { $dateToString: { format, date: '$createdAt', timezone: TIMEZONE } },
        revenue: { $sum: '$total' },
        discounts: { $sum: '$discount' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const data = rows.map((x) => ({
    period: x._id,
    revenue: r2(x.revenue),
    discounts: r2(x.discounts),
    orders: x.orders,
    averageTicket: r2(x.revenue / x.orders),
  }));
  const totalRevenue = data.reduce((s, x) => s + x.revenue, 0);
  const totalOrders = data.reduce((s, x) => s + x.orders, 0);

  res.json({
    period: { from, to },
    totals: { revenue: r2(totalRevenue), orders: totalOrders, averageTicket: totalOrders ? r2(totalRevenue / totalOrders) : 0 },
    data,
  });
});

// GET /api/admin/reports/top-products?from=&to=&limit=10
exports.topProducts = asyncHandler(async (req, res) => {
  const { from, to } = parsePeriod(req.query);
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);

  const data = await Order.aggregate([
    { $match: { status: { $in: PAID_STATUS }, createdAt: { $gte: from, $lte: to } } },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        name: { $first: '$items.name' },
        quantity: { $sum: '$items.quantity' },
        revenue: { $sum: '$items.subtotal' },
      },
    },
    { $sort: { quantity: -1 } },
    { $limit: limit },
  ]);

  res.json({ period: { from, to }, data: data.map((x) => ({ ...x, revenue: r2(x.revenue) })) });
});
