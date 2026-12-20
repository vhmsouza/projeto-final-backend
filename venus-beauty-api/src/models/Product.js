// Produtos da loja. "finalPrice" é calculado automaticamente (preço promocional ou normal)
// e salvo no banco para permitir filtrar e ordenar por preço.
const mongoose = require('mongoose');
const { slugify } = require('../utils/helpers');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Nome do produto é obrigatório'], trim: true, maxlength: 150 },
    slug: { type: String, unique: true },
    description: { type: String, required: [true, 'Descrição é obrigatória'], maxlength: 5000 },
    brand: { type: String, trim: true, default: 'VENUS BEAUTY' },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: [true, 'Categoria é obrigatória'] },
    price: { type: Number, required: [true, 'Preço é obrigatório'], min: 0 },
    promotionalPrice: { type: Number, min: 0, default: null },
    finalPrice: { type: Number },
    images: [{ type: String, trim: true }],
    stock: { type: Number, required: true, min: [0, 'Estoque não pode ser negativo'], default: 0 },
    sold: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.index({ category: 1, active: 1 });
productSchema.index({ finalPrice: 1 });

// Campos calculados, enviados junto com o produto (não ficam salvos)
productSchema.virtual('inStock').get(function () {
  return this.stock > 0;
});
productSchema.virtual('discountPercent').get(function () {
  if (!this.promotionalPrice || !this.price) return 0;
  return Math.round((1 - this.promotionalPrice / this.price) * 100);
});

productSchema.pre('validate', async function () {
  if (this.promotionalPrice != null && this.promotionalPrice >= this.price) {
    this.invalidate('promotionalPrice', 'O preço promocional deve ser menor que o preço normal');
  }
  this.finalPrice = this.promotionalPrice != null ? this.promotionalPrice : this.price;
  if (this.isModified('name') || !this.slug) {
    this.slug = `${slugify(this.name)}-${this._id.toString().slice(-6)}`;
  }
});

module.exports = mongoose.model('Product', productSchema);
