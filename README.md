# 📚 GRE VocabVault

A beautiful GRE vocabulary app for your daughter — built with React, Node.js, MongoDB Atlas & Claude AI.

---

## 🚀 Quick Setup (15 minutes)

### Step 1 — Get your FREE Anthropic API key
1. Go to https://console.anthropic.com
2. Sign up (no credit card needed)
3. Click **API Keys** → **Create Key**
4. Copy the key (starts with `sk-ant-...`)

### Step 2 — Setup Backend
```bash
cd backend
cp .env.example .env
# Edit .env and fill in:
#   MONGODB_URI = your MongoDB Atlas connection string
#   ANTHROPIC_API_KEY = your key from Step 1

npm install
npm run dev
# ✅ Should print: MongoDB connected + Server running on http://localhost:5000
```

### Step 3 — Setup Frontend
```bash
cd frontend
npm install
npm start
# ✅ Opens http://localhost:3000 automatically
```

---

## 🎯 How to Use

1. **During class** → Go to "Add Word", type a word Kannan sir says, click "Enrich with AI"
   - AI instantly fills: meaning, 3 sentences, synonyms, memory trick
   - Click "Save to Vault"

2. **After class** → Go to "Word Vault" to review all words with definitions

3. **For practice** → Go to "Flashcards" — flip cards, mark words as mastered

---

## 📁 Project Structure
```
gre-vocab-app/
├── backend/
│   ├── server.js          ← Express server
│   ├── models/Word.js     ← MongoDB schema
│   ├── routes/words.js    ← API endpoints + AI enrichment
│   └── .env               ← Your secrets (never commit this!)
└── frontend/
    └── src/
        ├── App.jsx        ← Full React app
        └── App.css        ← GitHub dark theme styles
```

## 🔌 API Endpoints
| Method | Route | Description |
|--------|-------|-------------|
| GET    | /api/words | List all words (supports ?search= ?mastered=) |
| GET    | /api/words/stats | Dashboard stats |
| POST   | /api/words/enrich | AI-enrich a word (not saved yet) |
| POST   | /api/words | Save a word |
| PUT    | /api/words/:id | Edit a word |
| PATCH  | /api/words/:id/mastered | Mark as mastered |
| DELETE | /api/words/:id | Delete a word |
