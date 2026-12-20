// Pedidos: checkout e histórico do cliente; gerenciamento pelo admin.
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { pick, escapeRegex, getPagination, buildPagination } = require('../utils/helpers');
const orderService = require('../services/order.service');

// ---------- Cliente ----------

// POST /api/orders  { shippingAddress, paymentMethod, couponCode? }  -> usa o carrinho do usuário
exports.create = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(req.user._id, {
    shippingAddress: pick(req.body.shippingAddress || {}, ['street', 'number', 'complement', 'neighborhood', 'city', 'state', 'zipCode']),
    paymentMethod: req.body.paymentMethod,
    couponCode: req.body.couponCode,
  });
  res.status(201).json(order);
});

// GET /api/orders
exports.listMine = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user._id };
  const [data, total] = await Promise.all([
    Order.find(filter).sort('-createdAt').skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ data, pagination: buildPagination(total, page, limit) });
});

// GET /api/orders/:id  (só o dono vê)
exports.getMine = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Pedido não encontrado', 404);
  res.json(order);
});

// PATCH /api/orders/:id/cancel  (cliente só cancela enquanto está "pendente")
exports.cancelMine = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Pedido não encontrado', 404);
  if (order.status !== 'pendente') {
    throw new AppError('Este pedido não pode mais ser cancelado. Fale com a loja', 400);
  }
  res.json(await orderService.changeOrderStatus(order, 'cancelado', 'Cancelado pelo cliente'));
});

// ---------- Admin ----------

// GET /api/admin/orders?status=&search=&from=2026-01-01&to=2026-12-31&page=
exports.listAdmin = asyncHandler(async (req, res) => {
  const { status, search, from, to } = req.query;
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (status) filter.status = status;
  if (search) filter.orderNumber = new RegExp(escapeRegex(search), 'i');
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00`);
    if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999`);
  }

  const [data, total] = await Promise.all([
    Order.find(filter).populate('user', 'name email').sort('-createdAt').skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ data, pagination: buildPagination(total, page, limit) });
});

// GET /api/admin/orders/:id
exports.getAdmin = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone');
  if (!order) throw new AppError('Pedido não encontrado', 404);
  res.json(order);
});

// PATCH /api/admin/orders/:id/status  { status, note? }
exports.updateStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Pedido não encontrado', 404);
  res.json(await orderService.changeOrderStatus(order, req.body.status, req.body.note));
});
