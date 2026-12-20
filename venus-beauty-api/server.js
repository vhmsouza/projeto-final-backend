// Ponto de entrada: carrega o .env, conecta ao MongoDB e só então inicia o servidor.
require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 3000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`API VENUS BEAUTY rodando em http://localhost:${PORT}`));
});
