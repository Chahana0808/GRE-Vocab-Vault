const mongoose = require('mongoose');

const QuizSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  username: { type: String, required: true },
  date: { type: Date, default: Date.now },
  sets: [{ type: String }],
  totalWords: { type: Number },
  correct: { type: Number },
  wrong: { type: Number },
  timeTakenSeconds: { type: Number },
  missedWords: [{ type: String }],
  score: { type: Number },
});

module.exports = mongoose.model('QuizSession', QuizSessionSchema);
