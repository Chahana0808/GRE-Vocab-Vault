const express = require('express');
const router = express.Router();
const QuizSession = require('../models/QuizSession');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect);

// POST save session — attaches to logged in user
router.post('/', async (req, res) => {
  try {
    const session = new QuizSession({
      ...req.body,
      userId: req.user._id,
      username: req.user.username
    });
    await session.save();
    res.status(201).json(session);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// GET sessions — user sees own, admin can filter by username
router.get('/', async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'admin' && req.query.username) {
      query.username = req.query.username;
    } else if (req.user.role !== 'admin') {
      query.userId = req.user._id;
    }
    const sessions = await QuizSession.find(query).sort({ date: -1 }).limit(100);
    res.json(sessions);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET all usernames with sessions — admin only
router.get('/users', adminOnly, async (req, res) => {
  try {
    const usernames = await QuizSession.distinct('username');
    res.json(usernames);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
