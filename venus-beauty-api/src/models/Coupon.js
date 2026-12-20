// Cupons de desconto: porcentagem ou valor fixo, com validade, limite de uso e pedido mínimo.
const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: [true, 'Código é obrigatório'], unique: true, uppercase: true, trim: true },
    description: { type: String, trim: true },
    discountType: { type: String, enum: ['percentage', 'fixed'], required: true },
    value: { type: Number, required: true, min: 0 },
    minOrderValue: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, default: null, min: 0 }, // teto do desconto (útil para porcentagem)
    expiresAt: { type: Date, default: null },
    usageLimit: { type: Number, default: null, min: 1 }, // null = ilimitado
    usedCount: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

couponSchema.pre('validate', async function () {
  if (this.discountType === 'percentage' && this.value > 100) {
    this.invalidate('value', 'Desconto percentual não pode passar de 100%');
  }
});

module.exports = mongoose.model('Coupon', couponSchema);
