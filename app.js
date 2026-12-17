// =============================================================
//  English Practice - app logic
//  Data and text are in library.js. Saved data is in the
//  browser's localStorage (key in EP_SETTINGS.storageKey).
// =============================================================

const APP_VERSION = 'ep-1';           // keep in step with CACHE in sw.js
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
  entry.savedAt = new Date().toISOString();
  entry.topic = topic;
  entry.text = text;
  entry.words = countWords(text);
  entry.seconds = Math.round(seconds);
  storeDraft();
  markSaved();
  toast(T.saved);
  renderHistory();

  // ---------- STEP 3 GOES HERE ----------
  // After saving, send the answer for feedback and show it:
  //   getFeedback(entry).then((fb) => { entry.feedback = fb; saveState(); renderFeedback(fb); });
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

// ---------- STEP 3: feedback (placeholder, not built yet) ----------
// getFeedback(entry) will send entry.topic and entry.text to the small
// Cloudflare Worker (step 2), which asks the AI and returns:
//   { mistakes: [{ wrong, right, why }], betterVersion: '...', newWords: [{ word, meaning, example }] }
// renderFeedback(fb) will show it, with buttons to read it aloud using
// the phone's built-in voice (speechSynthesis).
async function getFeedback(entry) {
  return null; // not built yet
}
function renderFeedback(fb) {
  if (!fb) {
    $('feedbackBody').textContent = T.feedbackSoon;
    return;
  }
  // Step 3 will draw the mistakes, better version and new words here.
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
  list.innerHTML = sorted.map((e) =>
    '<div class="card entry" data-id="' + e.id + '">' +
      '<h3>' + escapeHtml(e.topic) + '</h3>' +
      '<div class="meta">' + escapeHtml(niceDate(e.date)) + ' · ' + e.words + ' ' + T.words + ' · ' + fmtTime(e.seconds || 0) + '</div>' +
      '<div class="text hidden">' + escapeHtml(e.text) + '</div>' +
      '<div class="row end hidden actions"><button class="danger" data-del="' + e.id + '">Delete</button></div>' +
    '</div>'
  ).join('');
}
function onHistoryClick(ev) {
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
  if (card) {
    card.querySelector('.text').classList.toggle('hidden');
    card.querySelector('.actions').classList.toggle('hidden');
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
  if (saved && saved.text === $('answer').value.trim()) markSaved();
  if (!SR) showNotice(T.noSpeech);

  $('anotherBtn').onclick = anotherTopic;
  $('speakBtn').onclick = () => (listening ? stopListening() : startListening());
  $('retryBtn').onclick = startAgain;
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
