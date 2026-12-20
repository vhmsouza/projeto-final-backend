// Validação de carrinho, pedidos, cupons e feedbacks.
const { body } = require('express-validator');
const { ORDER_STATUS, PAYMENT_METHODS } = require('../models/Order');
const { FEEDBACK_TYPES } = require('../models/Feedback');

const addToCartRules = [
  body('productId').isMongoId().withMessage('Produto inválido'),
  body('quantity').optional().isInt({ min: 1, max: 99 }).withMessage('Quantidade entre 1 e 99').toInt(),
];

const updateCartRules = [
  body('quantity').isInt({ min: 1, max: 99 }).withMessage('Quantidade entre 1 e 99').toInt(),
];

const createOrderRules = [
  body('paymentMethod').isIn(PAYMENT_METHODS).withMessage(`Forma de pagamento: ${PAYMENT_METHODS.join(', ')}`),
  body('couponCode').optional({ values: 'falsy' }).trim().isLength({ max: 30 }),
  body('shippingAddress.street').trim().notEmpty().withMessage('Informe a rua'),
  body('shippingAddress.number').trim().notEmpty().withMessage('Informe o número'),
  body('shippingAddress.complement').optional().trim(),
  body('shippingAddress.neighborhood').trim().notEmpty().withMessage('Informe o bairro'),
  body('shippingAddress.city').trim().notEmpty().withMessage('Informe a cidade'),
  body('shippingAddress.state').trim().isLength({ min: 2, max: 2 }).withMessage('UF deve ter 2 letras').toUpperCase(),
  body('shippingAddress.zipCode').trim().matches(/^\d{5}-?\d{3}$/).withMessage('CEP inválido'),
];

const orderStatusRules = [
  body('status').isIn(ORDER_STATUS).withMessage(`Status: ${ORDER_STATUS.join(', ')}`),
  body('note').optional().trim().isLength({ max: 300 }),
];

const couponRules = (isUpdate = false) => {
  const field = (name) => (isUpdate ? body(name).optional() : body(name));
  return [
    field('code').trim().isLength({ min: 3, max: 30 }).withMessage('Código entre 3 e 30 caracteres')
      .matches(/^[A-Za-z0-9_-]+$/).withMessage('Use apenas letras, números, - e _').toUpperCase(),
    field('discountType').isIn(['percentage', 'fixed']).withMessage('Tipo: percentage ou fixed'),
    field('value').isFloat({ min: 0.01 }).withMessage('Valor do desconto inválido').toFloat(),
    body('description').optional().trim().isLength({ max: 200 }),
    body('minOrderValue').optional().isFloat({ min: 0 }).toFloat(),
    body('maxDiscount').optional({ values: 'null' }).isFloat({ min: 0 }).toFloat(),
    body('expiresAt').optional({ values: 'null' }).isISO8601().withMessage('Data de validade inválida').toDate(),
    body('usageLimit').optional({ values: 'null' }).isInt({ min: 1 }).toInt(),
    body('active').optional().isBoolean().toBoolean(),
  ];
};

const validateCouponRules = [body('code').trim().notEmpty().withMessage('Informe o código do cupom')];

const feedbackRules = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('email').optional().trim().isEmail().withMessage('E-mail inválido').toLowerCase(),
  body('type').optional().isIn(FEEDBACK_TYPES).withMessage(`Tipo: ${FEEDBACK_TYPES.join(', ')}`),
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Nota de 1 a 5').toInt(),
  body('message').trim().isLength({ min: 5, max: 2000 }).withMessage('Mensagem entre 5 e 2000 caracteres'),
];

module.exports = {
  addToCartRules,
  updateCartRules,
  createOrderRules,
  orderStatusRules,
  couponRules,
  validateCouponRules,
  feedbackRules,
};
