'use strict';

/* ── DOM refs ── */
const area = document.getElementById('reaction-area');
const label = document.getElementById('area-label');
const reactionTime = document.getElementById('reaction-time');
const attemptCount = document.getElementById('attempt-count');
const resetBtn = document.getElementById('reset-btn');
const historyList = document.getElementById('history-list');

/* ── Game state ── */
const State = Object.freeze({
  WAITING: 'waiting',
  READY: 'ready',
  GO: 'go',
  TOO_EARLY: 'too-early'
});

let state = State.WAITING;
let attempts = 0;
let history = loadHistory();
let goTimestamp = 0;
let readyTimer = null;
let wasGoTap = false;

const MIN_DELAY = 1000;
const MAX_DELAY = 5000;

/* ── Init ── */
renderHistory();

/* ── State transitions ── */
function setState(newState) {
  state = newState;
  area.className = 'reaction-area';
  wasGoTap = false;

  switch (state) {
    case State.WAITING:
      label.textContent = 'タップしてスタート';
      area.classList.add('waiting');
      break;
    case State.READY:
      label.textContent = '赤… 緑になるまで待って！';
      area.classList.add('ready');
      break;
    case State.GO:
      label.textContent = '💥 タップ！';
      area.classList.add('go');
      goTimestamp = performance.now();
      wasGoTap = true;
      break;
    case State.TOO_EARLY:
      label.textContent = '😅 早すぎ！ もう一度タップ';
      area.classList.add('too-early');
      break;
  }
}

/* ── Start the test ── */
function startTest() {
  clearTimeout(readyTimer);
  setState(State.READY);

  const delay = MIN_DELAY + Math.random() * (MAX_DELAY - MIN_DELAY);
  readyTimer = setTimeout(() => {
    if (state === State.READY) {
      setState(State.GO);
    }
  }, delay);
}

/* ── Area interaction ── */
function handleTap(e) {
  // Prevent double-firing on touch + click
  if (e && e.type === 'click' && e.clientX === 0 && e.clientY === 0) return;
  if (e) e.preventDefault();

  switch (state) {
    case State.WAITING:
      startTest();
      break;

    case State.READY:
      clearTimeout(readyTimer);
      setState(State.TOO_EARLY);
      break;

    case State.GO:
      if (wasGoTap) {
        wasGoTap = false;
        const elapsed = performance.now() - goTimestamp;
        recordAttempt(elapsed);
        setTimeout(() => startTest(), 600);
      }
      break;

    case State.TOO_EARLY:
      startTest();
      break;
  }
}

/* ── Record attempt ── */
function recordAttempt(ms) {
  attempts++;
  attemptCount.textContent = attempts;
  reactionTime.textContent = Math.round(ms);

  history.unshift(Math.round(ms));
  if (history.length > 5) history.pop();
  saveHistory(history);
  renderHistory();
}

/* ── Reset ── */
function resetGame() {
  clearTimeout(readyTimer);
  attempts = 0;
  history = [];
  attemptCount.textContent = '0';
  reactionTime.textContent = '—';
  saveHistory(history);
  renderHistory();
  setState(State.WAITING);
}

/* ── History localStorage ── */
function loadHistory() {
  try { return JSON.parse(localStorage.getItem('reflex-history') || '[]'); }
  catch { return []; }
}

function saveHistory(arr) {
  try { localStorage.setItem('reflex-history', JSON.stringify(arr)); }
  catch { /* storage full */ }
}

function renderHistory() {
  historyList.innerHTML = '';
  if (history.length === 0) {
    const li = document.createElement('li');
    li.className = 'history-empty';
    li.textContent = 'まだデータがありません';
    historyList.appendChild(li);
    return;
  }

  history.slice(0, 5).forEach((ms, i) => {
    const li = document.createElement('li');
    const rankSpan = document.createElement('span');
    rankSpan.textContent = `#${i + 1}`;
    const msSpan = document.createElement('span');
    msSpan.textContent = `${ms} ms`;

    if (ms < 200) li.className = 'history-good';
    else if (ms < 350) li.className = 'history-average';
    else li.className = 'history-bad';

    li.appendChild(rankSpan);
    li.appendChild(msSpan);
    historyList.appendChild(li);
  });
}

/* ── Events ── */
area.addEventListener('mousedown', handleTap);
area.addEventListener('touchstart', handleTap, { passive: false });
resetBtn.addEventListener('click', resetGame);

/* ── Keyboard shortcut ── */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    handleTap(e);
  }
});

/* ── Auto-update copyright year ── */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ── Register service worker ── */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  });
}