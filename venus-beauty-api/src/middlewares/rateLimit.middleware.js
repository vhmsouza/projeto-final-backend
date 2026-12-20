// Limita tentativas de login/cadastro para dificultar ataques de força bruta.
const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  limit: 50, // por IP, somando login e cadastro
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' },
});

module.exports = { authLimiter };
