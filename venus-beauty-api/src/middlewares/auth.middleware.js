// Autenticação (quem é você?) e autorização (o que você pode fazer?).
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

// Exige login: valida o token e coloca o usuário em req.user
const protect = asyncHandler(async (req, res, next) => {
  const token = getToken(req);
  if (!token) throw new AppError('Faça login para continuar', 401);

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id);
  if (!user || !user.active) throw new AppError('Usuário não encontrado ou desativado', 401);

  req.user = user;
  next();
});

// Login opcional: se houver token válido, identifica o usuário; se não, segue sem ele
const optionalAuth = async (req, res, next) => {
  try {
    const token = getToken(req);
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user && user.active) req.user = user;
    }
  } catch (_) {
    // token inválido: apenas ignora
  }
  next();
};

// Só administradores. Usar SEMPRE depois do protect.
// O perfil vem do banco (não do token), então rebaixar um admin vale na hora.
const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  next(new AppError('Acesso restrito a administradores', 403));
};

module.exports = { protect, optionalAuth, isAdmin };
