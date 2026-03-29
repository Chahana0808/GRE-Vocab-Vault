import React, { useState } from 'react';
import { updateWord, deleteWord } from '../api';

export default function WordList({ words, onUpdate, onDelete }) {
  const [expandedId, setExpandedId] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('newest');

  const toggleMastered = async (w) => {
    try {
      const res = await updateWord(w._id, { mastered: !w.mastered });
      onUpdate(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this word?')) return;
    try {
      await deleteWord(id);
      onDelete(id);
    } catch (err) {
      console.error(err);
    }
  };

  let filtered = words.filter((w) => {
    const matchSearch = w.word.includes(search.toLowerCase()) ||
      w.meaning?.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filter === 'all' ||
      (filter === 'mastered' && w.mastered) ||
      (filter === 'learning' && !w.mastered);
    return matchSearch && matchFilter;
  });

  if (sort === 'alpha') filtered = [...filtered].sort((a, b) => a.word.localeCompare(b.word));
  else if (sort === 'oldest') filtered = [...filtered].sort((a, b) => new Date(a.dateAdded) - new Date(b.dateAdded));

  return (
    <div className="wordlist-container">
      <div className="wordlist-header">
        <span className="section-icon">📚</span>
        <h2>My Vocabulary</h2>
        <span className="count-badge">{words.length} words</span>
      </div>

      <div className="filters-row">
        <input
          className="search-input"
          type="text"
          placeholder="🔍 Search words or meanings..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="filter-buttons">
          {['all', 'learning', 'mastered'].map((f) => (
            <button
              key={f}
              className={`filter-btn ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'All' : f === 'mastered' ? '✓ Mastered' : '📖 Learning'}
            </button>
          ))}
        </div>
        <select className="sort-select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="alpha">A → Z</option>
        </select>
      </div>

      {filtered.length === 0 && (
        <div className="empty-state">
          {words.length === 0
            ? '🎓 No words yet! Add your first GRE word above.'
            : '🔍 No words match your search.'}
        </div>
      )}

      <div className="word-cards">
        {filtered.map((w) => (
          <div key={w._id} className={`word-card ${w.mastered ? 'mastered' : ''}`}>
            <div className="word-card-top" onClick={() => setExpandedId(expandedId === w._id ? null : w._id)}>
              <div className="word-card-left">
                <span className="word-title">{w.word}</span>
                {w.partOfSpeech && <span className="pos-tag">{w.partOfSpeech}</span>}
                <span className="word-meaning-preview">{w.meaning?.substring(0, 80)}{w.meaning?.length > 80 ? '...' : ''}</span>
              </div>
              <div className="word-card-actions">
                <button
                  className={`mastered-btn ${w.mastered ? 'is-mastered' : ''}`}
                  onClick={(e) => { e.stopPropagation(); toggleMastered(w); }}
                  title={w.mastered ? 'Mark as learning' : 'Mark as mastered'}
                >
                  {w.mastered ? '✓' : '○'}
                </button>
                <button
                  className="delete-btn"
                  onClick={(e) => { e.stopPropagation(); handleDelete(w._id); }}
                  title="Delete"
                >
                  ×
                </button>
                <span className="expand-arrow">{expandedId === w._id ? '▲' : '▼'}</span>
              </div>
            </div>

            {expandedId === w._id && (
              <div className="word-card-expanded">
                <div className="expand-section">
                  <h4>📖 Meaning</h4>
                  <p>{w.meaning}</p>
                </div>

                {w.synonyms?.length > 0 && (
                  <div className="expand-section">
                    <h4>🔗 Synonyms</h4>
                    <div className="synonyms-list">
                      {w.synonyms.map((s, i) => <span key={i} className="synonym-chip">{s}</span>)}
                    </div>
                  </div>
                )}

                {w.mnemonic && (
                  <div className="expand-section mnemonic-section">
                    <h4>💡 Memory Tip</h4>
                    <p>{w.mnemonic}</p>
                  </div>
                )}

                {w.sentences?.length > 0 && (
                  <div className="expand-section">
                    <h4>✍️ Example Sentences</h4>
                    <ol>
                      {w.sentences.map((s, i) => <li key={i}>{s}</li>)}
                    </ol>
                  </div>
                )}

                {w.classDate && (
                  <div className="expand-section">
                    <span className="class-date-tag">📅 Class: {w.classDate}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
