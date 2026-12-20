// Cadastro e login de clientes, login administrativo e "quem sou eu".
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const authResponse = (user) => ({
  token: generateToken(user),
  user: { _id: user._id, name: user.name, email: user.email, role: user.role },
});

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (await User.exists({ email })) throw new AppError('Este e-mail já está cadastrado', 409);

  // role NÃO vem do body: todo cadastro público é de cliente
  const user = await User.create({ name, email, password, role: 'customer' });
  res.status(201).json(authResponse(user));
});

async function checkCredentials(email, password) {
  const user = await User.findOne({ email }).select('+password');
  // Mesma mensagem para e-mail ou senha errados (não revela quais e-mails existem)
  if (!user || !(await user.comparePassword(password))) throw new AppError('E-mail ou senha inválidos', 401);
  if (!user.active) throw new AppError('Conta desativada. Entre em contato com a loja', 403);
  return user;
}

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const user = await checkCredentials(req.body.email, req.body.password);
  res.json(authResponse(user));
});

// POST /api/auth/admin/login
exports.adminLogin = asyncHandler(async (req, res) => {
  const user = await checkCredentials(req.body.email, req.body.password);
  if (user.role !== 'admin') throw new AppError('Acesso restrito a administradores', 403);
  res.json(authResponse(user));
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  res.json(req.user);
});
