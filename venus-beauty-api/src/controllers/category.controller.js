// Categorias: listagem pública e CRUD administrativo.
const Category = require('../models/Category');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { pick, isObjectId } = require('../utils/helpers');

const FIELDS = ['name', 'description', 'image', 'active'];

// GET /api/categories  (só ativas)
exports.listPublic = asyncHandler(async (req, res) => {
  res.json(await Category.find({ active: true }).sort('name'));
});

// GET /api/categories/:idOrSlug
exports.getPublic = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const filter = isObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };
  const category = await Category.findOne({ ...filter, active: true });
  if (!category) throw new AppError('Categoria não encontrada', 404);
  res.json(category);
});

// GET /api/admin/categories  (todas, com quantidade de produtos)
exports.listAdmin = asyncHandler(async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort('name'),
    Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json(categories.map((c) => ({ ...c.toJSON(), productsCount: countMap[String(c._id)] || 0 })));
});

// POST /api/admin/categories
exports.create = asyncHandler(async (req, res) => {
  const category = await Category.create(pick(req.body, FIELDS));
  res.status(201).json(category);
});

// PUT /api/admin/categories/:id
exports.update = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new AppError('Categoria não encontrada', 404);
  category.set(pick(req.body, FIELDS));
  await category.save();
  res.json(category);
});

// DELETE /api/admin/categories/:id
exports.remove = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new AppError('Categoria não encontrada', 404);
  if (await Product.exists({ category: category._id })) {
    throw new AppError('Existem produtos nesta categoria. Mova-os ou desative a categoria', 409);
  }
  await category.deleteOne();
  res.status(204).send();
});
