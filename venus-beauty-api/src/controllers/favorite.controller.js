// Favoritos do cliente logado.
const Product = require('../models/Product');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/favorites
exports.list = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .select('favorites')
    .populate({ path: 'favorites', match: { active: true }, select: '-sold' });
  res.json(user.favorites.filter(Boolean));
});

// GET /api/favorites/ids  (leve: só os ids, para pintar o coração nos cards do catálogo)
exports.listIds = asyncHandler(async (req, res) => {
  res.json(req.user.favorites);
});

// POST /api/favorites/:productId
exports.add = asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId, active: true }))) {
    throw new AppError('Produto não encontrado', 404);
  }
  // $addToSet não duplica se já estiver nos favoritos
  await User.updateOne({ _id: req.user._id }, { $addToSet: { favorites: req.params.productId } });
  res.status(201).json({ message: 'Produto adicionado aos favoritos' });
});

// DELETE /api/favorites/:productId
exports.remove = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { favorites: req.params.productId } });
  res.json({ message: 'Produto removido dos favoritos' });
});
