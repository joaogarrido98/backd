const TRIES = 5, $ = id => document.getElementById(id);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
let data, names, puzzle, st, dayNo, idx, practice = false, view = 0, sel = -1;

init();

async function init() {
  try {
    data = await (await fetch('data/puzzles.json')).json();
  }
  catch { $('sub').textContent = "Couldn't load data/puzzles.json. Run a local server (python -m http.server) or use GitHub Pages."; return; }
  names = [...new Set([...(data.names || []), ...data.puzzles.map(p => p.answer)])].sort();
  const t = new Date(), [y, m, d] = data.startDate.split('-').map(Number);
  dayNo = Math.floor((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.UTC(y, m - 1, d)) / 864e5);
  const n = data.puzzles.length;
  idx = ((dayNo % n) + n) % n;
  bind();
  start(idx, false);
}

function start(i, pr) {
  practice = pr; puzzle = data.puzzles[i];
  st = pr ? { guesses: [], done: false } : get('backd:' + dayNo, { guesses: [], done: false });
  $('sub').textContent = pr ? 'Practice round' : 'Daily puzzle #' + Math.max(dayNo + 1, 1);
  view = unlocked() - 1;
  render();
}

const wrongs = () => st.guesses.filter(g => !g.ok).length;
const unlocked = () => st.done ? puzzle.images.length : Math.min(wrongs() + 1, puzzle.images.length);
const won = () => st.guesses.some(g => g.ok);

function render() {
  const n = unlocked(); view = Math.min(view, n - 1);
  $('guessError').hidden = true;
  const img = $('photo'), ph = $('ph'), src = puzzle.images[view];
  ph.hidden = true; img.hidden = false;
  img.onerror = () => { img.hidden = true; ph.hidden = false; ph.innerHTML = '<span>Add image: ' + esc(src) + '</span>'; };
  img.src = src;
  $('dots').innerHTML = puzzle.images.map((_, i) => `<button type="button" data-i="${i}" aria-label="Photo ${i + 1}" class="${i === view ? 'on' : ''}" ${i >= n ? 'disabled' : ''}>${i + 1}</button>`).join('');
  $('hint').textContent = (wrongs() >= 2 || st.done) && puzzle.hint ? 'Hint: ' + puzzle.hint : '';
  $('guesses').innerHTML = Array.from({ length: TRIES }, (_, i) => {
    const g = st.guesses[i];
    return g ? `<div class="row ${g.ok ? 'ok' : 'bad'}">${g.ok ? '✓' : '✕'} ${esc(g.t)}</div>` : '<div class="row"></div>';
  }).join('');
  $('form').hidden = st.done; $('end').hidden = !st.done;
  if (st.done) {
    $('result').textContent = won() ? `You got it in ${st.guesses.length} of ${TRIES}!` : 'Out of guesses. It was';
    $('answer').textContent = puzzle.answer;
    $('next').textContent = practice ? '' : 'A new puzzle arrives at midnight.';
  }
}

function guess(text, skip) {
  if (st.done) return;
  text = text.trim();
  if (!skip && !text) return;
  if (!skip && st.guesses.some(g => g.t !== 'Skipped' && norm(g.t) === norm(text))) {
    $('guessError').textContent = 'You already tried that guess.';
    $('guessError').hidden = false;
    return;
  }
  $('guessError').hidden = true;
  const ok = !skip && [puzzle.answer, ...(puzzle.aliases || [])].some(a => norm(a) === norm(text));
  st.guesses.push({ t: skip ? 'Skipped' : text, ok });
  if (ok || st.guesses.length >= TRIES) { st.done = true; if (!practice) record(ok); }
  if (!practice) put('backd:' + dayNo, st);
  view = unlocked() - 1;
  $('guess').value = ''; $('list').hidden = true;
  render();
}

function record(ok) {
  const s = get('backd:stats', { played: 0, wins: 0, streak: 0, best: 0, last: null });
  s.played++;
  if (ok) { s.wins++; s.streak = s.last === dayNo - 1 ? s.streak + 1 : 1; s.best = Math.max(s.best, s.streak); s.last = dayNo; }
  else s.streak = 0;
  put('backd:stats', s);
}

function suggest() {
  const q = norm($('guess').value), ul = $('list'); sel = -1;
  const hits = q ? names.filter(n => norm(n).includes(q)).slice(0, 6) : [];
  ul.innerHTML = hits.map(n => `<li>${esc(n)}</li>`).join('');
  ul.hidden = !hits.length;
}

function bind() {
  const input = $('guess'), ul = $('list');
  $('form').addEventListener('submit', e => { e.preventDefault(); guess(input.value, false); });
  $('skip').onclick = () => guess('', true);
  input.addEventListener('input', () => { $('guessError').hidden = true; suggest(); });
  input.addEventListener('blur', () => setTimeout(() => ul.hidden = true, 120));
  input.addEventListener('keydown', e => {
    const items = [...ul.children];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!items.length) return;
      e.preventDefault();
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((li, i) => li.classList.toggle('sel', i === sel));
    } else if (e.key === 'Enter' && sel >= 0 && !ul.hidden) {
      e.preventDefault(); input.value = items[sel].textContent; ul.hidden = true; sel = -1;
    } else if (e.key === 'Escape') ul.hidden = true;
  });
  ul.addEventListener('mousedown', e => {
    if (e.target.tagName === 'LI') { e.preventDefault(); input.value = e.target.textContent; ul.hidden = true; input.focus(); }
  });
  $('dots').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b && !b.disabled) { view = +b.dataset.i; render(); }
  });
  $('more').onclick = () => {
    const n = data.puzzles.length;
    let i = Math.floor(Math.random() * n);
    if (n > 1 && data.puzzles[i] === puzzle) i = (i + 1) % n;
    start(i, true);
  };
  $('share').onclick = async () => {
    const grid = st.guesses.map(g => g.ok ? '🟩' : '🟥').join('') + '⬜'.repeat(TRIES - st.guesses.length);
    const text = `backd #${Math.max(dayNo + 1, 1)} ${won() ? st.guesses.length : 'X'}/${TRIES}\n${grid}\n${location.href.split('#')[0]}`;
    try { await navigator.clipboard.writeText(text); $('share').textContent = 'Copied!'; }
    catch { prompt('Copy your result:', text); }
    setTimeout(() => $('share').textContent = 'Copy result', 1800);
  };
  $('statsBtn').onclick = () => {
    const s = get('backd:stats', { played: 0, wins: 0, streak: 0, best: 0 });
    const cell = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
    $('statsBody').innerHTML = cell(s.played, 'Played') + cell(s.played ? Math.round(100 * s.wins / s.played) + '%' : '–', 'Won') + cell(s.streak, 'Streak') + cell(s.best, 'Best');
    $('stats').showModal();
  };
}
