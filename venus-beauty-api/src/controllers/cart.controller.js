// Carrinho do cliente logado. Toda resposta devolve o carrinho completo e recalculado.
const Product = require('../models/Product');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getCartDetails } = require('../services/cart.service');

async function findAvailableProduct(productId) {
  const product = await Product.findOne({ _id: productId, active: true });
  if (!product) throw new AppError('Produto não encontrado ou indisponível', 404);
  return product;
}

// GET /api/cart
exports.getCart = asyncHandler(async (req, res) => {
  res.json(await getCartDetails(req.user._id));
});

// POST /api/cart/items  { productId, quantity }
exports.addItem = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const product = await findAvailableProduct(productId);

  const existing = req.user.cart.find((i) => i.product.equals(product._id));
  const newQuantity = (existing ? existing.quantity : 0) + quantity;
  if (newQuantity > product.stock) {
    throw new AppError(`Estoque insuficiente. Disponível: ${product.stock}`, 400);
  }

  if (existing) {
    await User.updateOne({ _id: req.user._id, 'cart.product': product._id }, { $set: { 'cart.$.quantity': newQuantity } });
  } else {
    await User.updateOne({ _id: req.user._id }, { $push: { cart: { product: product._id, quantity } } });
  }
  res.status(201).json(await getCartDetails(req.user._id));
});

// PATCH /api/cart/items/:productId  { quantity }
exports.updateItem = asyncHandler(async (req, res) => {
  const product = await findAvailableProduct(req.params.productId);
  if (req.body.quantity > product.stock) {
    throw new AppError(`Estoque insuficiente. Disponível: ${product.stock}`, 400);
  }
  const result = await User.updateOne(
    { _id: req.user._id, 'cart.product': product._id },
    { $set: { 'cart.$.quantity': req.body.quantity } }
  );
  if (!result.matchedCount) throw new AppError('Este produto não está no carrinho', 404);
  res.json(await getCartDetails(req.user._id));
});

// DELETE /api/cart/items/:productId
exports.removeItem = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { cart: { product: req.params.productId } } });
  res.json(await getCartDetails(req.user._id));
});

// DELETE /api/cart
exports.clearCart = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $set: { cart: [] } });
  res.json(await getCartDetails(req.user._id));
});
