// Rotas da área do cliente que exigem login: carrinho, favoritos, cupons e pedidos.
const express = require('express');
const validate = require('../middlewares/validate.middleware');
const { protect } = require('../middlewares/auth.middleware');
const cartCtrl = require('../controllers/cart.controller');
const favoriteCtrl = require('../controllers/favorite.controller');
const couponCtrl = require('../controllers/coupon.controller');
const orderCtrl = require('../controllers/order.controller');
const v = require('../validators/shop.validator');

const cart = express.Router();
cart.use(protect);
cart.get('/', cartCtrl.getCart);
cart.delete('/', cartCtrl.clearCart);
cart.post('/items', validate(v.addToCartRules), cartCtrl.addItem);
cart.patch('/items/:productId', validate(v.updateCartRules), cartCtrl.updateItem);
cart.delete('/items/:productId', cartCtrl.removeItem);

const favorites = express.Router();
favorites.use(protect);
favorites.get('/', favoriteCtrl.list);
favorites.get('/ids', favoriteCtrl.listIds);
favorites.post('/:productId', favoriteCtrl.add);
favorites.delete('/:productId', favoriteCtrl.remove);

const coupons = express.Router();
coupons.post('/validate', protect, validate(v.validateCouponRules), couponCtrl.validate);

const orders = express.Router();
orders.use(protect);
orders.post('/', validate(v.createOrderRules), orderCtrl.create);
orders.get('/', orderCtrl.listMine);
orders.get('/:id', orderCtrl.getMine);
orders.patch('/:id/cancel', orderCtrl.cancelMine);

module.exports = { cart, favorites, coupons, orders };
