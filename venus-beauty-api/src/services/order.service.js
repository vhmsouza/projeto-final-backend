// Regras de negócio dos pedidos: checkout, baixa de estoque, uso de cupom e mudança de status.
const Order = require('../models/Order');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { round } = require('../utils/helpers');
const { assertCouponIsValid, calculateTotals } = require('./pricing.service');

// Quais mudanças de status são permitidas
const STATUS_TRANSITIONS = {
  pendente: ['pago', 'cancelado'],
  pago: ['enviado', 'cancelado'],
  enviado: ['entregue'],
  entregue: [],
  cancelado: [],
};

// Status que contam como venda/faturamento
const PAID_STATUS = ['pago', 'enviado', 'entregue'];

async function createOrder(userId, { shippingAddress, paymentMethod, couponCode }) {
  const user = await User.findById(userId).select('cart').populate('cart.product');
  const cartItems = user.cart.filter((i) => i.product);
  if (!cartItems.length) throw new AppError('Seu carrinho está vazio', 400);

  // 1) Validação com os dados atuais dos produtos
  for (const { product, quantity } of cartItems) {
    if (!product.active) throw new AppError(`O produto "${product.name}" não está mais disponível`, 400);
    if (product.stock < quantity) {
      throw new AppError(`Estoque insuficiente para "${product.name}". Disponível: ${product.stock}`, 400);
    }
  }

  // 2) Itens com preço definido pelo servidor
  const items = cartItems.map(({ product, quantity }) => ({
    product: product._id,
    name: product.name,
    image: product.images[0] || null,
    price: product.finalPrice,
    quantity,
    subtotal: round(product.finalPrice * quantity),
  }));
  const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);

  let coupon = null;
  if (couponCode) {
    coupon = await Coupon.findOne({ code: String(couponCode).toUpperCase().trim() });
    assertCouponIsValid(coupon, subtotal);
  }
  const totals = calculateTotals(subtotal, coupon);

  // 3) Baixa de estoque atômica: só desconta se ainda houver quantidade suficiente.
  //    Se algo falhar no meio, devolvemos o que já foi descontado (compensação).
  const reserved = [];
  let couponReserved = false;
  try {
    for (const item of items) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, active: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity, sold: item.quantity } },
        { new: true }
      );
      if (!updated) throw new AppError(`Estoque insuficiente para "${item.name}"`, 409);
      reserved.push(item);
    }

    if (coupon) {
      const ok = await Coupon.findOneAndUpdate(
        { _id: coupon._id, active: true, $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] },
        { $inc: { usedCount: 1 } }
      );
      if (!ok) throw new AppError('Este cupom acabou de atingir o limite de uso', 409);
      couponReserved = true;
    }

    const order = await Order.create({
      user: userId,
      items,
      ...totals,
      coupon: coupon ? { code: coupon.code, discount: totals.discount } : undefined,
      shippingAddress,
      paymentMethod,
      status: 'pendente',
      statusHistory: [{ status: 'pendente', note: 'Pedido criado' }],
    });

    await User.updateOne({ _id: userId }, { $set: { cart: [] } });
    return order;
  } catch (err) {
    await Promise.all(
      reserved.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity, sold: -i.quantity } }))
    );
    if (couponReserved) await Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: -1 } });
    throw err;
  }
}

// Devolve ao estoque os itens de um pedido cancelado (e libera o uso do cupom)
async function restoreOrder(order) {
  await Promise.all(
    order.items
      .filter((i) => i.product)
      .map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity, sold: -i.quantity } }))
  );
  if (order.coupon && order.coupon.code) {
    await Coupon.updateOne({ code: order.coupon.code, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
  }
}

async function changeOrderStatus(order, newStatus, note) {
  const allowed = STATUS_TRANSITIONS[order.status] || [];
  if (!allowed.includes(newStatus)) {
    throw new AppError(`Não é possível alterar o pedido de "${order.status}" para "${newStatus}"`, 400);
  }

  // Atualiza só se o status ainda for o mesmo (evita cancelar duas vezes e devolver estoque em dobro)
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    { $set: { status: newStatus }, $push: { statusHistory: { status: newStatus, note, date: new Date() } } },
    { new: true }
  );
  if (!updated) throw new AppError('O pedido foi alterado por outra operação. Recarregue e tente novamente', 409);

  if (newStatus === 'cancelado') await restoreOrder(updated);
  return updated;
}

module.exports = { createOrder, changeOrderStatus, STATUS_TRANSITIONS, PAID_STATUS };
