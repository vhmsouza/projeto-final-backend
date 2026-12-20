// Pedidos. Os itens guardam uma "foto" do produto (nome, imagem e preço no momento da compra),
// assim o histórico não muda se o produto for editado ou excluído depois.
const mongoose = require('mongoose');

const ORDER_STATUS = ['pendente', 'pago', 'enviado', 'entregue', 'cancelado'];
const PAYMENT_METHODS = ['pix', 'cartao_credito', 'boleto'];

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: { type: String, required: true },
    image: String,
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], validate: [(v) => v.length > 0, 'O pedido precisa de ao menos um item'] },
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    shippingCost: { type: Number, default: 0 },
    total: { type: Number, required: true },
    coupon: { code: String, discount: Number },
    shippingAddress: {
      street: { type: String, required: true },
      number: { type: String, required: true },
      complement: String,
      neighborhood: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zipCode: { type: String, required: true },
    },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    status: { type: String, enum: ORDER_STATUS, default: 'pendente' },
    statusHistory: [
      {
        _id: false,
        status: { type: String, enum: ORDER_STATUS },
        note: String,
        date: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

// Número amigável do pedido, ex.: VB2612094821
orderSchema.pre('validate', async function () {
  if (!this.orderNumber) {
    const d = new Date();
    const datePart = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    this.orderNumber = `VB${datePart}${Math.floor(1000 + Math.random() * 9000)}${this._id.toString().slice(-2).toUpperCase()}`;
  }
});

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUS = ORDER_STATUS;
module.exports.PAYMENT_METHODS = PAYMENT_METHODS;
