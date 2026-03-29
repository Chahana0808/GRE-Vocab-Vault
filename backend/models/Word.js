const mongoose = require('mongoose');

const WordSchema = new mongoose.Schema({
  word: { type: String, required: true, trim: true, unique: true },
  meaning: { type: String, required: true },
  partOfSpeech: { type: String, default: '' },
  sentences: [{ type: String }],
  synonyms: [{ type: String }],
  mnemonic: { type: String, default: '' },
  mastered: { type: Boolean, default: false },
  class: { type: String, default: '' },
  dateAdded: { type: Date, default: Date.now },
  lastReviewed: { type: Date, default: null },
  reviewCount: { type: Number, default: 0 }
});

module.exports = mongoose.model('Word', WordSchema);
