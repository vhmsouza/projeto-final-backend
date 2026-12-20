// Gera o JWT usado no login. Guardamos só o id: o perfil (role) é sempre lido do banco.
const jwt = require('jsonwebtoken');

module.exports = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
