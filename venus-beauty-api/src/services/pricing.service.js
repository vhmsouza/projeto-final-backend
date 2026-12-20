// Regras de preço: desconto de cupom, frete e total. Tudo é calculado NO SERVIDOR,
// nunca confiamos em valores enviados pelo front-end.
const AppError = require('../utils/AppError');
const { round } = require('../utils/helpers');

function calculateShipping(amount) {
  if (amount <= 0) return 0;
  const freeShippingMin = Number(process.env.FREE_SHIPPING_MIN || 199);
  const flatRate = Number(process.env.SHIPPING_FLAT || 19.9);
  return amount >= freeShippingMin ? 0 : flatRate;
}

// Lança erro se o cupom não puder ser usado neste subtotal
function assertCouponIsValid(coupon, subtotal) {
  if (!coupon || !coupon.active) throw new AppError('Cupom inválido', 400);
  if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new AppError('Este cupom expirou', 400);
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) {
    throw new AppError('Este cupom atingiu o limite de uso', 400);
  }
  if (subtotal < coupon.minOrderValue) {
    throw new AppError(`Este cupom exige pedido mínimo de R$ ${coupon.minOrderValue.toFixed(2)}`, 400);
  }
}

function calculateDiscount(coupon, subtotal) {
  let discount = coupon.discountType === 'percentage' ? (subtotal * coupon.value) / 100 : coupon.value;
  if (coupon.maxDiscount != null) discount = Math.min(discount, coupon.maxDiscount);
  return round(Math.min(discount, subtotal)); // desconto nunca maior que o subtotal
}

function calculateTotals(subtotalRaw, coupon = null) {
  const subtotal = round(subtotalRaw);
  const discount = coupon ? calculateDiscount(coupon, subtotal) : 0;
  const shippingCost = calculateShipping(subtotal - discount);
  const total = round(subtotal - discount + shippingCost);
  return { subtotal, discount, shippingCost, total };
}

module.exports = { calculateShipping, assertCouponIsValid, calculateDiscount, calculateTotals };
