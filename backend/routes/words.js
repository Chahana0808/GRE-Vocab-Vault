const express = require('express');
const router = express.Router();
const Word = require('../models/Word');
const Anthropic = require('@anthropic-ai/sdk');

// GET all words with optional search/filter
router.get('/', async (req, res) => {
  try {
    const { search, mastered, class: className } = req.query;
    let query = {};
    if (search) query.word = { $regex: search, $options: 'i' };
    if (mastered !== undefined) query.mastered = mastered === 'true';
    if (className) query.class = className;
    const words = await Word.find(query).sort({ dateAdded: -1 });
    res.json(words);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET stats
router.get('/stats', async (req, res) => {
  try {
    const total = await Word.countDocuments();
    const mastered = await Word.countDocuments({ mastered: true });
    const today = new Date(); today.setHours(0,0,0,0);
    const addedToday = await Word.countDocuments({ dateAdded: { $gte: today } });
    res.json({ total, mastered, addedToday, remaining: total - mastered });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST enrich a word with AI (before saving)
router.post('/enrich', async (req, res) => {
  try {
    const { word } = req.body;
    if (!word) return res.status(400).json({ error: 'Word is required' });

    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 800,
      messages: [{
        role: 'user',
        content: `You are a GRE vocabulary expert. For the word "${word}", provide a JSON response with exactly these fields:
{
  "meaning": "clear concise definition",
  "partOfSpeech": "noun/verb/adjective/adverb/etc",
  "sentences": ["GRE-level example sentence 1", "GRE-level example sentence 2", "GRE-level example sentence 3"],
  "synonyms": ["synonym1", "synonym2", "synonym3"],
  "mnemonic": "a creative memory trick to remember this word"
}
Respond with ONLY the JSON object, no markdown, no extra text.`
      }]
    });

    const text = message.content[0].text.trim();
    const clean = text.replace(/^```json\n?/, '').replace(/```$/, '').trim();
    const data = JSON.parse(clean);
    res.json(data);
  } catch (err) {
    console.error('AI error:', err);
    res.status(500).json({ error: 'AI enrichment failed: ' + err.message });
  }
});

// POST save a word
router.post('/', async (req, res) => {
  try {
    const existing = await Word.findOne({ word: { $regex: `^${req.body.word}$`, $options: 'i' } });
    if (existing) return res.status(409).json({ error: 'Word already exists', word: existing });
    const word = new Word(req.body);
    await word.save();
    res.status(201).json(word);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT update a word
router.put('/:id', async (req, res) => {
  try {
    const word = await Word.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(word);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH mark mastered/review
router.patch('/:id/mastered', async (req, res) => {
  try {
    const word = await Word.findByIdAndUpdate(
      req.params.id,
      { mastered: req.body.mastered, lastReviewed: new Date(), $inc: { reviewCount: 1 } },
      { new: true }
    );
    res.json(word);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE a word
router.delete('/:id', async (req, res) => {
  try {
    await Word.findByIdAndDelete(req.params.id);
    res.json({ message: 'Word deleted' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
