// Monta o carrinho completo do usuário: produtos atualizados, quantidades, subtotal, frete e total.
const User = require('../models/User');
const Coupon = require('../models/Coupon');
const { round } = require('../utils/helpers');
const { calculateTotals, assertCouponIsValid } = require('./pricing.service');

async function getCartDetails(userId, couponCode = null) {
  const user = await User.findById(userId)
    .select('cart')
    .populate('cart.product', 'name slug images price promotionalPrice finalPrice stock active');

  const items = [];
  const warnings = [];
  const unavailable = [];

  for (const { product, quantity } of user.cart) {
    if (!product) continue; // produto excluído
    if (!product.active) {
      unavailable.push(product._id);
      warnings.push(`"${product.name}" não está mais disponível e foi removido do carrinho`);
      continue;
    }
    if (quantity > product.stock) {
      warnings.push(`"${product.name}": apenas ${product.stock} unidade(s) em estoque`);
    }
    items.push({
      product: {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        image: product.images[0] || null,
        price: product.price,
        finalPrice: product.finalPrice,
        stock: product.stock,
      },
      quantity,
      unitPrice: product.finalPrice,
      subtotal: round(product.finalPrice * quantity),
      available: quantity <= product.stock,
    });
  }

  // Limpa do carrinho produtos que foram desativados
  if (unavailable.length) {
    await User.updateOne({ _id: userId }, { $pull: { cart: { product: { $in: unavailable } } } });
  }

  const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);

  let coupon = null;
  if (couponCode) {
    coupon = await Coupon.findOne({ code: String(couponCode).toUpperCase().trim() });
    assertCouponIsValid(coupon, subtotal);
  }

  return {
    items,
    itemsCount: items.reduce((sum, i) => sum + i.quantity, 0),
    ...calculateTotals(subtotal, coupon),
    coupon: coupon ? { code: coupon.code, description: coupon.description } : null,
    warnings,
  };
}

module.exports = { getCartDetails };
