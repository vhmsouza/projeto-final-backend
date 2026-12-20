// Feedbacks enviados pelos clientes (logados ou não).
const mongoose = require('mongoose');

const FEEDBACK_TYPES = ['opiniao', 'sugestao', 'avaliacao', 'reclamacao'];

const feedbackSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    type: { type: String, enum: FEEDBACK_TYPES, default: 'opiniao' },
    rating: { type: Number, min: 1, max: 5 },
    message: { type: String, required: [true, 'Mensagem é obrigatória'], trim: true, maxlength: 2000 },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', feedbackSchema);
module.exports.FEEDBACK_TYPES = FEEDBACK_TYPES;
