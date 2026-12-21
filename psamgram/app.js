const editor = document.querySelector('textarea');
const mirror = document.querySelector('.editor p');
const slider = document.querySelector('#percent');
const initialTitle = document.querySelector('h1').textContent;

// Rank short passages once per edit. Moving the slider extends the same selection.
let words = [];
function rankPassages(text) {
  words = Array.from(text.matchAll(/\S+/gu), match => ({
    start: match.index, end: match.index + match[0].length
  }));
  const passages = [];
  for (let i = 0; i < words.length;) {
    const size = 3 + (passages.length * 17 + 4) % 7;
    passages.push(words.slice(i, i + size));
    i += size;
  }
  // A fixed seed keeps the order reproducible when returning to an earlier score.
  let seed = 173;
  for (let i = passages.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = Math.floor(seed / 2147483647 * (i + 1));
    [passages[i], passages[j]] = [passages[j], passages[i]];
  }
  let rank = 0;
  for (const passage of passages) {
    for (const word of passage) word.rank = rank++;
  }
}

function paintHighlights() {
  const text = editor.value;
  const limit = Math.round(words.length * slider.valueAsNumber / 100);
  const fragment = document.createDocumentFragment();
  let cursor = 0;
  for (let i = 0; i < words.length; i++) {
    if (words[i].rank >= limit) continue;
    const start = words[i].start;
    while (words[i + 1]?.rank < limit) i++;
    fragment.append(text.slice(cursor, start));
    const mark = document.createElement('mark');
    cursor = words[i].end;
    mark.textContent = text.slice(start, cursor);
    fragment.append(mark);
  }
  fragment.append(text.slice(cursor));
  mirror.replaceChildren(fragment);
}

function updateText() {
  const text = editor.value;
  // The mirror sizes the editor and paints the pink background behind each line.
  rankPassages(text);
  paintHighlights();
  const title = text === editor.defaultValue ? initialTitle :
    Array.from(words.slice(0, 6).map(w => text.slice(w.start, w.end)).join(' ')).slice(0, 48).join('') || 'Untitled';
  for (const heading of document.querySelectorAll('h1, .compact strong')) {
    heading.textContent = title;
  }
  for (const count of document.querySelectorAll('.count')) {
    count.textContent = words.length + (words.length === 1 ? ' word' : ' words');
  }
}

// Let native paste replace the example, preserving normal selection and undo afterward.
editor.addEventListener('paste', () => {
  if (editor.value === editor.defaultValue) editor.select();
});
editor.addEventListener('input', updateText);

function updateScore() {
  paintHighlights();
  const value = slider.valueAsNumber;
  document.querySelector('output').value = value;
  slider.setAttribute('aria-valuetext', value + '% AI Written');
  slider.style.setProperty('--amount', value + '%');
  const progress = document.querySelector('.progress');
  progress.style.strokeDasharray = value + ' 100';
  progress.style.visibility = value ? 'visible' : 'hidden';
  document.querySelector('.belief').textContent = value === 100
    ? 'We believe that this entire text is AI Written.'
    : 'We believe that ' + value + '% of this text is AI Written.';
}

slider.addEventListener('input', updateScore);
updateText();
updateScore();

const timestamp = document.querySelector('#timestamp');
let clockTimer;
function updateClock() {
  clearTimeout(clockTimer);
  const now = new Date();
  const date = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  timestamp.dateTime = now.toISOString();
  timestamp.textContent = date + ' ' + time;
  clockTimer = setTimeout(updateClock, 60000 - now.getTime() % 60000);
}

document.addEventListener('visibilitychange', updateClock);
window.addEventListener('pageshow', updateClock);
updateClock();
