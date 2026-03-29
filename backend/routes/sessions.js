const express = require('express');
const router = express.Router();
const QuizSession = require('../models/QuizSession');

// POST — save a completed quiz session
router.post('/', async (req, res) => {
  try {
    const session = new QuizSession(req.body);
    await session.save();
    res.status(201).json(session);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET — all sessions for analysis page
router.get('/', async (req, res) => {
  try {
    const sessions = await QuizSession.find().sort({ date: -1 }).limit(50);
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
