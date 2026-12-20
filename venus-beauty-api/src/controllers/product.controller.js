// Produtos: catálogo público (busca, filtros, ordenação) e gestão administrativa (CRUD e estoque).
const Product = require('../models/Product');
const Category = require('../models/Category');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { pick, escapeRegex, getPagination, buildPagination, isObjectId } = require('../utils/helpers');

const FIELDS = ['name', 'description', 'brand', 'category', 'price', 'promotionalPrice', 'images', 'stock', 'featured', 'active'];

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { finalPrice: 1 },
  price_desc: { finalPrice: -1 },
  bestsellers: { sold: -1 },
  name: { name: 1 },
};

async function findCategoryId(idOrSlug) {
  const filter = isObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: String(idOrSlug) };
  const category = await Category.findOne(filter).select('_id');
  return category ? category._id : null;
}

function searchFilter(search) {
  const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
  return [{ name: rx }, { brand: rx }, { description: rx }];
}

// ---------- Público ----------

// GET /api/products?search=&category=&brand=&minPrice=&maxPrice=&featured=true&sort=price_asc&page=1&limit=12
exports.listPublic = asyncHandler(async (req, res) => {
  const { search, category, brand, minPrice, maxPrice, featured, sort } = req.query;
  const { page, limit, skip } = getPagination(req.query);
  const filter = { active: true };

  if (search) filter.$or = searchFilter(search);
  if (category) {
    const categoryId = await findCategoryId(category);
    if (!categoryId) return res.json({ data: [], pagination: buildPagination(0, page, limit) });
    filter.category = categoryId;
  }
  if (brand) filter.brand = new RegExp(`^${escapeRegex(brand)}$`, 'i');
  if (minPrice || maxPrice) {
    filter.finalPrice = {};
    if (minPrice) filter.finalPrice.$gte = Number(minPrice);
    if (maxPrice) filter.finalPrice.$lte = Number(maxPrice);
  }
  if (featured === 'true') filter.featured = true;

  const [data, total] = await Promise.all([
    Product.find(filter)
      .select('-sold')
      .populate('category', 'name slug')
      .sort(SORTS[sort] || SORTS.newest)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ data, pagination: buildPagination(total, page, limit) });
});

// GET /api/products/brands  (para montar o filtro de marcas)
exports.listBrands = asyncHandler(async (req, res) => {
  const brands = await Product.distinct('brand', { active: true });
  res.json(brands.sort());
});

// GET /api/products/:idOrSlug
exports.getPublic = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const filter = isObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };
  const product = await Product.findOne({ ...filter, active: true }).select('-sold').populate('category', 'name slug');
  if (!product) throw new AppError('Produto não encontrado', 404);
  res.json(product);
});

// ---------- Admin ----------

// GET /api/admin/products?search=&category=&status=active|inactive&lowStock=true&sort=&page=
exports.listAdmin = asyncHandler(async (req, res) => {
  const { search, category, status, lowStock, sort } = req.query;
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (search) filter.$or = searchFilter(search);
  if (category) filter.category = await findCategoryId(category);
  if (status === 'active') filter.active = true;
  if (status === 'inactive') filter.active = false;
  if (lowStock === 'true') filter.stock = { $lte: Number(process.env.LOW_STOCK_LIMIT || 5) };

  const [data, total] = await Promise.all([
    Product.find(filter).populate('category', 'name').sort(SORTS[sort] || SORTS.newest).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ data, pagination: buildPagination(total, page, limit) });
});

// GET /api/admin/products/:id
exports.getAdmin = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category', 'name slug');
  if (!product) throw new AppError('Produto não encontrado', 404);
  res.json(product);
});

async function assertCategoryExists(categoryId) {
  if (categoryId && !(await Category.exists({ _id: categoryId }))) throw new AppError('Categoria não encontrada', 400);
}

// POST /api/admin/products
exports.create = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  await assertCategoryExists(data.category);
  const product = await Product.create(data);
  res.status(201).json(product);
});

// PUT /api/admin/products/:id
exports.update = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Produto não encontrado', 404);
  const data = pick(req.body, FIELDS);
  await assertCategoryExists(data.category);
  product.set(data);
  await product.save(); // save() roda as validações e recalcula finalPrice/slug
  res.json(product);
});

// DELETE /api/admin/products/:id
// Pedidos antigos não são afetados (guardam nome e preço). Remove o produto de carrinhos e favoritos.
exports.remove = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError('Produto não encontrado', 404);
  await User.updateMany({}, { $pull: { favorites: product._id, cart: { product: product._id } } });
  res.status(204).send();
});

// PATCH /api/admin/products/:id/stock  { operation: "set" | "add" | "remove", quantity: 10 }
exports.updateStock = asyncHandler(async (req, res) => {
  const { operation, quantity } = req.body;
  let product;

  if (operation === 'set') {
    product = await Product.findByIdAndUpdate(req.params.id, { stock: quantity }, { new: true });
  } else if (operation === 'add') {
    product = await Product.findByIdAndUpdate(req.params.id, { $inc: { stock: quantity } }, { new: true });
  } else {
    // remove: só se houver estoque suficiente
    product = await Product.findOneAndUpdate(
      { _id: req.params.id, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { new: true }
    );
    if (!product && (await Product.exists({ _id: req.params.id }))) {
      throw new AppError('Quantidade maior que o estoque atual', 400);
    }
  }

  if (!product) throw new AppError('Produto não encontrado', 404);
  res.json({ _id: product._id, name: product.name, stock: product.stock });
});
