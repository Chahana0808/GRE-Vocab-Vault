const mongoose = require('mongoose');

const QuizSessionSchema = new mongoose.Schema({
  date: { type: Date, default: Date.now },
  sets: [{ type: String }],          // which sets were included
  totalWords: { type: Number },
  correct: { type: Number },
  wrong: { type: Number },
  timeTakenSeconds: { type: Number },
  missedWords: [{ type: String }],   // words answered incorrectly
  score: { type: Number },           // percentage
});

module.exports = mongoose.model('QuizSession', QuizSessionSchema);
