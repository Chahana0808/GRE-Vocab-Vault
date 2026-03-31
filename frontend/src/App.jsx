import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import './App.css';

const BASE = process.env.REACT_APP_API_URL || '';
const API = `${BASE}/api/words`;
const SESSIONS_API = `${BASE}/api/sessions`;
const AUTH_API = `${BASE}/api/auth`;

// ─── Axios auth header ────────────────────────────────────────────────────────
const getHeaders = () => {
  const token = localStorage.getItem('gre_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icon = ({ d, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const Icons = {
  plus:    "M12 5v14M5 12h14",
  search:  "M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z",
  flash:   "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  book:    "M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z",
  check:   "M20 6L9 17l-5-5",
  trash:   "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6",
  sparkle: "M12 3v1M12 20v1M4.22 4.22l.71.71M19.07 19.07l.71.71M3 12h1M20 12h1M4.22 19.78l.71-.71M19.07 4.93l.71-.71M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  chevL:   "M15 18l-6-6 6-6",
  chevR:   "M9 18l6-6-6-6",
  eye:     "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  trophy:  "M6 9H3V2h18v7h-3M6 9a6 6 0 0 0 12 0M6 9H3M18 9h3M8 21h8M12 15v6",
  upload:  "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12",
  refresh: "M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
  folder:  "M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z",
  grid:    "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  chart:   "M18 20V10M12 20V4M6 20v-6",
  clock:   "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zM12 6v6l4 2",
  target:  "M22 12h-4M6 12H2M12 6V2M12 22v-4M12 12m-3 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0",
  award:   "M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM8.21 13.89L7 23l5-3 5 3-1.21-9.12",
  logout:  "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  user:    "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  shield:  "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  menu:    "M3 12h18M3 6h18M3 18h18",
  close:   "M18 6L6 18M6 6l12 12",
  lock:    "M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM7 11V7a5 5 0 0 1 10 0v4",
};

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [page, setPage] = useState('home');
  const [words, setWords] = useState([]);
  const [stats, setStats] = useState({ total: 0, mastered: 0, addedToday: 0, remaining: 0 });
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const notify = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3500);
  };

  // Check existing token on load
  useEffect(() => {
    const token = localStorage.getItem('gre_token');
    const user = localStorage.getItem('gre_user');
    if (token && user) {
      setAuthUser(JSON.parse(user));
    }
    setAuthChecked(true);
  }, []);

  const fetchWords = useCallback(async () => {
    try {
      const res = await axios.get(API, { headers: getHeaders() });
      setWords(res.data);
    } catch (e) {
      if (e.response?.status === 401) handleLogout();
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/stats`, { headers: getHeaders() });
      setStats(res.data);
    } catch {}
  }, []);

  useEffect(() => {
    if (authUser) { fetchWords(); fetchStats(); }
  }, [authUser, fetchWords, fetchStats]);

  const handleLogin = (user, token) => {
    localStorage.setItem('gre_token', token);
    localStorage.setItem('gre_user', JSON.stringify(user));
    setAuthUser(user);
    setPage('home');
  };

  const handleLogout = () => {
    localStorage.removeItem('gre_token');
    localStorage.removeItem('gre_user');
    setAuthUser(null);
    setWords([]);
    setPage('home');
  };

  const handleMastered = async (id, val) => {
    try {
      await axios.patch(`${API}/${id}/mastered`, { mastered: val }, { headers: getHeaders() });
      fetchWords(); fetchStats();
      notify(val ? '🎉 Marked as mastered!' : '🔄 Added back to flashcard deck');
    } catch { notify('Update failed', 'error'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this word?')) return;
    try {
      await axios.delete(`${API}/${id}`, { headers: getHeaders() });
      fetchWords(); fetchStats();
      notify('Word deleted');
    } catch { notify('Delete failed', 'error'); }
  };

  const isAdmin = authUser?.role === 'admin';

  if (!authChecked) return <div className="app-loading"><div className="spinner-lg" /></div>;

  if (!authUser) return <AuthPage onLogin={handleLogin} notify={notify} />;

  const navItems = [
    { id: 'home',     label: 'Overview',              icon: Icons.eye,    show: true },
    { id: 'add',      label: 'Add Word',               icon: Icons.plus,   show: isAdmin },
    { id: 'bulk',     label: 'Bulk Add',               icon: Icons.upload, show: isAdmin },
    { id: 'list',     label: `Vault (${stats.total})`, icon: Icons.book,   show: true },
    { id: 'quiz',     label: 'Flashcards',             icon: Icons.flash,  show: true },
    { id: 'analysis', label: 'Analysis',               icon: Icons.chart,  show: true },
  ].filter(n => n.show);

  return (
    <div className="app">
      {/* Navbar */}
      <header className="navbar">
        <div className="navbar__inner">
          <button className="navbar__logo" onClick={() => { setPage('home'); setMenuOpen(false); }}>
            <span className="logo-icon"><Icon d={Icons.book} size={20} /></span>
            <span className="logo-text">GRE <strong>VocabVault</strong></span>
          </button>

          {/* Desktop nav */}
          <nav className="navbar__nav navbar__nav--desktop">
            {navItems.map(n => (
              <button key={n.id} className={`nav-btn ${page === n.id ? 'nav-btn--active' : ''}`} onClick={() => setPage(n.id)}>
                <Icon d={n.icon} size={15} />{n.label}
              </button>
            ))}
          </nav>

          <div className="navbar__right">
            {isAdmin && <span className="admin-badge"><Icon d={Icons.shield} size={12} /> Admin</span>}
            <span className="user-pill"><Icon d={Icons.user} size={13} />{authUser.username}</span>
            <button className="icon-btn" title="Logout" onClick={handleLogout}><Icon d={Icons.logout} size={16} /></button>
            {/* Mobile hamburger */}
            <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
              <Icon d={menuOpen ? Icons.close : Icons.menu} size={22} />
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="mobile-menu">
            {navItems.map(n => (
              <button key={n.id} className={`mobile-menu__item ${page === n.id ? 'mobile-menu__item--active' : ''}`}
                onClick={() => { setPage(n.id); setMenuOpen(false); }}>
                <Icon d={n.icon} size={16} />{n.label}
              </button>
            ))}
            <button className="mobile-menu__item mobile-menu__item--logout" onClick={handleLogout}>
              <Icon d={Icons.logout} size={16} /> Logout
            </button>
          </div>
        )}
      </header>

      {notification && <div className={`notification notification--${notification.type}`}>{notification.msg}</div>}

      <main className="main">
        {page === 'home'     && <HomePage stats={stats} setPage={setPage} words={words} isAdmin={isAdmin} />}
        {page === 'add'      && isAdmin && <AddWordPage notify={notify} fetchWords={fetchWords} fetchStats={fetchStats} loading={loading} setLoading={setLoading} />}
        {page === 'bulk'     && isAdmin && <BulkAddPage notify={notify} fetchWords={fetchWords} fetchStats={fetchStats} />}
        {page === 'list'     && <WordListPage words={words} onMastered={handleMastered} onDelete={handleDelete} isAdmin={isAdmin} />}
        {page === 'quiz'     && <QuizPage words={words} onMastered={handleMastered} notify={notify} authUser={authUser} />}
        {page === 'analysis' && <AnalysisPage authUser={authUser} isAdmin={isAdmin} />}
      </main>
    </div>
  );
}

// ─── Auth Page (Login + Register) ─────────────────────────────────────────────
function AuthPage({ onLogin, notify }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? `${AUTH_API}/login` : `${AUTH_API}/register`;
      const res = await axios.post(endpoint, { username, password });
      onLogin(res.data.user, res.data.token);
    } catch (e) {
      setError(e.response?.data?.error || 'Something went wrong');
    }
    setLoading(false);
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <Icon d={Icons.book} size={32} />
          <div className="auth-logo__text">GRE <strong>VocabVault</strong></div>
        </div>
        <p className="auth-tagline">AI-powered GRE vocabulary preparation</p>

        <div className="auth-tabs">
          <button className={`auth-tab ${mode === 'login' ? 'auth-tab--active' : ''}`} onClick={() => { setMode('login'); setError(''); }}>Login</button>
          <button className={`auth-tab ${mode === 'register' ? 'auth-tab--active' : ''}`} onClick={() => { setMode('register'); setError(''); }}>Register</button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Username</label>
            <input className="input" placeholder="Enter username" value={username}
              onChange={e => setUsername(e.target.value)} required autoFocus />
          </div>
          <div className="input-group">
            <label className="input-label">Password</label>
            <input className="input" type="password" placeholder={mode === 'register' ? 'Min 6 characters' : 'Enter password'}
              value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          {error && <div className="auth-error"><Icon d={Icons.close} size={13} /> {error}</div>}
          {mode === 'register' && (
            <div className="auth-note"><Icon d={Icons.shield} size={13} /> You will be registered as a regular user. Admin access is granted separately.</div>
          )}
          <button className="btn btn--primary btn--full" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" /> {mode === 'login' ? 'Logging in...' : 'Registering...'}</> : mode === 'login' ? 'Login' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Home Page ────────────────────────────────────────────────────────────────
function HomePage({ stats, setPage, words, isAdmin }) {
  const recent = words.slice(0, 8);
  return (
    <div className="home">
      <div className="hero">
        <div className="hero__badge"><Icon d={Icons.sparkle} size={13} /> AI-powered GRE prep</div>
        <h1 className="hero__title">Build your vocabulary.<br /><span className="hero__accent">Ace the GRE.</span></h1>
        <p className="hero__sub">Your personal GRE vocabulary vault — study smarter, not harder.</p>
        <div className="hero__cta">
          {isAdmin && <button className="btn btn--primary btn--lg" onClick={() => setPage('bulk')}><Icon d={Icons.upload} size={16} /> Bulk Add Words</button>}
          <button className="btn btn--secondary btn--lg" onClick={() => setPage('quiz')}><Icon d={Icons.flash} size={16} /> Start Flashcards</button>
          <button className="btn btn--secondary btn--lg" onClick={() => setPage('list')}><Icon d={Icons.book} size={16} /> Browse Vault</button>
        </div>
      </div>
      <div className="stats-row">
        {[
          { label: 'Total Words',   value: stats.total,      icon: Icons.book,  color: 'blue'   },
          { label: 'Mastered',      value: stats.mastered,   icon: Icons.check, color: 'green'  },
          { label: 'Added Today',   value: stats.addedToday, icon: Icons.plus,  color: 'purple' },
          { label: 'In Flashcards', value: stats.remaining,  icon: Icons.flash, color: 'orange' },
        ].map(s => (
          <div key={s.label} className={`stat-card stat-card--${s.color}`}>
            <div className="stat-card__icon"><Icon d={s.icon} size={18} /></div>
            <div className="stat-card__value">{s.value}</div>
            <div className="stat-card__label">{s.label}</div>
          </div>
        ))}
      </div>
      {recent.length > 0 && (
        <section className="recent">
          <div className="section-header">
            <h2 className="section-title">Recent words</h2>
            <button className="link-btn" onClick={() => setPage('list')}>View all →</button>
          </div>
          <div className="recent-grid">
            {recent.map(w => (
              <div key={w._id} className={`word-chip ${w.mastered ? 'word-chip--mastered' : ''}`}>
                <span className="word-chip__word">{w.word}</span>
                <span className="word-chip__pos">{w.partOfSpeech}</span>
                {w.mastered && <span className="word-chip__check"><Icon d={Icons.check} size={12} /></span>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ─── Add Word Page (admin only) ───────────────────────────────────────────────
function AddWordPage({ notify, fetchWords, fetchStats, loading, setLoading }) {
  const [word, setWord] = useState('');
  const [className, setClassName] = useState('');
  const [enriched, setEnriched] = useState(null);
  const [enriching, setEnriching] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleEnrich = async () => {
    if (!word.trim()) return notify('Enter a word first', 'error');
    setEnriching(true); setEnriched(null);
    try {
      const res = await axios.post(`${API}/enrich`, { word: word.trim() }, { headers: getHeaders() });
      setEnriched(res.data);
    } catch (e) { notify(e.response?.data?.error || 'AI enrichment failed', 'error'); }
    setEnriching(false);
  };

  const handleSave = async () => {
    if (!enriched) return;
    setLoading(true);
    try {
      await axios.post(API, { word: word.trim(), class: className, ...enriched }, { headers: getHeaders() });
      setSaved(true); notify(`✅ "${word}" saved!`);
      fetchWords(); fetchStats();
      setTimeout(() => { setWord(''); setEnriched(null); setSaved(false); setClassName(''); }, 1500);
    } catch (e) { notify(e.response?.data?.error || 'Save failed', 'error'); }
    setLoading(false);
  };

  return (
    <div className="add-page">
      <div className="page-header"><h1 className="page-title">Add a word</h1><p className="page-sub">Type a word and let AI do the heavy lifting</p></div>
      <div className="add-form">
        <div className="input-group">
          <label className="input-label">Word</label>
          <div className="input-row">
            <input className="input" placeholder="e.g. ephemeral, ubiquitous..." value={word}
              onChange={e => { setWord(e.target.value); setEnriched(null); setSaved(false); }}
              onKeyDown={e => e.key === 'Enter' && handleEnrich()} disabled={enriching} />
            <input className="input input--sm" placeholder="Group / session" value={className} onChange={e => setClassName(e.target.value)} />
          </div>
        </div>
        <button className="btn btn--primary btn--ai" onClick={handleEnrich} disabled={enriching || !word.trim()}>
          {enriching ? <><span className="spinner" /> Generating...</> : <><Icon d={Icons.sparkle} size={15} /> Enrich with AI</>}
        </button>
        {enriched && (
          <div className="enriched-card">
            <div className="enriched-word">{word}</div>
            <div className="enriched-section"><label className="enriched-label">Definition</label>
              <div className="enriched-meaning"><span className="pos-badge">{enriched.partOfSpeech}</span>{enriched.meaning}</div></div>
            <div className="enriched-section"><label className="enriched-label">Example sentences</label>
              <ol className="sentences-list">{enriched.sentences?.map((s, i) => <li key={i}>{s}</li>)}</ol></div>
            <div className="enriched-row">
              <div className="enriched-section"><label className="enriched-label">Synonyms</label>
                <div className="tags">{enriched.synonyms?.map((s, i) => <span key={i} className="tag">{s}</span>)}</div></div>
              <div className="enriched-section"><label className="enriched-label">Memory trick</label>
                <div className="mnemonic"><Icon d={Icons.sparkle} size={13} /> {enriched.mnemonic}</div></div>
            </div>
            <button className="btn btn--green btn--full" onClick={handleSave} disabled={loading || saved}>
              {saved ? <><Icon d={Icons.check} size={16} /> Saved!</> : loading ? 'Saving...' : <><Icon d={Icons.plus} size={16} /> Save to Vault</>}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Bulk Add Page (admin only) ───────────────────────────────────────────────
function BulkAddPage({ notify, fetchWords, fetchStats }) {
  const [rawInput, setRawInput] = useState('');
  const [groupName, setGroupName] = useState('');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, word: '', status: '' });
  const [results, setResults] = useState([]);
  const [done, setDone] = useState(false);
  const stopRef = useRef(false);

  const parseWords = (text) => text.split(/[\n,]+/).map(w => w.trim()).filter(w => w.length > 0);

  const handleStart = async () => {
    const wordList = parseWords(rawInput);
    if (wordList.length === 0) return notify('Enter at least one word', 'error');
    setProcessing(true); setDone(false); setResults([]);
    stopRef.current = false;
    setProgress({ current: 0, total: wordList.length, word: '', status: '' });
    const batchResults = [];
    for (let i = 0; i < wordList.length; i++) {
      if (stopRef.current) break;
      const word = wordList[i];
      setProgress({ current: i + 1, total: wordList.length, word, status: 'enriching' });
      try {
        const enrichRes = await axios.post(`${API}/enrich`, { word }, { headers: getHeaders() });
        setProgress({ current: i + 1, total: wordList.length, word, status: 'saving' });
        await axios.post(API, { word, class: groupName, ...enrichRes.data }, { headers: getHeaders() });
        batchResults.push({ word, status: 'success' });
      } catch (e) {
        const msg = e.response?.data?.error || 'Failed';
        batchResults.push({ word, status: msg.toLowerCase().includes('already exists') ? 'duplicate' : 'error', msg });
      }
      setResults([...batchResults]);
      if (i < wordList.length - 1) await new Promise(r => setTimeout(r, 400));
    }
    setProcessing(false); setDone(true);
    fetchWords(); fetchStats();
    notify(`✅ Done! ${batchResults.filter(r => r.status === 'success').length} / ${wordList.length} words saved.`);
  };

  const pct = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;

  return (
    <div className="bulk-page">
      <div className="page-header"><h1 className="page-title">Bulk Add Words</h1><p className="page-sub">Paste all words — AI enriches and saves each one automatically</p></div>
      {!processing && !done && (
        <div className="bulk-form">
          <div className="input-group"><label className="input-label">Group / Session name</label>
            <input className="input" placeholder="e.g. Day 1, Group 3..." value={groupName} onChange={e => setGroupName(e.target.value)} /></div>
          <div className="input-group">
            <label className="input-label">Words <span className="input-hint">({parseWords(rawInput).length} detected)</span></label>
            <textarea className="input textarea" rows={8} placeholder="ephemeral, ubiquitous, pernicious..." value={rawInput} onChange={e => setRawInput(e.target.value)} />
          </div>
          <button className="btn btn--primary btn--lg btn--full" onClick={handleStart} disabled={parseWords(rawInput).length === 0}>
            <Icon d={Icons.sparkle} size={16} /> Enrich &amp; Save All ({parseWords(rawInput).length} words)
          </button>
        </div>
      )}
      {(processing || done) && (
        <div className="bulk-progress">
          {processing && <div className="progress-header">
            <div className="progress-status"><span className="spinner" /><strong>{progress.word}</strong><span className="progress-action">{progress.status === 'enriching' ? '— AI...' : '— saving...'}</span></div>
            <div className="progress-counter">{progress.current} / {progress.total}</div>
          </div>}
          <div className="progress-bar-wrap"><div className="progress-bar" style={{ width: `${pct}%` }} /></div>
          {done && <div className="bulk-summary">
            <div className="summary-pill summary-pill--green">{results.filter(r => r.status === 'success').length} saved</div>
            {results.filter(r => r.status === 'duplicate').length > 0 && <div className="summary-pill summary-pill--yellow">⚠ {results.filter(r => r.status === 'duplicate').length} duplicates</div>}
            {results.filter(r => r.status === 'error').length > 0 && <div className="summary-pill summary-pill--red">✕ {results.filter(r => r.status === 'error').length} errors</div>}
          </div>}
          <div className="bulk-results">
            {results.map((r, i) => (
              <div key={i} className={`bulk-result bulk-result--${r.status}`}>
                <span className="bulk-result__word">{r.word}</span>
                <span className="bulk-result__badge">{r.status === 'success' && '✓'}{r.status === 'duplicate' && '⚠ exists'}{r.status === 'error' && '✕'}</span>
              </div>
            ))}
          </div>
          {done && <button className="btn btn--secondary" onClick={() => { setDone(false); setRawInput(''); setGroupName(''); setResults([]); }}><Icon d={Icons.plus} size={15} /> Add another batch</button>}
        </div>
      )}
    </div>
  );
}

// ─── Word List Page ───────────────────────────────────────────────────────────
function WordListPage({ words, onMastered, onDelete, isAdmin }) {
  const [selectedGroup, setSelectedGroup] = useState('__all__');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const groups = React.useMemo(() => {
    const map = {};
    words.forEach(w => {
      const g = w.class?.trim() || '__ungrouped__';
      map[g] = (map[g] || 0) + 1;
    });
    //  const named = Object.keys(map).filter(g => g !== '__ungrouped__').sort((a, b) => a.localeCompare(b));
    const named = Object.keys(map).filter(g => g !== '__ungrouped__').sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
    const result = [{ key: '__all__', label: 'All Words', count: words.length }];
    named.forEach(g => result.push({ key: g, label: g, count: map[g] }));
    if (map['__ungrouped__']) result.push({ key: '__ungrouped__', label: 'Ungrouped', count: map['__ungrouped__'] });
    return result;
  }, [words]);

  const filtered = React.useMemo(() => {
    return words.filter(w => {
      const wGroup = w.class?.trim() || '__ungrouped__';
      const matchGroup = selectedGroup === '__all__' || selectedGroup === wGroup;
      const matchSearch = w.word.toLowerCase().includes(search.toLowerCase());
      const matchFilter = filter === 'all' || (filter === 'mastered' ? w.mastered : !w.mastered);
      return matchGroup && matchSearch && matchFilter;
    }).sort((a, b) => a.word.localeCompare(b.word));
  }, [words, selectedGroup, search, filter]);

  const currentLabel = groups.find(g => g.key === selectedGroup)?.label || 'All Words';

  return (
    <div className="list-page">
      <div className="page-header">
        <div className="page-header__row">
          <div>
            <h1 className="page-title">Word Vault</h1>
            <p className="page-sub">{words.length} words · {groups.length - 1} groups</p>
          </div>
          <button className="btn btn--secondary groups-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
            <Icon d={Icons.folder} size={15} /> Groups
          </button>
        </div>
      </div>

      <div className={`vault-layout ${sidebarOpen ? 'vault-layout--open' : ''}`}>
        <aside className={`groups-sidebar ${sidebarOpen ? 'groups-sidebar--open' : ''}`}>
          <div className="groups-sidebar__title"><Icon d={Icons.folder} size={13} /> Groups
            <button className="groups-sidebar__close" onClick={() => setSidebarOpen(false)}><Icon d={Icons.close} size={14} /></button>
          </div>
          {groups.map(g => (
            <button key={g.key} className={`group-item ${selectedGroup === g.key ? 'group-item--active' : ''}`}
              onClick={() => { setSelectedGroup(g.key); setSidebarOpen(false); }}>
              <span className="group-item__label">{g.label}</span>
              <span className="group-item__count">{g.count}</span>
            </button>
          ))}
        </aside>

        <div className="vault-panel">
          <div className="list-toolbar">
            <div className="search-box"><Icon d={Icons.search} size={15} />
              <input className="search-input" placeholder={`Search in ${currentLabel}...`} value={search} onChange={e => setSearch(e.target.value)} /></div>
            <div className="filter-tabs">
              {['all', 'learning', 'mastered'].map(f => (
                <button key={f} className={`filter-tab ${filter === f ? 'filter-tab--active' : ''}`} onClick={() => setFilter(f)}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="vault-panel__header">
            <span className="vault-panel__group-name"><Icon d={selectedGroup === '__all__' ? Icons.grid : Icons.folder} size={14} />{currentLabel}</span>
            <span className="vault-panel__count">{filtered.length} words — A→Z</span>
          </div>
          <div className="word-list">
            {filtered.length === 0 && <div className="empty-state"><Icon d={Icons.book} size={40} /><p>No words found</p></div>}
            {filtered.map(w => <WordCard key={w._id} word={w} onMastered={onMastered} onDelete={onDelete} isAdmin={isAdmin} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

function WordCard({ word: w, onMastered, onDelete, isAdmin }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className={`word-card ${w.mastered ? 'word-card--mastered' : ''}`}>
      <div className="word-card__header" onClick={() => setExpanded(!expanded)}>
        <div className="word-card__left">
          <span className="word-card__word">{w.word}</span>
          <span className="word-card__pos">{w.partOfSpeech}</span>
          {w.mastered
            ? <span className="mastered-badge"><Icon d={Icons.check} size={11} /> Mastered</span>
            : <span className="flashcard-badge"><Icon d={Icons.flash} size={11} /> Learning</span>}
        </div>
        <div className="word-card__actions" onClick={e => e.stopPropagation()}>
          {w.mastered
            ? <button className="icon-btn icon-btn--yellow" title="Add back" onClick={() => onMastered(w._id, false)}><Icon d={Icons.refresh} size={14} /></button>
            : <button className="icon-btn icon-btn--green" title="Mark mastered" onClick={() => onMastered(w._id, true)}><Icon d={Icons.check} size={14} /></button>}
          {isAdmin && <button className="icon-btn icon-btn--red" title="Delete" onClick={() => onDelete(w._id)}><Icon d={Icons.trash} size={14} /></button>}
          <button className="icon-btn" onClick={() => setExpanded(!expanded)}><Icon d={expanded ? Icons.chevL : Icons.chevR} size={14} /></button>
        </div>
      </div>
      <div className="word-card__meaning">{w.meaning}</div>
      {expanded && (
        <div className="word-card__body">
          {w.sentences?.length > 0 && <div className="card-section"><div className="card-section__title">Examples</div><ol className="card-sentences">{w.sentences.map((s, i) => <li key={i}>{s}</li>)}</ol></div>}
          {w.synonyms?.length > 0 && <div className="card-section"><div className="card-section__title">Synonyms</div><div className="tags">{w.synonyms.map((s, i) => <span key={i} className="tag">{s}</span>)}</div></div>}
          {w.mnemonic && <div className="card-section"><div className="card-section__title">Memory trick</div><div className="mnemonic"><Icon d={Icons.sparkle} size={13} /> {w.mnemonic}</div></div>}
          <div className="card-meta">Added {new Date(w.dateAdded).toLocaleDateString()} · {w.reviewCount} reviews{w.class && ` · ${w.class}`}</div>
        </div>
      )}
    </div>
  );
}

// ─── Quiz helpers ─────────────────────────────────────────────────────────────
function buildMeaningOptions(current, allWords) {
  const correct = current.meaning;
  const wrongs = shuffle(allWords.filter(w => w._id !== current._id && w.meaning).map(w => w.meaning)).slice(0, 3);
  const fallbacks = ["To proceed cautiously", "Excessively talkative", "Lacking enthusiasm"];
  while (wrongs.length < 3) wrongs.push(fallbacks[wrongs.length]);
  return shuffle([{ text: correct, correct: true }, ...wrongs.slice(0, 3).map(t => ({ text: t, correct: false }))]);
}

function buildFillOptions(current, allWords) {
  const correctWord = current.word;
  const wrongWords = shuffle(allWords.filter(w => w._id !== current._id && w.word).map(w => w.word)).slice(0, 3);
  const fallbacks = ['ephemeral', 'ubiquitous', 'pernicious'];
  while (wrongWords.length < 3) wrongWords.push(fallbacks[wrongWords.length]);
  return shuffle([{ text: correctWord, correct: true }, ...wrongWords.slice(0, 3).map(t => ({ text: t, correct: false }))]);
}

function buildSentenceWithBlank(word, sentences) {
  if (!sentences?.length) return null;
  const wordLower = word.toLowerCase();
  let sentence = sentences.find(s => s.toLowerCase().includes(wordLower)) || sentences[0];
  const regex = new RegExp(`\\b${word}\\b`, 'gi');
  const blanked = sentence.replace(regex, '________');
  if (blanked !== sentence) return blanked;
  const idx = sentence.toLowerCase().indexOf(wordLower);
  if (idx === -1) return sentence + ' (________?)';
  return sentence.slice(0, idx) + '________' + sentence.slice(idx + word.length);
}

function pickQuestionType(word) {
  return (word.sentences?.length > 0 && Math.random() < 0.5) ? 'fillin' : 'meaning';
}

// ─── Quiz Page ────────────────────────────────────────────────────────────────
function QuizPage({ words, onMastered, notify, authUser }) {
  const [phase, setPhase] = useState('setup');
  const [quizDeck, setQuizDeck] = useState([]);
  const [selectedSets, setSelectedSets] = useState([]);
  const [wordCount, setWordCount] = useState(15);
  const [quizConfig, setQuizConfig] = useState(null);

  const allSets = React.useMemo(() => {
    const s = new Set();
    words.forEach(w => { if (w.class?.trim()) s.add(w.class.trim()); });
    // return [...s].sort();
    return [...s].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  }, [words]);

  const unmastered = words.filter(w => !w.mastered);
  const toggleSet = (set) => setSelectedSets(prev => prev.includes(set) ? prev.filter(s => s !== set) : [...prev, set]);

  const handleStartQuiz = () => {
    let pool = selectedSets.length > 0 ? unmastered.filter(w => selectedSets.includes(w.class?.trim())) : unmastered;
    if (pool.length === 0) { notify('No unmastered words in selected sets!', 'error'); return; }
    const deck = shuffle(pool).slice(0, wordCount);
    setQuizDeck(deck);
    setQuizConfig({ sets: selectedSets.length > 0 ? selectedSets : ['All'], wordCount: deck.length, startTime: Date.now() });
    setPhase('quiz');
  };

  const sessionSavedRef = useRef(false);

  const handleQuizComplete = (results) => {
    const endTime = Date.now();
    const correct = results.filter(r => r.correct).length;
    const wrong = results.length - correct;
    const score = results.length > 0 ? Math.round((correct / results.length) * 100) : 0;
    const timeTaken = Math.round((endTime - (quizConfig?.startTime || endTime)) / 1000);
    if (!sessionSavedRef.current) {
      sessionSavedRef.current = true;
      axios.post(SESSIONS_API, {
        sets: quizConfig?.sets || [], totalWords: results.length, correct, wrong,
        timeTakenSeconds: timeTaken, missedWords: results.filter(r => !r.correct).map(r => r.word), score,
      }, { headers: getHeaders() }).catch(e => console.error('Save session failed', e));
    }
    setQuizConfig(prev => ({ ...prev, results, endTime }));
    setPhase('summary');
  };

  const handleRestart = () => { setPhase('setup'); setQuizDeck([]); setQuizConfig(null); sessionSavedRef.current = false; };

  if (phase === 'setup') return <QuizSetup allSets={allSets} selectedSets={selectedSets} toggleSet={toggleSet} wordCount={wordCount} setWordCount={setWordCount} unmastered={unmastered} onStart={handleStartQuiz} />;
  if (phase === 'quiz') return <QuizRunner deck={quizDeck} words={words} onMastered={onMastered} onComplete={handleQuizComplete} />;
  if (phase === 'summary') return <QuizSummary config={quizConfig} onRestart={handleRestart} />;
}

function QuizSetup({ allSets, selectedSets, toggleSet, wordCount, setWordCount, unmastered, onStart }) {
  const pool = selectedSets.length > 0 ? unmastered.filter(w => selectedSets.includes(w.class?.trim())) : unmastered;
  const counts = [15, 30, 45, 60, 75, 90].filter(c => c <= pool.length + 14);
  return (
    <div className="quiz-setup">
      <div className="page-header"><h1 className="page-title">Flashcard Quiz</h1><p className="page-sub">Mix of meaning &amp; fill-in-the-blank questions</p></div>
      <div className="setup-section">
        <div className="setup-section__title"><Icon d={Icons.folder} size={15} /> Step 1 — Choose sets <span className="setup-hint">(empty = all words)</span></div>
        {allSets.length === 0
          ? <p style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>No named sets. All words will be used.</p>
          : <div className="set-checkboxes">{allSets.map(set => {
              const count = unmastered.filter(w => w.class?.trim() === set).length;
              return (
                <label key={set} className={`set-checkbox ${selectedSets.includes(set) ? 'set-checkbox--checked' : ''}`}>
                  <input type="checkbox" checked={selectedSets.includes(set)} onChange={() => toggleSet(set)} />
                  <span className="set-checkbox__label">{set}</span>
                  <span className="set-checkbox__count">{count}</span>
                </label>
              );
            })}</div>}
      </div>
      <div className="setup-section">
        <div className="setup-section__title"><Icon d={Icons.target} size={15} /> Step 2 — How many words?</div>
        <div className="count-pills">
          {counts.map(c => <button key={c} className={`count-pill ${wordCount === c ? 'count-pill--active' : ''}`} onClick={() => setWordCount(c)}>{c}</button>)}
          {pool.length > 0 && <button className={`count-pill ${wordCount === pool.length ? 'count-pill--active' : ''}`} onClick={() => setWordCount(pool.length)}>All ({pool.length})</button>}
        </div>
        <p className="setup-pool-info">{pool.length} words available · Using {Math.min(wordCount, pool.length)}</p>
      </div>
      <button className="btn btn--primary btn--lg" onClick={onStart} disabled={pool.length === 0}>
        <Icon d={Icons.flash} size={16} /> Start Quiz ({Math.min(wordCount, pool.length)} words)
      </button>
    </div>
  );
}

function QuizRunner({ deck, words, onMastered, onComplete }) {
  const [idx, setIdx] = useState(0);
  const [qType, setQType] = useState(null);
  const [options, setOptions] = useState([]);
  const [sentence, setSentence] = useState('');
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState([]);
  const current = deck[idx];

  useEffect(() => {
    if (!current) return;
    const type = pickQuestionType(current);
    setQType(type); setSelected(null); setRevealed(false);
    if (type === 'meaning') { setOptions(buildMeaningOptions(current, words)); setSentence(''); }
    else { setOptions(buildFillOptions(current, words)); setSentence(buildSentenceWithBlank(current.word, current.sentences) || ''); }
  }, [idx, current, words]);

  const advance = (wasCorrect) => {
    const newResults = [...results, { word: current.word, correct: wasCorrect, meaning: current.meaning }];
    setResults(newResults);
    if (idx + 1 >= deck.length) onComplete(newResults);
    else setIdx(idx + 1);
  };

  const handleSelect = (i) => { if (revealed) return; setSelected(i); setRevealed(true); };
  const handleNext = () => advance(options[selected]?.correct || false);
  const handleMasterThis = async () => { await onMastered(current._id, true); advance(options[selected]?.correct || false); };

  const isCorrect = revealed && options[selected]?.correct;
  const letters = ['A', 'B', 'C', 'D'];

  return (
    <div className="quiz-page">
      <div className="page-header">
        <h1 className="page-title">Quiz {qType && <span className={`qtype-badge qtype-badge--${qType === 'meaning' ? 'blue' : 'purple'}`}>{qType === 'meaning' ? 'Meaning' : 'Fill in blank'}</span>}</h1>
        <p className="page-sub">{idx + 1}/{deck.length} · <span className="quiz-stat-green">✓ {results.filter(r => r.correct).length}</span> · <span className="quiz-stat-red">✗ {results.filter(r => !r.correct).length}</span></p>
      </div>
      <div className="quiz-progress"><div className="quiz-progress__bar" style={{ width: `${((idx + 1) / deck.length) * 100}%` }} /></div>

      {qType === 'meaning' && (
        <div className={`quiz-card ${revealed ? (isCorrect ? 'quiz-card--correct' : 'quiz-card--wrong') : ''}`}>
          <div className="quiz-card__word">{current?.word}</div>
          {current?.partOfSpeech && <div className="quiz-card__pos">{current.partOfSpeech}</div>}
          <div className="quiz-card__prompt">What is the correct meaning?</div>
        </div>
      )}
      {qType === 'fillin' && (
        <div className={`quiz-card quiz-card--fillin ${revealed ? (isCorrect ? 'quiz-card--correct' : 'quiz-card--wrong') : ''}`}>
          <div className="quiz-card__fillin-label">Fill in the blank</div>
          <div className="quiz-card__sentence">{sentence}</div>
          {current?.partOfSpeech && <div className="quiz-card__pos">{current.partOfSpeech}</div>}
        </div>
      )}

      <div className="quiz-options">
        {options.map((opt, i) => {
          let cls = 'quiz-option';
          if (revealed) { if (opt.correct) cls += ' quiz-option--correct'; else if (i === selected) cls += ' quiz-option--wrong'; else cls += ' quiz-option--dim'; }
          else if (selected === i) cls += ' quiz-option--selected';
          return (
            <label key={i} className={cls} onClick={() => handleSelect(i)}>
              <span className="quiz-option__letter">{letters[i]}</span>
              <span className="quiz-option__text">{opt.text}</span>
              {revealed && opt.correct && <span className="quiz-option__icon quiz-option__icon--correct">✓</span>}
              {revealed && i === selected && !opt.correct && <span className="quiz-option__icon quiz-option__icon--wrong">✗</span>}
            </label>
          );
        })}
      </div>

      {revealed && (
        <div className={`quiz-feedback ${isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}`}>
          {isCorrect
            ? <><div className="quiz-feedback__title">🎉 Correct!</div>{current?.mnemonic && <div className="quiz-feedback__hint"><Icon d={Icons.sparkle} size={13} /> {current.mnemonic}</div>}</>
            : <><div className="quiz-feedback__title">✗ Not quite</div>
                <div className="quiz-feedback__correct">{qType === 'meaning' ? 'Correct: ' : 'Word was: '}<strong>{qType === 'meaning' ? current?.meaning : current?.word}</strong></div>
                {current?.mnemonic && <div className="quiz-feedback__hint"><Icon d={Icons.sparkle} size={13} /> {current.mnemonic}</div>}</>
          }
          <div className="quiz-feedback__actions">
            <button className="btn btn--outline" onClick={handleNext}><Icon d={Icons.chevR} size={15} /> Next</button>
            <button className="btn btn--green" onClick={handleMasterThis}><Icon d={Icons.check} size={15} /> Mastered + Next</button>
          </div>
        </div>
      )}
      {!revealed && qType === 'meaning' && current?.synonyms?.length > 0 && (
        <div className="quiz-synonyms"><span className="quiz-synonyms__label">Synonyms:</span>{current.synonyms.map((s, i) => <span key={i} className="tag">{s}</span>)}</div>
      )}
    </div>
  );
}

function QuizSummary({ config, onRestart }) {
  const { results = [], sets = [], startTime, endTime } = config || {};
  const correct = results.filter(r => r.correct).length;
  const wrong = results.length - correct;
  const score = results.length > 0 ? Math.round((correct / results.length) * 100) : 0;
  const timeTaken = Math.round(((endTime || Date.now()) - (startTime || Date.now())) / 1000);
  const scoreColor = score >= 80 ? 'green' : score >= 50 ? 'yellow' : 'red';
  const missedWords = results.filter(r => !r.correct);

  return (
    <div className="summary-page">
      <div className="summary-header">
        <div className="summary-icon">{score >= 80 ? '🏆' : score >= 50 ? '📈' : '💪'}</div>
        <h1 className="summary-title">Quiz Complete!</h1>
        <p className="summary-sub">{new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      </div>
      <div className="summary-score-ring">
        <div className={`score-ring score-ring--${scoreColor}`}>
          <div className="score-ring__value">{score}%</div>
          <div className="score-ring__label">Score</div>
        </div>
      </div>
      <div className="summary-stats">
        <div className="summary-stat summary-stat--green"><div className="summary-stat__val">{correct}</div><div className="summary-stat__lbl">Correct</div></div>
        <div className="summary-stat summary-stat--red"><div className="summary-stat__val">{wrong}</div><div className="summary-stat__lbl">Wrong</div></div>
        <div className="summary-stat summary-stat--blue"><div className="summary-stat__val">{results.length}</div><div className="summary-stat__lbl">Total</div></div>
        <div className="summary-stat summary-stat--purple"><div className="summary-stat__val">{Math.floor(timeTaken/60)}m {timeTaken%60}s</div><div className="summary-stat__lbl">Time</div></div>
      </div>
      {sets.length > 0 && sets[0] !== 'All' && <div className="summary-sets"><span className="summary-sets__label">Sets:</span>{sets.map((s, i) => <span key={i} className="tag">{s}</span>)}</div>}
      {missedWords.length > 0 && (
        <div className="summary-missed">
          <div className="summary-missed__title">Review these ({missedWords.length})</div>
          <div className="summary-missed__list">
            {missedWords.map((r, i) => <div key={i} className="missed-word"><span className="missed-word__word">{r.word}</span><span className="missed-word__meaning">{r.meaning}</span></div>)}
          </div>
        </div>
      )}
      <div className="summary-actions"><button className="btn btn--primary btn--lg" onClick={onRestart}><Icon d={Icons.flash} size={16} /> New Quiz</button></div>
    </div>
  );
}

// ─── Analysis Page ────────────────────────────────────────────────────────────
function AnalysisPage({ authUser, isAdmin }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');

  useEffect(() => {
    if (isAdmin) {
      axios.get(`${SESSIONS_API}/users`, { headers: getHeaders() })
        .then(r => setAllUsers(r.data)).catch(() => {});
    }
  }, [isAdmin]);

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    try {
      const params = isAdmin && selectedUser ? { username: selectedUser } : {};
      const res = await axios.get(SESSIONS_API, { headers: getHeaders(), params });
      setSessions(res.data);
    } catch {}
    setLoading(false);
  }, [isAdmin, selectedUser]);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  if (loading) return <div className="analysis-page"><div className="page-header"><h1 className="page-title">Analysis</h1></div><div className="spinner-lg" /></div>;

  const recent = [...sessions].reverse();
  const latest = sessions[0];
  const avgScore = sessions.length > 0 ? Math.round(sessions.reduce((a, s) => a + (s.score || 0), 0) / sessions.length) : 0;
  const totalWords = sessions.reduce((a, s) => a + (s.totalWords || 0), 0);
  const totalCorrect = sessions.reduce((a, s) => a + (s.correct || 0), 0);

  const barW = 36, barGap = 10, chartH = 160, maxSessions = 15;
  const chartData = recent.slice(-maxSessions);
  const chartW = Math.max(280, chartData.length * (barW + barGap));
  const pieR = 55, pieCirc = 2 * Math.PI * pieR;
  const correctPct = latest?.totalWords > 0 ? latest.correct / latest.totalWords : 0;

  return (
    <div className="analysis-page">
      <div className="page-header">
        <h1 className="page-title">Analysis</h1>
        <p className="page-sub">{sessions.length} sessions · {isAdmin ? (selectedUser || 'All users') : authUser.username}</p>
      </div>

      {isAdmin && (
        <div className="analysis-user-filter">
          <label className="input-label">View analysis for:</label>
          <select className="input input--select" value={selectedUser} onChange={e => setSelectedUser(e.target.value)}>
            <option value="">My sessions (admin)</option>
            {allUsers.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="empty-state"><Icon d={Icons.chart} size={40} /><p>No quiz sessions yet{selectedUser ? ` for ${selectedUser}` : ''}</p></div>
      ) : (
        <>
          <div className="stats-row" style={{ marginBottom: 24 }}>
            {[
              { label: 'Sessions',    value: sessions.length, color: 'blue' },
              { label: 'Avg Score',   value: `${avgScore}%`,  color: avgScore >= 70 ? 'green' : 'orange' },
              { label: 'Words Tested',value: totalWords,       color: 'purple' },
              { label: 'Correct',     value: totalCorrect,     color: 'green' },
            ].map(s => (
              <div key={s.label} className={`stat-card stat-card--${s.color}`}>
                <div className="stat-card__value">{s.value}</div>
                <div className="stat-card__label">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="analysis-grid">
            <div className="chart-card">
              <div className="chart-card__title"><Icon d={Icons.chart} size={15} /> Score history</div>
              <div className="chart-scroll">
                <svg width={chartW} height={chartH + 50} style={{ overflow: 'visible' }}>
                  {[0, 25, 50, 75, 100].map(pct => {
                    const y = chartH - (pct / 100) * chartH;
                    return <g key={pct}>
                      <line x1={0} y1={y} x2={chartW} y2={y} stroke="var(--border-default)" strokeWidth={0.5} strokeDasharray="3 3" />
                      <text x={-4} y={y + 4} textAnchor="end" fontSize={9} fill="var(--text-tertiary)">{pct}%</text>
                    </g>;
                  })}
                  {chartData.map((s, i) => {
                    const barH = Math.max(4, ((s.score || 0) / 100) * chartH);
                    const x = i * (barW + barGap);
                    const color = (s.score || 0) >= 80 ? '#3fb950' : (s.score || 0) >= 50 ? '#d29922' : '#f78166';
                    const dateStr = new Date(s.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
                    return <g key={i}>
                      <rect x={x} y={chartH - barH} width={barW} height={barH} rx={4} fill={color} opacity={0.85} />
                      <text x={x + barW / 2} y={chartH - barH - 4} textAnchor="middle" fontSize={9} fill="var(--text-secondary)">{s.score || 0}%</text>
                      <text x={x + barW / 2} y={chartH + 14} textAnchor="middle" fontSize={9} fill="var(--text-tertiary)">{dateStr}</text>
                    </g>;
                  })}
                </svg>
              </div>
            </div>

            {latest && (
              <div className="chart-card chart-card--pie">
                <div className="chart-card__title"><Icon d={Icons.award} size={15} /> Latest session</div>
                <div className="pie-wrap">
                  <svg width={140} height={140} viewBox="0 0 140 140">
                    <circle cx={70} cy={70} r={pieR} fill="none" stroke="var(--accent-orange-bg)" strokeWidth={16} />
                    <circle cx={70} cy={70} r={pieR} fill="none" stroke="var(--accent-green)" strokeWidth={16}
                      strokeDasharray={`${correctPct * pieCirc} ${(1 - correctPct) * pieCirc}`}
                      strokeDashoffset={pieCirc / 4} strokeLinecap="round" />
                    <text x={70} y={65} textAnchor="middle" fontSize={20} fontWeight="bold" fill="var(--text-primary)">{latest.score || 0}%</text>
                    <text x={70} y={82} textAnchor="middle" fontSize={10} fill="var(--text-secondary)">Score</text>
                  </svg>
                </div>
                <div className="pie-legend">
                  <div className="pie-leg"><span className="pie-leg__dot pie-leg__dot--green" />{latest.correct} correct</div>
                  <div className="pie-leg"><span className="pie-leg__dot pie-leg__dot--red" />{latest.wrong} wrong</div>
                </div>
                {latest.sets?.length > 0 && latest.sets[0] !== 'All' && <div className="pie-sets">{latest.sets.map((s, i) => <span key={i} className="tag">{s}</span>)}</div>}
              </div>
            )}
          </div>

          <div className="chart-card" style={{ marginTop: 16 }}>
            <div className="chart-card__title"><Icon d={Icons.clock} size={15} /> Session history</div>
            <div className="session-table-wrap">
              <div className="session-table">
                <div className="session-row session-row--header">
                  <span>Date</span><span>Score</span><span>✓</span><span>✗</span><span>Words</span><span>Time</span><span>Sets</span>
                </div>
                {sessions.map((s, i) => {
                  const mins = Math.floor((s.timeTakenSeconds || 0) / 60);
                  const secs = (s.timeTakenSeconds || 0) % 60;
                  const sc = (s.score || 0) >= 80 ? 'green' : (s.score || 0) >= 50 ? 'yellow' : 'red';
                  return (
                    <div key={i} className="session-row">
                      <span>{new Date(s.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: '2-digit' })}</span>
                      <span className={`session-score session-score--${sc}`}>{s.score || 0}%</span>
                      <span style={{ color: 'var(--accent-green)' }}>{s.correct}</span>
                      <span style={{ color: 'var(--accent-orange)' }}>{s.wrong}</span>
                      <span>{s.totalWords}</span>
                      <span>{mins}m {secs}s</span>
                      <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{s.sets?.join(', ') || 'All'}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
