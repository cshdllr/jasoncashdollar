const get = id => document.getElementById(id);
const editor = get('script');
const clock = document.querySelector('time');
let noteKey, draft, elapsed = 0, started = null, blank = false;
const origin = location.protocol === 'file:' ? '*' : location.origin;

function send(type, index) {
  if (window.opener && !window.opener.closed) {
    window.opener.postMessage({type, index}, origin);
  }
}

function tick() {
  const seconds = Math.floor((elapsed + (started === null ? 0 : performance.now() - started)) / 1000);
  clock.textContent = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
  if (!window.opener || window.opener.closed) get('disconnected').hidden = false;
}
setInterval(tick, 500);
get('timer').onclick = () => {
  if (started === null) started = performance.now();
  else {
    elapsed += performance.now() - started;
    started = null;
  }
  get('timer').textContent = started === null ? 'Start' : 'Pause';
  tick();
};
get('reset').onclick = () => {
  started = null;
  elapsed = 0;
  get('timer').textContent = 'Start';
  tick();
};

// Only this window reads or writes edits. Never send note text to the deck.
const sessionEdits = new Map();
// Keep the six original Instagram note keys attached to their new locations.
// The added slides get fresh keys without moving or overwriting saved drafts.
const instagramNoteKeys = [
  0, 'comparison', 'exploration-1', 'exploration-2', 'exploration-3',
  'variants', 'anatomy', 1, 2, 4, 5, 3, 'takeaways'
];
function loadNote(frame) {
  const position = frame.layout === 'instagram' ? instagramNoteKeys[frame.position] : frame.position;
  const key = 'speaker-note:' + frame.key + '/' + (position ?? 0);
  if (key === noteKey) return;
  noteKey = key;
  const notes = window.PRESENTER_NOTES[frame.key];
  draft = Array.isArray(notes) ? notes[frame.position] : notes;
  let value = sessionEdits.get(key);
  let status = 'Edits stay in this browser';
  try {
    value ??= localStorage.getItem(key);
  } catch {
    status = 'Edits last until this window closes';
  }
  editor.value = value ?? draft;
  get('restore').hidden = editor.value === draft;
  get('saved').textContent = status;
  editor.scrollTop = 0;
}
editor.oninput = () => {
  sessionEdits.set(noteKey, editor.value);
  get('restore').hidden = editor.value === draft;
  try {
    if (editor.value === draft) localStorage.removeItem(noteKey);
    else localStorage.setItem(noteKey, editor.value);
    get('saved').textContent = 'Saved in this browser';
  } catch {
    get('saved').textContent = 'Edits last until this window closes';
  }
};
get('restore').onclick = () => {
  if (!confirm('Replace your edits with the original speaker note for this slide?')) return;
  editor.value = draft;
  editor.oninput();
};

function update({frame, current, count, theme, next, build, cue, blank: isBlank}) {
  get('console').hidden = false;
  get('disconnected').hidden = true;
  document.documentElement.dataset.theme = theme;
  get('counter').textContent = 'Slide ' + (current + 1) + ' of ' + count + (build ? ' · Step ' + build : '');
  get('jump').selectedIndex = current;
  document.querySelector('h1').textContent = frame.title;
  get('caption-text').textContent = frame.label || frame.season || '';
  loadNote(frame);
  get('up-next').textContent = cue ? 'Next reveal' : current === count - 1 ? 'Back to cover' : 'Up next';
  get('next-title').textContent = cue || [next.title, next.label].filter(Boolean).join(' · ');
  get('miniature').replaceChildren(slidePreview(next));
  blank = isBlank;
  for (const id of ['jump', 'upcoming', 'forward', 'back']) get(id).disabled = blank;
  get('blank').textContent = blank ? 'Restore screen' : 'Blank screen';
}

window.addEventListener('message', event => {
  if (event.source !== window.opener || event.origin !== location.origin) return;
  if (event.data.type === 'list') {
    get('jump').replaceChildren(...event.data.names.map((name, i) => new Option((i + 1) + '. ' + name, i)));
  }
  if (event.data.type === 'slide') update(event.data);
});
get('jump').onchange = event => {
  send('jump', event.target.selectedIndex);
  event.target.blur();
};
get('blank').onclick = () => send('blank');
get('back').onclick = () => send('prev');
get('upcoming').onclick = get('forward').onclick = () => send('next');
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target === editor || event.target === get('jump')) {
    if (event.key === 'Escape') event.target.blur();
    return;
  }
  const action = {
    ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'project-prev', ArrowDown: 'project-next',
    b: 'blank', B: 'blank', '.': 'toggle-options', Escape: 'hide-options'
  }[event.key];
  if (!action || (event.repeat && !event.key.startsWith('Arrow'))) return;
  event.preventDefault();
  send(action);
});
send('ready');
