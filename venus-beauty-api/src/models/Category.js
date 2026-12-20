// Categorias do catálogo (Skincare, Maquiagem, Perfumaria, Cabelos...).
const mongoose = require('mongoose');
const { slugify } = require('../utils/helpers');

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Nome da categoria é obrigatório'], unique: true, trim: true, maxlength: 60 },
    slug: { type: String, unique: true },
    description: { type: String, trim: true, maxlength: 500 },
    image: { type: String, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Gera o slug a partir do nome (usado em URLs como /produtos?categoria=skincare)
categorySchema.pre('validate', async function () {
  if (this.isModified('name')) this.slug = slugify(this.name);
});

module.exports = mongoose.model('Category', categorySchema);
