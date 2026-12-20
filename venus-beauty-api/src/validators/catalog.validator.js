// Validação de produtos, categorias e estoque (área administrativa).
const { body } = require('express-validator');

// isUpdate = true deixa todos os campos opcionais (edição parcial)
const productRules = (isUpdate = false) => {
  const field = (name) => (isUpdate ? body(name).optional() : body(name));
  return [
    field('name').trim().isLength({ min: 2, max: 150 }).withMessage('Nome do produto inválido'),
    field('description').trim().isLength({ min: 10 }).withMessage('Descrição muito curta'),
    field('category').isMongoId().withMessage('Categoria inválida'),
    field('price').isFloat({ min: 0 }).withMessage('Preço inválido').toFloat(),
    body('promotionalPrice').optional({ values: 'null' }).isFloat({ min: 0 }).withMessage('Preço promocional inválido').toFloat(),
    body('stock').optional().isInt({ min: 0 }).withMessage('Estoque deve ser um número inteiro >= 0').toInt(),
    body('brand').optional().trim().isLength({ max: 80 }),
    body('images').optional().isArray().withMessage('Imagens devem ser uma lista de URLs'),
    body('images.*').isString().trim().isLength({ min: 1, max: 500 }).withMessage('Caminho/URL de imagem inválido'),
    body('featured').optional().isBoolean().toBoolean(),
    body('active').optional().isBoolean().toBoolean(),
  ];
};

const stockRules = [
  body('operation').isIn(['set', 'add', 'remove']).withMessage('Operação deve ser set, add ou remove'),
  body('quantity').isInt({ min: 0 }).withMessage('Quantidade inválida').toInt(),
];

const categoryRules = (isUpdate = false) => {
  const field = (name) => (isUpdate ? body(name).optional() : body(name));
  return [
    field('name').trim().isLength({ min: 2, max: 60 }).withMessage('Nome da categoria inválido'),
    body('description').optional().trim().isLength({ max: 500 }),
    body('image').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }).withMessage('Caminho/URL de imagem inválido'),
    body('active').optional().isBoolean().toBoolean(),
  ];
};

module.exports = { productRules, stockRules, categoryRules };
