// Feedbacks: envio pelo cliente (logado ou não) e visualização pelo admin.
const Feedback = require('../models/Feedback');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildPagination } = require('../utils/helpers');

// POST /api/feedbacks
exports.create = asyncHandler(async (req, res) => {
  const { type, rating, message } = req.body;
  // Logado: usa nome e e-mail da conta. Visitante: precisa informar.
  const name = req.user ? req.user.name : req.body.name;
  const email = req.user ? req.user.email : req.body.email;
  if (!name || !email) throw new AppError('Informe nome e e-mail', 422);

  const feedback = await Feedback.create({ user: req.user ? req.user._id : null, name, email, type, rating, message });
  res.status(201).json({ message: 'Obrigado pelo seu feedback!', feedback });
});

// GET /api/admin/feedbacks?read=false&type=sugestao&page=
exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.read === 'true' || req.query.read === 'false') filter.read = req.query.read === 'true';
  if (req.query.type) filter.type = req.query.type;

  const [data, total, avg] = await Promise.all([
    Feedback.find(filter).sort('-createdAt').skip(skip).limit(limit),
    Feedback.countDocuments(filter),
    Feedback.aggregate([{ $match: { rating: { $ne: null } } }, { $group: { _id: null, avg: { $avg: '$rating' } } }]),
  ]);
  res.json({
    data,
    averageRating: avg[0] ? Math.round(avg[0].avg * 10) / 10 : null,
    pagination: buildPagination(total, page, limit),
  });
});

// PATCH /api/admin/feedbacks/:id/read  { read: true }
exports.markRead = asyncHandler(async (req, res) => {
  const read = req.body.read !== false;
  const feedback = await Feedback.findByIdAndUpdate(req.params.id, { read }, { new: true });
  if (!feedback) throw new AppError('Feedback não encontrado', 404);
  res.json(feedback);
});

// DELETE /api/admin/feedbacks/:id
exports.remove = asyncHandler(async (req, res) => {
  const feedback = await Feedback.findByIdAndDelete(req.params.id);
  if (!feedback) throw new AppError('Feedback não encontrado', 404);
  res.status(204).send();
});
