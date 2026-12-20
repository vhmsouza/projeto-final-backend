// Regras de validação de cadastro, login, perfil e troca de senha.
const { body } = require('express-validator');

const registerRules = [
  body('name').trim().isLength({ min: 3, max: 100 }).withMessage('Informe seu nome completo'),
  body('email').trim().isEmail().withMessage('E-mail inválido').toLowerCase(),
  body('password')
    .isLength({ min: 6 }).withMessage('A senha deve ter pelo menos 6 caracteres')
    .matches(/[A-Za-z]/).withMessage('A senha deve conter letras')
    .matches(/\d/).withMessage('A senha deve conter números'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('As senhas não conferem'),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('E-mail inválido').toLowerCase(),
  body('password').notEmpty().withMessage('Informe a senha'),
];

const updateProfileRules = [
  body('name').optional().trim().isLength({ min: 3, max: 100 }).withMessage('Nome inválido'),
  body('phone').optional().trim().isLength({ max: 20 }).withMessage('Telefone inválido'),
  body('address').optional().isObject().withMessage('Endereço inválido'),
  body('address.zipCode').optional().trim().matches(/^\d{5}-?\d{3}$/).withMessage('CEP inválido'),
  body('address.state').optional().trim().isLength({ min: 2, max: 2 }).withMessage('UF deve ter 2 letras'),
];

const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Informe a senha atual'),
  body('newPassword')
    .isLength({ min: 6 }).withMessage('A nova senha deve ter pelo menos 6 caracteres')
    .matches(/[A-Za-z]/).withMessage('A senha deve conter letras')
    .matches(/\d/).withMessage('A senha deve conter números'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('As senhas não conferem'),
];

module.exports = { registerRules, loginRules, updateProfileRules, changePasswordRules };
