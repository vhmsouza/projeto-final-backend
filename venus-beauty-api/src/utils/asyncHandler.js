// Envolve controllers async: qualquer erro lançado vai direto para o errorHandler (sem try/catch repetido).
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
