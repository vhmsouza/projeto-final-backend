// Junta todas as rotas da API sob o prefixo /api.
const router = require('express').Router();
const catalog = require('./catalog.routes');
const shop = require('./shop.routes');

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/products', catalog.products);
router.use('/categories', catalog.categories);
router.use('/cart', shop.cart);
router.use('/favorites', shop.favorites);
router.use('/coupons', shop.coupons);
router.use('/orders', shop.orders);
router.use('/feedbacks', require('./feedback.routes'));
router.use('/admin', require('./admin.routes'));

module.exports = router;
