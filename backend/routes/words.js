const express = require('express');
const router = express.Router();
const Word = require('../models/Word');
const Anthropic = require('@anthropic-ai/sdk');
const { protect, adminOnly } = require('../middleware/auth');

// All routes require login
router.use(protect);

// GET all words
router.get('/', async (req, res) => {
  try {
    const { search, mastered, class: className } = req.query;
    let query = {};
    if (search) query.word = { $regex: search, $options: 'i' };
    if (mastered !== undefined) query.mastered = mastered === 'true';
    if (className) query.class = className;
    const words = await Word.find(query).sort({ dateAdded: -1 });
    res.json(words);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET stats
router.get('/stats', async (req, res) => {
  try {
    const total = await Word.countDocuments();
    const mastered = await Word.countDocuments({ mastered: true });
    const today = new Date(); today.setHours(0,0,0,0);
    const addedToday = await Word.countDocuments({ dateAdded: { $gte: today } });
    res.json({ total, mastered, addedToday, remaining: total - mastered });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST enrich with AI — admin only
router.post('/enrich', adminOnly, async (req, res) => {
  try {
    const { word } = req.body;
    if (!word) return res.status(400).json({ error: 'Word is required' });
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 800,
      messages: [{ role: 'user', content: `You are a GRE vocabulary expert. For the word "${word}", provide a JSON response with exactly these fields:
{"meaning":"clear concise definition","partOfSpeech":"noun/verb/adjective/adverb/etc","sentences":["sentence1","sentence2","sentence3"],"synonyms":["syn1","syn2","syn3"],"mnemonic":"creative memory trick"}
Respond with ONLY the JSON object, no markdown, no extra text.` }]
    });
    const text = message.content[0].text.trim().replace(/^```json\n?/, '').replace(/```$/, '').trim();
    res.json(JSON.parse(text));
  } catch (err) { res.status(500).json({ error: 'AI enrichment failed: ' + err.message }); }
});

// POST save word — admin only
router.post('/', adminOnly, async (req, res) => {
  try {
    const existing = await Word.findOne({ word: { $regex: `^${req.body.word}$`, $options: 'i' } });
    if (existing) return res.status(409).json({ error: 'Word already exists', word: existing });
    const word = new Word(req.body);
    await word.save();
    res.status(201).json(word);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// PUT update — admin only
router.put('/:id', adminOnly, async (req, res) => {
  try {
    const word = await Word.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(word);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// PATCH mastered — all users
router.patch('/:id/mastered', async (req, res) => {
  try {
    const word = await Word.findByIdAndUpdate(
      req.params.id,
      { mastered: req.body.mastered, lastReviewed: new Date(), $inc: { reviewCount: 1 } },
      { new: true }
    );
    res.json(word);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// DELETE — admin only
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    await Word.findByIdAndDelete(req.params.id);
    res.json({ message: 'Word deleted' });
  } catch (err) { res.status(400).json({ error: err.message }); }
});

module.exports = router;
