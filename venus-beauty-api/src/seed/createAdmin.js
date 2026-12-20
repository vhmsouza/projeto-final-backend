// Cria (ou promove) o primeiro administrador. Rode com: npm run seed:admin
// Não existe rota pública para criar admin: isso impede que qualquer pessoa vire administrador.
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, MONGO_URI } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Defina ADMIN_EMAIL e ADMIN_PASSWORD no .env');
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);
  const email = ADMIN_EMAIL.toLowerCase();
  const existing = await User.findOne({ email });

  if (existing) {
    existing.role = 'admin';
    existing.active = true;
    await existing.save();
    console.log(`Usuário ${email} promovido a administrador.`);
  } else {
    await User.create({ name: ADMIN_NAME || 'Administrador', email, password: ADMIN_PASSWORD, role: 'admin' });
    console.log(`Administrador ${email} criado.`);
  }

  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
