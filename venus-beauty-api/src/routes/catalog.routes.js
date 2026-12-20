// Rotas públicas do catálogo (não exigem login).
const express = require('express');
const productCtrl = require('../controllers/product.controller');
const categoryCtrl = require('../controllers/category.controller');

const products = express.Router();
products.get('/', productCtrl.listPublic);
products.get('/brands', productCtrl.listBrands); // antes de "/:idOrSlug"
products.get('/:idOrSlug', productCtrl.getPublic);

const categories = express.Router();
categories.get('/', categoryCtrl.listPublic);
categories.get('/:idOrSlug', categoryCtrl.getPublic);

module.exports = { products, categories };
