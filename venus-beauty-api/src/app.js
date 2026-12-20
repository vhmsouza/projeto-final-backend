// Configura o Express: segurança, CORS, leitura de JSON, rotas e tratamento de erros.
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const openapi = require('./docs/openapi');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/error.middleware');

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:4200' }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', loja: 'VENUS BEAUTY' }));

// Documentação interativa (Swagger UI): http://localhost:3000/api-docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'VENUS BEAUTY — API', swaggerOptions: { persistAuthorization: true } }));
app.get('/api-docs.json', (req, res) => res.json(openapi));

app.use('/api', routes);

// Precisam ficar por último
app.use(notFound);
app.use(errorHandler);

module.exports = app;
