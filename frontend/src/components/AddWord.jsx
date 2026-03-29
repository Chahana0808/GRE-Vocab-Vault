import React, { useState } from 'react';
import { addWord } from '../api';

export default function AddWord({ onWordAdded }) {
  const [word, setWord] = useState('');
  const [classDate, setClassDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!word.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await addWord({ word: word.trim(), classDate });
      setResult(res.data);
      setWord('');
      onWordAdded(res.data);
    } catch (err) {
      if (err.response?.status === 409) {
        setError(`"${word}" already exists in your list!`);
      } else {
        setError(err.response?.data?.error || 'Something went wrong');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-word-container">
      <div className="add-word-header">
        <span className="section-icon">✏️</span>
        <h2>Add New Word</h2>
        <p>Type the word from class — AI fills in everything else!</p>
      </div>

      <form onSubmit={handleSubmit} className="add-word-form">
        <div className="form-row">
          <div className="input-group">
            <label>Word from class</label>
            <input
              type="text"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="e.g. ephemeral"
              disabled={loading}
              autoFocus
            />
          </div>
          <div className="input-group small">
            <label>Class date (optional)</label>
            <input
              type="date"
              value={classDate}
              onChange={(e) => setClassDate(e.target.value)}
              disabled={loading}
            />
          </div>
        </div>

        <button type="submit" className="btn-primary" disabled={loading || !word.trim()}>
          {loading ? (
            <span className="loading-text">
              <span className="spinner" />
              AI is enriching...
            </span>
          ) : (
            '✨ Add & Enrich with AI'
          )}
        </button>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {result && (
        <div className="word-preview">
          <div className="preview-header">
            <span className="preview-word">{result.word}</span>
            <span className="pos-badge">{result.partOfSpeech}</span>
            <span className="success-badge">✓ Saved!</span>
          </div>
          <p className="preview-meaning">{result.meaning}</p>
          {result.mnemonic && (
            <div className="preview-mnemonic">
              <span>💡</span> {result.mnemonic}
            </div>
          )}
          {result.sentences?.length > 0 && (
            <div className="preview-sentence">
              <span>📖</span> "{result.sentences[0]}"
            </div>
          )}
        </div>
      )}
    </div>
  );
}
