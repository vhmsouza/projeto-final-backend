// Cupons: validação pelo cliente (prévia do desconto no carrinho) e CRUD administrativo.
const Coupon = require('../models/Coupon');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { pick } = require('../utils/helpers');
const { getCartDetails } = require('../services/cart.service');

const FIELDS = ['code', 'description', 'discountType', 'value', 'minOrderValue', 'maxDiscount', 'expiresAt', 'usageLimit', 'active'];

// POST /api/coupons/validate  { code }  -> carrinho recalculado com o desconto
exports.validate = asyncHandler(async (req, res) => {
  res.json(await getCartDetails(req.user._id, req.body.code));
});

// GET /api/admin/coupons
exports.list = asyncHandler(async (req, res) => {
  res.json(await Coupon.find().sort('-createdAt'));
});

// POST /api/admin/coupons
exports.create = asyncHandler(async (req, res) => {
  res.status(201).json(await Coupon.create(pick(req.body, FIELDS)));
});

// PUT /api/admin/coupons/:id
exports.update = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new AppError('Cupom não encontrado', 404);
  coupon.set(pick(req.body, FIELDS));
  await coupon.save();
  res.json(coupon);
});

// DELETE /api/admin/coupons/:id
exports.remove = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new AppError('Cupom não encontrado', 404);
  res.status(204).send();
});
