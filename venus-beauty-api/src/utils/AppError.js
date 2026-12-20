// Erro "esperado" da aplicação, com status HTTP. O errorHandler transforma em resposta JSON.
class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
