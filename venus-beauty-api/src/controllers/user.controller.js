// Perfil do cliente (área logada) e consulta de clientes (área admin).
const User = require('../models/User');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { pick, escapeRegex, getPagination, buildPagination } = require('../utils/helpers');
const { PAID_STATUS } = require('../services/order.service');

// ---------- Cliente ----------

// GET /api/users/me
exports.getProfile = asyncHandler(async (req, res) => {
  res.json(req.user);
});

// PUT /api/users/me
exports.updateProfile = asyncHandler(async (req, res) => {
  const data = pick(req.body, ['name', 'phone', 'address']); // e-mail, senha e role não mudam aqui
  if (data.address) data.address = pick(data.address, ['street', 'number', 'complement', 'neighborhood', 'city', 'state', 'zipCode']);
  req.user.set(data);
  await req.user.save();
  res.json(req.user);
});

// PATCH /api/users/me/password
exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) throw new AppError('Senha atual incorreta', 400);
  user.password = req.body.newPassword; // o model criptografa
  await user.save();
  res.json({ message: 'Senha alterada com sucesso' });
});

// ---------- Admin ----------

// GET /api/admin/customers?search=&active=true&page=1
exports.listCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { role: 'customer' };
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  if (req.query.active === 'true' || req.query.active === 'false') filter.active = req.query.active === 'true';

  const [data, total] = await Promise.all([
    User.find(filter).select('-cart -favorites').sort('-createdAt').skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ data, pagination: buildPagination(total, page, limit) });
});

// GET /api/admin/customers/:id  (dados + resumo de compras)
exports.getCustomer = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: 'customer' }).select('-cart');
  if (!customer) throw new AppError('Cliente não encontrado', 404);

  const [stats] = await Order.aggregate([
    { $match: { user: customer._id, status: { $in: PAID_STATUS } } },
    { $group: { _id: null, totalSpent: { $sum: '$total' }, ordersCount: { $sum: 1 } } },
  ]);
  const recentOrders = await Order.find({ user: customer._id })
    .sort('-createdAt').limit(10).select('orderNumber total status createdAt');

  res.json({
    customer,
    stats: { totalSpent: stats ? Math.round(stats.totalSpent * 100) / 100 : 0, paidOrders: stats ? stats.ordersCount : 0 },
    recentOrders,
  });
});

// PATCH /api/admin/customers/:id/status  { active: false }
exports.setCustomerStatus = asyncHandler(async (req, res) => {
  if (typeof req.body.active !== 'boolean') throw new AppError('Informe "active" como true ou false', 422);
  const customer = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'customer' },
    { active: req.body.active },
    { new: true }
  ).select('-cart -favorites');
  if (!customer) throw new AppError('Cliente não encontrado', 404);
  res.json(customer);
});
