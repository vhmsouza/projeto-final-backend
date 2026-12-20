// TODAS as rotas daqui exigem login + perfil admin (protect + isAdmin aplicados uma vez só).
const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const { protect, isAdmin } = require('../middlewares/auth.middleware');

const dashboardCtrl = require('../controllers/dashboard.controller');
const productCtrl = require('../controllers/product.controller');
const categoryCtrl = require('../controllers/category.controller');
const orderCtrl = require('../controllers/order.controller');
const userCtrl = require('../controllers/user.controller');
const couponCtrl = require('../controllers/coupon.controller');
const feedbackCtrl = require('../controllers/feedback.controller');
const { productRules, stockRules, categoryRules } = require('../validators/catalog.validator');
const { orderStatusRules, couponRules } = require('../validators/shop.validator');

router.use(protect, isAdmin);

// Dashboard e relatórios
router.get('/dashboard', dashboardCtrl.summary);
router.get('/reports/sales', dashboardCtrl.salesReport);
router.get('/reports/top-products', dashboardCtrl.topProducts);

// Produtos e estoque
router.get('/products', productCtrl.listAdmin);
router.get('/products/:id', productCtrl.getAdmin);
router.post('/products', validate(productRules()), productCtrl.create);
router.put('/products/:id', validate(productRules(true)), productCtrl.update);
router.delete('/products/:id', productCtrl.remove);
router.patch('/products/:id/stock', validate(stockRules), productCtrl.updateStock);

// Categorias
router.get('/categories', categoryCtrl.listAdmin);
router.post('/categories', validate(categoryRules()), categoryCtrl.create);
router.put('/categories/:id', validate(categoryRules(true)), categoryCtrl.update);
router.delete('/categories/:id', categoryCtrl.remove);

// Pedidos
router.get('/orders', orderCtrl.listAdmin);
router.get('/orders/:id', orderCtrl.getAdmin);
router.patch('/orders/:id/status', validate(orderStatusRules), orderCtrl.updateStatus);

// Clientes
router.get('/customers', userCtrl.listCustomers);
router.get('/customers/:id', userCtrl.getCustomer);
router.patch('/customers/:id/status', userCtrl.setCustomerStatus);

// Cupons
router.get('/coupons', couponCtrl.list);
router.post('/coupons', validate(couponRules()), couponCtrl.create);
router.put('/coupons/:id', validate(couponRules(true)), couponCtrl.update);
router.delete('/coupons/:id', couponCtrl.remove);

// Feedbacks
router.get('/feedbacks', feedbackCtrl.list);
router.patch('/feedbacks/:id/read', feedbackCtrl.markRead);
router.delete('/feedbacks/:id', feedbackCtrl.remove);

module.exports = router;
