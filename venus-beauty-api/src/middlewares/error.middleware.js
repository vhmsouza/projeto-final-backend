// Tratamento central de erros: toda resposta de erro da API sai daqui, no formato { message }.
const AppError = require('../utils/AppError');

const FIELD_NAMES = { email: 'e-mail', name: 'nome', code: 'código', slug: 'nome' };

const notFound = (req, res, next) => {
  next(new AppError(`Rota não encontrada: ${req.method} ${req.originalUrl}`, 404));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Erro interno do servidor';

  if (err.name === 'CastError') {
    status = 400;
    message = `Valor inválido para o campo "${err.path}"`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0];
    message = `Já existe um registro com este ${FIELD_NAMES[field] || field}`;
  } else if (err.name === 'ValidationError') {
    status = 422;
    message = Object.values(err.errors).map((e) => e.message).join('; ');
  } else if (err.name === 'JsonWebTokenError') {
    status = 401;
    message = 'Token inválido. Faça login novamente';
  } else if (err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Sessão expirada. Faça login novamente';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'JSON inválido no corpo da requisição';
  }

  if (status === 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Erro interno do servidor';
  }

  res.status(status).json({ message });
};

module.exports = { notFound, errorHandler };
