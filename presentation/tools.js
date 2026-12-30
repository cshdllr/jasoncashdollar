const strip = byId('filmstrip');
const toggle = byId('toggle-slides');
const options = byId('options');
const editPoints = byId('edit-points');
const tools = byId('tools');
const controls = byId('controls');
const thumbnails = byId('thumbnails');
const drawer = matchMedia('(max-width: 800px)');
const blackout = byId('blackout');
const shortcuts = byId('shortcuts');
let presenter;
let noticeTimer;
let resumeVideo = false;

// Stable project IDs keep bookmarks and personal notes aligned when other
// projects are reordered. Only serializable display data goes to the popup.
const frames = slides.map((slide, index) => {
  const {id, project, label, layout, item} = slide;
  if (id === 'cover') return {key: id, title: 'Jason Cashdollar', layout: id, season: byId(id).querySelector('p').textContent};
  if (id === 'timeline') return {
    key: id, title: 'Work history', layout: id,
    jobs: builds.map(({name, year}) => [name, year])
  };
  if (id === 'divider') return {key: label, title: label, layout: id};
  // Keep the original divider's key for saved speaker notes.
  if (id === 'side-projects') return {key: 'Personal projects', title: label, layout: id, tiles: slide.tiles};

  const position = slide.position ?? index - slides.findIndex(s => s.project === project);
  const {title, caption} = projectCaption(slide);
  if (customLayouts[layout]) return {key: slide.key ?? project.slug, position, title, label, layout};
  const images = layout === 'shelf' ? project.items.map(book => book.src) : [asset(item.thumbnail)];
  return {key: project.slug, position, title, label, caption, images, layout};
});

function frameName(frame) {
  return frame.label ? frame.title + ' · ' + frame.label : frame.title;
}

function bookmark(frame) {
  if (frame.layout === 'side-projects') return frame.layout;
  return encodeURIComponent(frame.key) + (frame.position == null ? '' : '/' + (frame.position + 1));
}

function fromLink() {
  const hash = location.hash === '#iphone/home' ? 'instagram-story/1'
    : location.hash === '#iphone' ? 'cover' : location.hash.slice(1);
  const index = hash === 'Personal%20projects' ? sideGridIndex : frames.findIndex(frame => bookmark(frame) === hash);
  show(index < 0 ? 0 : index);
}

function notice(message) {
  const box = byId('notice');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { box.hidden = true; }, 3600);
}

function buildStrip() {
  byId('total').textContent = frames.length;
  frames.forEach((frame, i) => {
    const button = document.createElement('button');
    button.title = frameName(frame);
    button.setAttribute('aria-label', 'Slide ' + (i + 1) + ', ' + button.title);
    button.append(String(i + 1), slidePreview(frame));
    button.onclick = event => {
      if (i !== current) show(i);
      if (drawer.matches) setStrip(false);
      // After a pointer selection Space should advance the presentation.
      else if (event.detail) main.focus({preventScroll: true});
    };
    thumbnails.append(button);
  });
}

function markCurrent() {
  if (strip.hidden) return;
  const button = thumbnails.children[current];
  // A preview can have its own current item, like the iPhone's page indicator.
  const previous = thumbnails.querySelector(':scope > button[aria-current]');
  if (previous !== button) {
    previous?.removeAttribute('aria-current');
    button.setAttribute('aria-current', 'true');
  }
  if (thumbnails.contains(document.activeElement)) button.focus({preventScroll: true});
  // Ease the next row into view, but catch up immediately on long jumps or held keys.
  const row = button.getBoundingClientRect();
  const view = thumbnails.getBoundingClientRect();
  const nearby = row.bottom >= view.top && row.top <= view.bottom;
  button.scrollIntoView({
    block: 'nearest',
    behavior: nearby && !portfolioMotion.reducedMotion.matches ? 'smooth' : 'instant'
  });
}

function syncDrawer() {
  const overlay = drawer.matches && !strip.hidden;
  byId('scrim').hidden = !overlay;
  strip.inert = strip.hidden || !blackout.hidden;
  for (const element of [main, options, tools, controls, deckMotion.panel]) element.inert = overlay || !blackout.hidden;
}

function setOptions(open) {
  if (!open) deckMotion.setOpen(false);
  const wasFocused = [options, tools, controls].some(element => element.contains(document.activeElement));
  tools.hidden = controls.hidden = !open;
  options.setAttribute('aria-expanded', open);
  options.title = open ? 'Hide view options (.)' : 'View options (.)';
  // Return Space to slide navigation when dismissing a focused control.
  if (!open && wasFocused) main.focus({preventScroll: true});
}

function toggleOptions() {
  if (!blackout.hidden || document.querySelector('dialog[open]')) return;
  const inDrawer = drawer.matches && !strip.hidden;
  if (inDrawer) setStrip(false);
  setOptions(inDrawer || tools.hidden);
}
options.onclick = toggleOptions;
editPoints.onclick = () => {
  const enabled = editPoints.getAttribute('aria-pressed') !== 'true';
  editPoints.setAttribute('aria-pressed', enabled);
  editPoints.querySelector('span').textContent = enabled ? 'Done editing' : 'Edit text';
  editPoints.title = enabled ? 'Finish editing talking points' : 'Edit talking points';
  storyPoints.edit(stage.firstElementChild, enabled);
  setOptions(false);
  if (enabled && !stage.querySelector('.story-context.open')) notice('Open Instagram to edit the talking points.');
};

function setStrip(open) {
  if (open && drawer.matches) deckMotion.setOpen(false);
  if (open && !thumbnails.children.length) buildStrip();
  strip.hidden = !open;
  toggle.setAttribute('aria-expanded', open);
  syncDrawer();
  markCurrent();
  if (open) thumbnails.children[current].focus({preventScroll: true});
  else main.focus({preventScroll: true});
}

function clearView() {
  if (!strip.hidden) setStrip(false);
  setOptions(false);
}
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) clearView();
});
drawer.addEventListener('change', syncDrawer);
toggle.onclick = () => setStrip(strip.hidden);
byId('hide-slides').onclick = byId('scrim').onclick = () => setStrip(false);
byId('help').onclick = byId('show-shortcuts').onclick = () => shortcuts.showModal();
byId('copy-link').onclick = async () => {
  const link = new URL(location.href);
  link.hash = phoneView() ? 'iphone/home' : phoneRoute() && !current ? 'iphone' : bookmark(frames[current]);
  try {
    await navigator.clipboard.writeText(link.href);
    notice('Slide link copied');
  } catch {
    window.prompt('Copy this slide link', link.href);
  }
};

function blankScreen(blank) {
  const video = stage.querySelector('video');
  blackout.hidden = !blank;
  syncDrawer();
  if (blank) {
    document.querySelector('dialog[open]')?.close();
    resumeVideo = video && !video.paused;
    video?.pause();
    blackout.focus();
  } else {
    if (resumeVideo) video?.play();
    resumeVideo = false;
  }
  sendState();
}
blackout.onclick = () => blankScreen(false);

const targetOrigin = location.protocol === 'file:' ? '*' : location.origin;
function sendState() {
  if (!presenter || presenter.closed) return;
  const slide = slides[current];
  const timeline = slide.id === 'timeline';
  const cues = timeline ? builds.map(build => build.cue) : slide.cues;
  const cue = cues?.[revealed];
  // Project slides show their initial composition before the first click.
  const base = timeline ? 0 : 1;
  const next = frames[cue ? current : adjacentSlide(1)];
  presenter.postMessage({
    type: 'slide', current, count: frames.length, frame: frames[current],
    next: {...next, revealed: cue ? revealed + 1 : 0},
    build: cues?.length ? (revealed + base) + ' / ' + (cues.length + base) : '',
    cue,
    blank: !blackout.hidden, theme: document.documentElement.dataset.theme
  }, targetOrigin);
}

function openPresenter() {
  if (presenter && !presenter.closed) {
    presenter.focus();
  } else {
    presenter = window.open('presenter.html?v=5', '_blank', 'popup,width=466,height=600,resizable=yes,scrollbars=yes');
  }
  if (presenter) clearView();
  else notice('Allow pop-ups for this site and press P again.');
}
byId('present').onclick = openPresenter;
window.addEventListener('message', event => {
  if (!presenter || event.source !== presenter || event.origin !== location.origin) return;
  const {type, index} = event.data || {};
  if (type === 'ready') {
    presenter.postMessage({type: 'list', names: frames.map(frameName)}, targetOrigin);
    sendState();
    return;
  }
  if (type === 'toggle-options') {
    toggleOptions();
    return;
  }
  setOptions(false);
  if (type === 'hide-options') return;
  if (type === 'blank') {
    blankScreen(blackout.hidden);
    return;
  }
  if (!blackout.hidden) return;
  if (type === 'jump' && Number.isInteger(index) && frames[index]) show(index);
  if (type === 'next') step(1);
  if (type === 'prev') step(-1);
  if (type === 'project-next') jumpProject(1);
  if (type === 'project-prev') jumpProject(-1);
});
window.addEventListener('slidechange', () => {
  editPoints.hidden = slides[current].id !== 'cover' && slides[current] !== phoneSlide;
  markCurrent();
  sendState();
});
window.addEventListener('hashchange', fromLink);

// Capture presenter shortcuts before the deck's normal slide shortcuts.
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || editingSlide(event)) return;
  const key = event.key.toLowerCase();
  if (!blackout.hidden) {
    if (['b', 'escape', ' ', 'enter'].includes(key) && !event.repeat) blankScreen(false);
  } else if (document.querySelector('dialog[open]')) {
    if (key === '?' && shortcuts.open) shortcuts.close();
    else return;
  } else if (key === 'escape' && !deckMotion.panel.hidden) {
    if (!event.repeat) deckMotion.setOpen(false);
  } else if (key === '.') {
    if (!event.repeat) toggleOptions();
  } else if (key === 'm') {
    if (!event.repeat) {
      if (drawer.matches && !strip.hidden) setStrip(false);
      setOptions(true);
      deckMotion.setOpen(deckMotion.panel.hidden);
    }
  } else if (event.target.closest('#motion-panel input, #motion-panel select')) {
    return;
  } else if (key === '/') {
    if (!event.repeat) setStrip(strip.hidden);
  } else if (key === 'escape') {
    if (!event.repeat) {
      if (!strip.hidden) setStrip(false);
      else if (!tools.hidden) setOptions(false);
      else return;
    }
  } else if (key === 'p') openPresenter();
  else if (key === 'b') blankScreen(true);
  else if (key === '?') shortcuts.showModal();
  else if (!strip.hidden && event.target !== seek && (key === 'arrowup' || key === 'arrowdown')) {
    // Follow thumbnail order, including slides with reveals and optional side trips.
    const index = current + (key === 'arrowup' ? -1 : 1);
    if (frames[index]) show(index);
    else markCurrent();
  } else return;
  event.preventDefault();
}, true);

fromLink();
