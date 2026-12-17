// =============================================================
//  English Practice - app logic
//  Data and text are in library.js. Saved data is in the
//  browser's localStorage (key in EP_SETTINGS.storageKey).
// =============================================================

const APP_VERSION = 'ep-2';           // keep in step with CACHE in sw.js
const S = window.EP_SETTINGS;
const T = window.EP_TEXT;
const TOPICS = window.EP_TOPICS;

const $ = (id) => document.getElementById(id);

// ---------- Saved data ----------
// state = {
//   entries: [ { id, date, savedAt, topic, text, words, seconds, feedback } ],
//   topicPick: { date, index },   // today's topic
//   draft: { date, text, seconds } // unsaved words, so nothing is lost
// }
let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(S.storageKey);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && Array.isArray(s.entries)) return s;
    }
  } catch (e) { /* bad data: start fresh */ }
  return { entries: [], topicPick: null, draft: null };
}
function saveState() {
  localStorage.setItem(S.storageKey, JSON.stringify(state));
}

// ---------- Small helpers ----------
function todayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function dayNumber(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}
function niceDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}
function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
function fmtTime(sec) {
  sec = Math.round(sec);
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}
function joinText(a, b) {
  a = (a || '').trim(); b = (b || '').trim();
  if (!a) return b;
  if (!b) return a;
  return a + ' ' + b;
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
let toastTimer;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ---------- Fill in the screen text from library.js ----------
function fillText() {
  $('appName').textContent = T.appName;
  $('todayDate').textContent = niceDate(todayKey());
  $('topicLabel').textContent = T.topicLabel;
  $('anotherBtn').textContent = T.anotherTopic;
  $('speakLabel').textContent = T.speak;
  $('retryBtn').textContent = T.retry;
  $('saveBtn').textContent = T.save;
  $('answer').placeholder = T.placeholder;
  $('feedbackTitle').textContent = T.feedbackTitle;
  $('againBtn').textContent = T.practiseAgain;
  $('newTopicBtn').textContent = T.newTopic;
  $('tabToday').textContent = T.todayTab;
  $('tabHistory').textContent = T.historyTab;
  $('tabMore').textContent = T.moreTab;
  $('statStreakLbl').textContent = T.streak;
  $('statCountLbl').textContent = T.sessions;
  $('statWordsLbl').textContent = T.words;
  $('backupBtn').textContent = T.backup;
  $('restoreBtn').textContent = T.restore;
  $('backupHint').textContent = T.backupHint;
  $('aboutText').textContent = T.aboutText;
  $('versionText').textContent = APP_VERSION;
}

// ---------- Today's topic ----------
function currentTopicIndex() {
  const key = todayKey();
  if (!state.topicPick || state.topicPick.date !== key) {
    state.topicPick = { date: key, index: dayNumber(key) % TOPICS.length };
    saveState();
  }
  return state.topicPick.index;
}
function showTopic() {
  const t = TOPICS[currentTopicIndex()];
  $('topicTitle').textContent = t.title;
  $('topicHints').innerHTML = t.hints.map((h) => '<li>' + escapeHtml(h) + '</li>').join('');
}
function anotherTopic() {
  const now = currentTopicIndex();
  let next = now;
  while (TOPICS.length > 1 && next === now) next = Math.floor(Math.random() * TOPICS.length);
  state.topicPick.index = next;
  saveState();
  showTopic();
}

// ---------- Today's answer (draft, time, words) ----------
let seconds = 0;          // speaking time for this answer
let currentEntryId = null; // set after Save, so saving again updates the same entry

function restoreDraft() {
  const d = state.draft;
  if (d && d.date === todayKey()) {
    $('answer').value = d.text || '';
    seconds = d.seconds || 0;
    currentEntryId = d.entryId || null;
  } else {
    state.draft = null;
  }
  updateMeter();
}
function storeDraft() {
  state.draft = { date: todayKey(), text: $('answer').value, seconds, entryId: currentEntryId };
  saveState();
}
function updateMeter() {
  $('timeShown').textContent = fmtTime(seconds);
  $('wordsShown').textContent = countWords($('answer').value);
  const over = $('answer').value.trim().length > S.maxChars;
  $('tooLongHint').textContent = over ? fill(T.tooLongHint) : '';
  $('tooLongHint').classList.toggle('hidden', !over);
}
function markUnsaved() {
  $('saveBtn').disabled = false;
  $('saveBtn').textContent = T.save;
}
function markSaved() {
  $('saveBtn').disabled = true;
  $('saveBtn').textContent = T.saved;
}

function saveAnswer() {
  const text = $('answer').value.trim();
  if (!text) { toast(T.emptyAnswer); return; }
  const topic = TOPICS[currentTopicIndex()].title;
  let entry = currentEntryId && state.entries.find((e) => e.id === currentEntryId);
  if (!entry) {
    entry = { id: 'e' + Date.now(), date: todayKey(), feedback: null };
    state.entries.push(entry);
    currentEntryId = entry.id;
  }
  if (entry.text !== text || entry.topic !== topic) { entry.feedback = null; delete entry.feedbackError; }
  entry.savedAt = new Date().toISOString();
  entry.topic = topic;
  entry.text = text;
  entry.words = countWords(text);
  entry.seconds = Math.round(seconds);
  storeDraft();
  markSaved();
  toast(T.saved);
  renderHistory();

  // Send the saved answer for feedback and show it.
  requestFeedback(entry, true);
}

function startAgain() {
  if (listening) stopListening();
  $('answer').value = '';
  $('interim').textContent = '';
  seconds = 0;
  currentEntryId = null;
  storeDraft();
  updateMeter();
  markUnsaved();
  renderFeedback(null);
}
function practiseAgain() {          // same topic, empty answer
  startAgain();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function newTopicAndAgain() {       // new topic, empty answer
  startAgain();
  anotherTopic();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------- AI feedback ----------
// Sends ONLY the topic and the answer text to the small Cloudflare Worker,
// which asks the AI and returns:
//   { mistakes: [{ said, better, why }], better_version, new_words: [{ word, meaning, example }], tip }
// or { error: 'daily_limit' | 'too_long' | 'empty' | 'ai_error' | 'ai_format' | 'not_allowed' | 'bad_request' }
function fill(str, n) {
  return String(str).replace('{max}', S.maxChars.toLocaleString('en-US')).replace('{n}', n == null ? '' : n.toLocaleString('en-US'));
}

// Keep only the expected fields, as plain text, so odd replies can't break the screen.
function cleanFeedback(raw) {
  const str = (v) => (v == null ? '' : String(v)).trim();
  const arr = (v) => (Array.isArray(v) ? v : []);
  const fb = {
    mistakes: arr(raw.mistakes).map((m) => ({ said: str(m && m.said), better: str(m && m.better), why: str(m && m.why) }))
      .filter((m) => m.said || m.better).slice(0, 8),
    betterVersion: str(raw.better_version),
    newWords: arr(raw.new_words).map((w) => ({ word: str(w && w.word), meaning: str(w && w.meaning), example: str(w && w.example) }))
      .filter((w) => w.word).slice(0, 5),
    tip: str(raw.tip),
    at: new Date().toISOString()
  };
  if (!fb.mistakes.length && !fb.betterVersion && !fb.newWords.length && !fb.tip) return null;
  return fb;
}

// Returns { fb } or { error: code }
async function getFeedback(entry) {
  if (entry.text.length > S.maxChars) return { error: 'too_long' };
  if (navigator.onLine === false) return { error: 'offline' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), S.feedbackWaitSeconds * 1000);
  let res;
  try {
    res = await fetch(S.feedbackUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: entry.topic, text: entry.text }),
      credentials: 'omit',
      signal: ctrl.signal
    });
  } catch (e) {
    clearTimeout(timer);
    return { error: (e && e.name === 'AbortError') ? 'server' : 'offline' };
  }
  clearTimeout(timer);
  let data = null;
  try { data = await res.json(); } catch (e) { /* not JSON */ }
  if (res.status === 429 || (data && data.error === 'daily_limit')) return { error: 'daily_limit' };
  if (data && data.error) return { error: data.error };
  if (!res.ok || !data) return { error: 'server' };
  const fb = cleanFeedback(data);
  return fb ? { fb } : { error: 'server' };
}

function errorText(code, entry) {
  if (code === 'daily_limit') return T.errDailyLimit;
  if (code === 'offline') return T.errOffline;
  if (code === 'too_long') return fill(T.errTooLong, entry ? entry.text.length : 0);
  if (code === 'not_allowed') return T.errNotAllowed;
  return T.errServer;
}
function canRetry(code) {
  return code !== 'daily_limit' && code !== 'too_long' && code !== 'not_allowed';
}

let feedbackFor = null; // id of the entry whose feedback is being fetched for the Today screen
const busy = new Set(); // entry ids waiting for feedback

async function requestFeedback(entry, onToday) {
  if (busy.has(entry.id)) return;
  busy.add(entry.id);
  if (onToday) { feedbackFor = entry.id; renderFeedback({ loading: true }); }
  renderHistory();
  const sentText = entry.text;
  const r = await getFeedback(entry);
  busy.delete(entry.id);
  const still = state.entries.find((e) => e.id === entry.id);
  if (!still) { renderHistory(); return; }          // deleted while waiting
  if (still.text !== sentText) {                    // changed and saved again while waiting
    requestFeedback(still, feedbackFor === still.id);
    return;
  }
  if (r.fb) { still.feedback = r.fb; delete still.feedbackError; }
  else still.feedbackError = r.error;
  saveState();
  // Only redraw Today if it is still showing this answer.
  if (feedbackFor === entry.id && currentEntryId === entry.id) {
    renderFeedback(r.fb ? r.fb : { error: r.error, entry });
  }
  renderHistory();
}

// The feedback content as HTML (used on Today and in History).
function feedbackHtml(fb) {
  let h = '';
  h += '<div class="fb-sec"><div class="fb-head"><h4>' + escapeHtml(T.mistakesTitle) + '</h4></div>';
  if (!fb.mistakes.length) h += '<div>' + escapeHtml(T.noMistakes) + '</div>';
  fb.mistakes.forEach((m) => {
    h += '<div class="mistake">' +
      (m.said ? '<div><small>' + escapeHtml(T.youSaid) + '</small><span class="said">' + escapeHtml(m.said) + '</span></div>' : '') +
      (m.better ? '<div><small>' + escapeHtml(T.betterSaid) + '</small><span class="better">' + escapeHtml(m.better) + '</span></div>' : '') +
      (m.why ? '<div class="why">' + escapeHtml(m.why) + '</div>' : '') +
      '</div>';
  });
  h += '</div>';
  if (fb.betterVersion) {
    h += '<div class="fb-sec"><div class="fb-head"><h4>' + escapeHtml(T.betterTitle) + '</h4>' + sayBtn(fb.betterVersion) + '</div>' +
      '<div class="better-text">' + escapeHtml(fb.betterVersion) + '</div></div>';
  }
  if (fb.newWords.length) {
    h += '<div class="fb-sec"><div class="fb-head"><h4>' + escapeHtml(T.wordsTitle) + '</h4></div>';
    fb.newWords.forEach((w) => {
      const spoken = w.word + '. ' + (w.meaning ? w.meaning + '. ' : '') + w.example;
      h += '<div class="word"><div class="fb-head"><span class="w">' + escapeHtml(w.word) + '</span>' + sayBtn(spoken) + '</div>' +
        (w.meaning ? '<div class="m">' + escapeHtml(w.meaning) + '</div>' : '') +
        (w.example ? '<div class="ex">' + escapeHtml(w.example) + '</div>' : '') + '</div>';
    });
    h += '</div>';
  }
  if (fb.tip) {
    h += '<div class="fb-sec"><div class="fb-head"><h4>' + escapeHtml(T.tipTitle) + '</h4></div><div class="tip">' + escapeHtml(fb.tip) + '</div></div>';
  }
  return h;
}

// renderFeedback(null) = nothing yet; ({loading}) ; ({error, entry}) ; or a feedback object
function renderFeedback(fb) {
  stopSpeaking();
  const card = $('feedbackCard');
  const body = $('feedbackBody');
  const again = $('againRow');
  if (!fb) {
    feedbackFor = null;
    card.classList.remove('has');
    again.classList.add('hidden');
    body.textContent = T.feedbackSoon;
    return;
  }
  card.classList.add('has');
  if (fb.loading) {
    again.classList.add('hidden');
    body.innerHTML = '<div class="fb-msg"><span class="spinner"></span>' + escapeHtml(T.feedbackLoading) + '</div>';
    return;
  }
  again.classList.remove('hidden');
  if (fb.error) {
    body.innerHTML = '<div class="fb-msg">' + escapeHtml(errorText(fb.error, fb.entry)) + '</div>' +
      (canRetry(fb.error) ? '<div class="row end" style="margin-top:10px"><button id="fbRetry">' + escapeHtml(T.tryAgain) + '</button></div>' : '');
    const btn = $('fbRetry');
    if (btn) btn.onclick = () => {
      const e = state.entries.find((x) => x.id === currentEntryId);
      if (e) requestFeedback(e, true);
    };
    return;
  }
  body.innerHTML = feedbackHtml(fb);
}

// ---------- Read aloud (phone's built-in voice, free) ----------
const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let speakingBtn = null;
function sayBtn(text) {
  if (!canSpeak) return '';
  return '<button class="say" data-say="' + escapeHtml(text) + '">' + escapeHtml(T.readAloud) + '</button>';
}
function pickVoice() {
  const voices = speechSynthesis.getVoices() || [];
  return voices.find((v) => v.lang === S.speechLang) || voices.find((v) => (v.lang || '').startsWith('en')) || null;
}
function stopSpeaking() {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  if (speakingBtn) { speakingBtn.classList.remove('on'); speakingBtn.textContent = T.readAloud; speakingBtn = null; }
}
function onSayClick(btn) {
  if (speakingBtn === btn) { stopSpeaking(); return; }
  stopSpeaking();
  if (listening) stopListening();
  const u = new SpeechSynthesisUtterance(btn.getAttribute('data-say'));
  u.lang = S.speechLang;
  u.rate = S.readAloudRate;
  const v = pickVoice();
  if (v) u.voice = v;
  u.onend = u.onerror = () => { if (speakingBtn === btn) { btn.classList.remove('on'); btn.textContent = T.readAloud; speakingBtn = null; } };
  speakingBtn = btn;
  btn.classList.add('on');
  btn.textContent = T.stopReading;
  speechSynthesis.speak(u);
}

// ---------- Speech recognition (browser's built-in, free) ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
let listening = false;   // what the user wants
let baseText = '';       // text that was already there when this listening run started
let runFinal = '';       // final text heard in the current recognition run
let tickTimer = null;
let lastTick = 0;
let quickEnds = 0;       // guards against endless restarts

function showNotice(msg) {
  const n = $('speechNotice');
  if (msg) { n.textContent = msg; n.classList.remove('hidden'); }
  else n.classList.add('hidden');
}

function buildFinal(results) {
  // Rebuild the final text from all results of this run.
  // Some Android phones repeat earlier words inside later results;
  // if a new piece starts with the previous one, replace instead of adding.
  const pieces = [];
  let interim = '';
  for (let i = 0; i < results.length; i++) {
    const t = results[i][0].transcript.trim();
    if (!t) continue;
    if (results[i].isFinal) {
      const prev = pieces[pieces.length - 1];
      if (prev && t.toLowerCase().startsWith(prev.toLowerCase())) pieces[pieces.length - 1] = t;
      else pieces.push(t);
    } else {
      interim = joinText(interim, t);
    }
  }
  return { final: pieces.join(' '), interim };
}

function startListening() {
  if (!SR) { showNotice(T.noSpeech); return; }
  showNotice('');
  listening = true;
  baseText = $('answer').value;
  runFinal = '';
  quickEnds = 0;
  $('answer').readOnly = true;
  $('speakBtn').classList.add('on');
  $('speakLabel').textContent = T.stop;
  $('status').textContent = T.listening;
  markUnsaved();
  lastTick = Date.now();
  tickTimer = setInterval(() => {
    const now = Date.now();
    seconds += (now - lastTick) / 1000;
    lastTick = now;
    updateMeter();
  }, 250);
  runRecognition();
}

function runRecognition() {
  rec = new SR();
  rec.lang = S.speechLang;
  rec.continuous = true;
  rec.interimResults = true;
  const startedAt = Date.now();

  rec.onresult = (ev) => {
    const r = buildFinal(ev.results);
    runFinal = r.final;
    $('answer').value = joinText(baseText, runFinal);
    $('interim').textContent = r.interim;
    updateMeter();
  };
  rec.onerror = (ev) => {
    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { showNotice(T.micBlocked); stopListening(); }
    else if (ev.error === 'audio-capture') { showNotice(T.noMicFound); stopListening(); }
    else if (ev.error === 'network') { showNotice(T.networkError); stopListening(); }
    // 'no-speech' and 'aborted' are normal: we just carry on.
  };
  rec.onend = () => {
    // Keep what was heard, then restart if the user is still speaking.
    baseText = joinText(baseText, runFinal);
    runFinal = '';
    $('answer').value = baseText;
    $('interim').textContent = '';
    if (!listening) return;
    quickEnds = (Date.now() - startedAt < 1000) ? quickEnds + 1 : 0;
    if (quickEnds > 5) { stopListening(); return; }
    try { runRecognition(); } catch (e) { stopListening(); }
  };
  try { rec.start(); } catch (e) { stopListening(); }
}

function stopListening() {
  listening = false;
  clearInterval(tickTimer);
  if (rec) { try { rec.stop(); } catch (e) {} }
  $('answer').readOnly = false;
  $('speakBtn').classList.remove('on');
  $('speakLabel').textContent = T.speak;
  $('status').textContent = '';
  updateMeter();
  // Give the last words a moment to arrive, then keep them.
  setTimeout(storeDraft, 800);
}

// ---------- History ----------
function streakDays() {
  const days = new Set(state.entries.map((e) => dayNumber(e.date)));
  let d = dayNumber(todayKey());
  if (!days.has(d)) d -= 1; // today not done yet: count from yesterday
  let n = 0;
  while (days.has(d)) { n++; d--; }
  return n;
}
const openCards = {}; // history cards the user has opened, kept open when the list redraws
function renderHistory() {
  $('statStreak').textContent = streakDays();
  $('statCount').textContent = state.entries.length;
  $('statWords').textContent = state.entries.reduce((s, e) => s + (e.words || 0), 0);

  const list = $('historyList');
  if (!state.entries.length) {
    list.innerHTML = '<div class="empty">' + escapeHtml(T.historyEmpty) + '</div>';
    return;
  }
  const sorted = state.entries.slice().sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));
  list.innerHTML = sorted.map((e) => {
    const hid = openCards[e.id] ? '' : ' hidden';
    return '<div class="card entry" data-id="' + e.id + '">' +
      '<h3>' + escapeHtml(e.topic) + '</h3>' +
      '<div class="meta">' + escapeHtml(niceDate(e.date)) + ' · ' + e.words + ' ' + T.words + ' · ' + fmtTime(e.seconds || 0) + '</div>' +
      '<div class="text' + hid + '">' + escapeHtml(e.text) + '</div>' +
      '<div class="fb' + hid + '">' + historyFeedback(e) + '</div>' +
      '<div class="row end' + hid + ' actions"><button class="danger" data-del="' + e.id + '">Delete</button></div>' +
    '</div>';
  }).join('');
}
function historyFeedback(e) {
  if (busy.has(e.id)) return '<div class="fb-msg"><span class="spinner"></span>' + escapeHtml(T.feedbackLoading) + '</div>';
  if (e.feedback && e.feedback.at) return feedbackHtml(e.feedback);
  let h = '<div class="fb-msg">' + escapeHtml(e.feedbackError ? errorText(e.feedbackError, e) : T.noFeedbackYet) + '</div>';
  if (!e.feedbackError || canRetry(e.feedbackError) || e.feedbackError === 'daily_limit') {
    h += '<div class="row end" style="margin-top:8px"><button data-fb="' + e.id + '">' + escapeHtml(T.getFeedback) + '</button></div>';
  }
  return h;
}
function onHistoryClick(ev) {
  if (ev.target.closest('[data-say]')) return; // handled by the read-aloud listener
  const fbBtn = ev.target.closest('[data-fb]');
  if (fbBtn) {
    const e = state.entries.find((x) => x.id === fbBtn.getAttribute('data-fb'));
    if (e) requestFeedback(e, e.id === currentEntryId);
    return;
  }
  const del = ev.target.closest('[data-del]');
  if (del) {
    if (!confirm(T.deleteConfirm)) return;
    const id = del.getAttribute('data-del');
    state.entries = state.entries.filter((e) => e.id !== id);
    if (currentEntryId === id) { currentEntryId = null; markUnsaved(); storeDraft(); }
    saveState();
    renderHistory();
    return;
  }
  const card = ev.target.closest('.entry');
  if (card && !ev.target.closest('.fb')) {
    card.querySelector('.text').classList.toggle('hidden');
    card.querySelector('.fb').classList.toggle('hidden');
    card.querySelector('.actions').classList.toggle('hidden');
    openCards[card.dataset.id] = !card.querySelector('.text').classList.contains('hidden');
  }
}

// ---------- Backup and restore ----------
function backup() {
  const data = { app: 'english-practice', version: APP_VERSION, exportedAt: new Date().toISOString(), data: state };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'english-practice-backup-' + todayKey() + '.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function restoreFromFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const obj = JSON.parse(reader.result);
      if (!obj || obj.app !== 'english-practice' || !obj.data || !Array.isArray(obj.data.entries)) throw new Error('bad');
      if (!confirm(T.restoreConfirm)) return;
      state = obj.data;
      saveState();
      currentEntryId = null;
      restoreDraft();
      showTopic();
      renderHistory();
      toast(T.restoreDone);
    } catch (e) {
      toast(T.restoreBad);
    }
  };
  reader.readAsText(file);
}

// ---------- Tabs ----------
function showScreen(name) {
  stopSpeaking();
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('active', b.dataset.screen === name));
  if (name === 'history') renderHistory();
  window.scrollTo(0, 0);
}

// ---------- Start ----------
function init() {
  fillText();
  showTopic();
  restoreDraft();
  renderHistory();
  renderFeedback(null);
  const saved = currentEntryId && state.entries.find((e) => e.id === currentEntryId);
  if (saved && saved.text === $('answer').value.trim()) {
    markSaved();
    feedbackFor = saved.id;
    if (saved.feedback && saved.feedback.at) renderFeedback(saved.feedback);
    else if (saved.feedbackError) renderFeedback({ error: saved.feedbackError, entry: saved });
  }
  if (!SR) showNotice(T.noSpeech);

  $('anotherBtn').onclick = anotherTopic;
  $('speakBtn').onclick = () => (listening ? stopListening() : startListening());
  $('retryBtn').onclick = startAgain;
  $('againBtn').onclick = practiseAgain;
  $('newTopicBtn').onclick = newTopicAndAgain;
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-say]');
    if (b) onSayClick(b);
  });
  if (canSpeak && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', () => {});
  $('saveBtn').onclick = saveAnswer;
  $('answer').addEventListener('input', () => { updateMeter(); markUnsaved(); storeDraft(); });
  $('historyList').addEventListener('click', onHistoryClick);
  $('backupBtn').onclick = backup;
  $('restoreBtn').onclick = () => $('restoreFile').click();
  $('restoreFile').onchange = (ev) => { if (ev.target.files[0]) restoreFromFile(ev.target.files[0]); ev.target.value = ''; };
  document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => showScreen(b.dataset.screen)));

  // A new day while the app stays open: refresh the date and topic.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && $('todayDate').textContent !== niceDate(todayKey())) location.reload();
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
init();
