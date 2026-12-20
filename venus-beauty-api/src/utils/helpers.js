// Funções auxiliares reutilizadas pelos controllers.
const mongoose = require('mongoose');

// Copia só os campos permitidos (evita que o cliente envie "role: admin", por exemplo)
const pick = (obj, keys) =>
  keys.reduce((acc, key) => {
    if (obj[key] !== undefined) acc[key] = obj[key];
    return acc;
  }, {});

// Arredonda valores monetários para 2 casas
const round = (n) => Math.round(Number(n) * 100) / 100;

// Escapa caracteres especiais antes de usar texto do usuário em RegExp
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Gera "slug" para URLs: "Sérum Facial Vitamina C" -> "serum-facial-vitamina-c"
const slugify = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Paginação: ?page=1&limit=12 (máximo 50 por página)
const getPagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 12, 1), 50);
  return { page, limit, skip: (page - 1) * limit };
};

const buildPagination = (total, page, limit) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit) || 1,
});

// Aceita só ObjectId real (24 caracteres hex), para não confundir um slug com um id
const isObjectId = (value) => mongoose.isObjectIdOrHexString(value);

module.exports = { pick, round, escapeRegex, slugify, getPagination, buildPagination, isObjectId };
