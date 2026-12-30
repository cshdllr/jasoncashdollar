const stories = {
  'instagram-fundraisers': 'People were already sharing causes they cared about in Stories. We added a donation sticker so friends could give right there, while the story was still on screen.',
  'facebook-fundraisers': 'On Facebook’s social good team, I worked on how people find a cause, start a fundraiser, and rally friends around it. People raised over $2 billion with these tools.',
  'ameelio-mail': 'I redesigned Ameelio Mail so sending a printed photo to a loved one in prison would feel as familiar as sharing a photo from your phone. With Connect, families could schedule calls or send a message without waiting for a time slot.',
  pixelmon: 'I spent a month building a tiny village around a familiar design challenge. To get a project moving, you need to win over designers, engineers, and product managers.',
  slimeballbench: 'I wanted to watch AI models compete. In SlimeBallBench, each model controls a soccer player and reacts to the ball and its opponent in real time.',
  days: 'What if you celebrated your thousandth day with your dog? I built DAYS to find unexpected milestones in the dates you already care about.',
  glance: 'I built a browser extension for the questions I ask when I see a beautiful page. What’s that typeface? How much space is between those two elements?',
  numbercrunch: 'I wanted a daily puzzle with room for different strategies. The same set of numbers can lead two players down very different paths.',
  onemillionrockpaperscissors: 'I used a game everyone knows to explore real-time multiplayer design. What happens when you scale rock, paper, scissors up to a million?',
  'color-research': 'Can we discover all 16,777,216 hex colors together? Mix two swatches, name the shade you find, and add it to a shared collection.',
  chrono: 'A friend and I made a daily history game to give people something to talk about each morning. We eventually sold Chrono to an indie developer.',
  bookshelf: 'My reading log syncs with Goodreads. I built four ways to browse it, from a simple list to Cover Flow.',
  running: 'I started running in 2014. Napa Valley was my first ultra, and the California International Marathon was where I finally broke three hours.'
};

const captions = {
  pixelmon: 'A workplace adventure game',
  slimeballbench: 'AI benchmark tool',
  days: 'iOS app for hidden milestones',
  glance: 'Inspector extension',
  onemillionrockpaperscissors: 'Rock, paper, scissors',
  'color-research': 'Experimental art project to discover all the hex colors'
};
const projects = window.PORTFOLIO_PREVIEWS.filter(p => p.items.length && Object.hasOwn(stories, p.slug));
// The two Propel chapters belong to the presentation only. Keep the side
// projects together so the overview advances directly to Shepherd.
const [wallet, shepherd] = propel.projects;
const readingStart = projects.findIndex(p => p.slug === 'bookshelf' || p.slug === 'running');
projects.splice(readingStart < 0 ? projects.length : readingStart, 0, shepherd);
projects.unshift(wallet);
const customLayouts = {instagram, story, propel};
const byId = id => document.getElementById(id);
const asset = path => '../' + path;
// The prototype has its own bookmark and notes, independent of the case study.
const phoneSlide = {
  id: 'project', project: projects.find(p => p.slug === 'instagram-fundraisers'),
  layout: 'story', key: 'instagram-story', position: 0, label: 'iPhone · Open Instagram'
};
const slides = [{id: 'cover'}, phoneSlide, {id: 'timeline'}];
const contents = byId('contents');
const notes = byId('notes');
const stage = byId('stage');
const main = document.querySelector('main');
const seek = byId('seek');
const play = byId('play');
const theme = byId('theme');
let current = 0;

function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', dark);
  theme.title = dark ? 'Switch to light mode (T)' : 'Switch to dark mode (T)';
}
applyTheme(document.documentElement.dataset.theme === 'dark');
theme.onclick = () => {
  applyTheme(document.documentElement.dataset.theme !== 'dark');
  try {
    localStorage.setItem('presentation-theme', document.documentElement.dataset.theme);
  } catch { /* Still allow switching themes without storage. */ }
  window.dispatchEvent(new Event('slidechange'));
};

function layoutFor(project, item) {
  if (item.type === 'image' && ['facebook-fundraisers', 'ameelio-mail'].includes(project.slug)) {
    return 'devices';
  }
  if (project.slug === 'chrono') return 'phone';
  if (project.slug === 'days') return 'days';
  if (['glance', 'onemillionrockpaperscissors', 'running'].includes(project.slug)) return 'wide';
  return 'demo';
}

function jumpButton(text, index) {
  const button = document.createElement('button');
  button.textContent = text;
  button.onclick = () => {
    button.closest('dialog').close();
    show(index);
  };
  return button;
}

// Use the same six recent books as the site. Keep a typeset cover in place
// until the remote artwork arrives, including during offline presentations.
function bookCover(book) {
  const cover = document.createElement('span');
  cover.className = 'book';
  cover.textContent = book.title;
  if (book.src) {
    const image = new Image();
    image.alt = '';
    image.referrerPolicy = 'no-referrer';
    image.onload = () => cover.replaceChildren(image);
    image.src = book.src;
  }
  return cover;
}

let sideGridIndex;
for (const project of projects) {
  const side = sideSelections.some(({slug}) => project.slug === slug);
  if (side && sideGridIndex == null) {
    sideGridIndex = slides.length;
    slides.push({id: 'side-projects', label: 'Side projects', tiles: []});
  }
  if (project.slug === 'bookshelf') slides.push({id: 'divider', label: 'Reading & running'});
  const first = slides.length;
  if (project.frames) {
    project.frames.forEach((frame, position) => {
      slides.push({id: 'project', project, layout: 'propel', position, ...frame});
    });
  } else if (project.slug === 'instagram-fundraisers') {
    for (const frame of instagram.slides(project)) {
      slides.push({id: 'project', project, layout: 'instagram', ...frame});
    }
  } else if (project.slug === 'bookshelf') {
    slides.push({id: 'project', project, layout: 'shelf', label: 'Recent reads'});
  } else {
    for (const item of project.items) {
      slides.push({id: 'project', project, item, side, layout: layoutFor(project, item), label: item.description.join(' ')});
    }
  }
  const button = jumpButton(project.frames ? project.description : project.title, first);
  if (project.slug === 'bookshelf') {
    const row = document.createElement('span');
    row.className = 'mini-shelf';
    row.setAttribute('aria-hidden', 'true');
    row.append(...project.items.slice(0, 3).map(bookCover));
    button.prepend(row);
  } else if (project.frames && !project.cover) {
    button.prepend(slidePreview({layout: 'propel', key: project.slug, position: 0}));
  } else {
    const image = new Image();
    image.alt = '';
    image.src = asset(project.cover || project.items[0].thumbnail);
    button.prepend(image);
  }
  byId('grid').append(button);
}

if (sideGridIndex != null) setupSideProjects();
else byId('side-index').hidden = true;

// Keep video controls in the navigation margin so they never cover a demo.
function renderVideo(item, label) {
  const video = document.createElement('video');
  video.muted = video.loop = video.playsInline = true;
  video.autoplay = !portfolioMotion.reducedMotion.matches;
  video.poster = asset(item.poster);
  video.setAttribute('aria-label', label);
  play.textContent = 'Play';
  seek.value = 0;
  seek.disabled = true;
  video.onloadedmetadata = () => {
    seek.max = video.duration;
    seek.disabled = false;
  };
  video.ontimeupdate = () => { seek.value = video.currentTime; };
  video.onplay = () => { play.textContent = 'Pause'; };
  video.onpause = () => { play.textContent = 'Play'; };
  seek.oninput = () => { video.currentTime = Number(seek.value); };
  play.onclick = video.onclick = () => {
    if (video.paused) video.play();
    else video.pause();
  };
  video.src = asset(item.src);
  return video;
}

function renderShelf(project) {
  const selection = byId('selection');
  for (const book of project.items) {
    const button = document.createElement('button');
    button.setAttribute('aria-label', book.alt);
    button.setAttribute('aria-pressed', 'false');
    button.append(bookCover(book));
    button.onclick = () => {
      const selected = button.getAttribute('aria-pressed') === 'true';
      for (const other of stage.children) other.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', !selected);
      selection.hidden = selected;
      const caption = document.createElement('span');
      caption.className = 'enter';
      caption.append(book.title, document.createElement('br'), book.description.join(' '));
      selection.replaceChildren(caption);
    };
    stage.append(button);
  }
}

function projectCaption({project, layout, label, detail}) {
  const title = project.slug === 'onemillionrockpaperscissors' ? 'One Million RPS' : project.title;
  let caption = detail || captions[project.slug] || project.description;
  if (project.slug === 'running') caption = label;
  if (layout === 'devices' || customLayouts[layout]) caption = '';
  if (layout === 'shelf') caption = project.totalBooks + ' books read';
  return {title, caption};
}

// Some slides are a single transparent export. Split only in the gutters
// between phones so they can enter independently using the same image.
const phoneCounts = {
  'fb-fundraiser-center.webp': 2,
  'fb-fundraiser-creation.webp': 3,
  'fb-giving-tuesday.webp': 2,
  'ameelio-mail-redesign.webp': 3,
  'days.webp': 3
};

function groupPhones(image, count) {
  const group = document.createElement('div');
  group.className = 'phone-group';
  // Three-phone exports have gutters at 35% and 65% of the contained image.
  if (count === 3) {
    const ratio = image.naturalWidth / image.naturalHeight;
    group.style.setProperty('--gutter-offset', `min(15cqw, ${15 * ratio}cqh)`);
  }
  image.replaceWith(group);
  group.append(image);
  for (let i = 1; i < count; i++) {
    const phone = image.cloneNode();
    phone.alt = '';
    group.append(phone);
  }
  // Once the last phone lands, display the original export on its own.
  group.lastElementChild.addEventListener('animationend', () => {
    image.classList.remove('phone-enter');
    group.replaceWith(image);
  }, {once: true});
  return group.children;
}

function hasPhones({layout, project, item}) {
  if (!project) return false;
  const phoneDemo = project.slug === 'numbercrunch' || (project.slug === 'color-research' && item.type === 'video');
  return Boolean(phoneCounts[item?.src.split('/').pop()] || phoneDemo || ['phone', 'days'].includes(layout));
}

async function revealPhones(slide) {
  if (portfolioMotion.reducedMotion.matches || !hasPhones(slide)) return;

  // Wait for the artwork or video poster so a cold load gets the full entrance.
  const media = Array.from(stage.children);
  await Promise.allSettled(media.map(element => {
    element.classList.add('phone-loading');
    if (element instanceof HTMLImageElement) return element.decode();
    const poster = new Image();
    poster.src = element.poster;
    return Promise.race([poster.decode(), new Promise(resolve =>
      element.addEventListener('loadeddata', resolve, {once: true}))]);
  }));
  if (!media[0].isConnected) return;
  for (const element of media) element.classList.remove('phone-loading');
  if (!portfolioMotion.reducedMotion.matches) playPhones(slide);
}

// Start existing elements together, without rebuilding the slide on replay.
function playEntrance(elements, className) {
  if (Array.from(elements).some(el => el.classList.contains(className))) {
    for (const el of elements) el.classList.remove(className);
    void elements[0].offsetWidth;
  }
  for (const el of elements) el.classList.add(className);
}

function playPhones(slide) {
  if (stage.querySelector('.phone-loading')) return;
  const count = phoneCounts[slide.item?.src.split('/').pop()];
  const first = stage.firstElementChild;
  // Reuse the playing video or the existing slices during a mid-animation replay.
  const phones = first.classList.contains('phone-group') ? first.children
    : count && first.naturalWidth ? groupPhones(first, count) : stage.children;
  playEntrance(phones, 'phone-enter');
}

function renderCaption(title = '', caption = '') {
  // Clear both lines on slides without captions so they re-enter together.
  byId('caption').hidden = !caption;
  portfolioMotion.animateCaptionText(byId('name'), caption ? title : '', Boolean(caption), deckMotion.captions);
  portfolioMotion.animateCaptionText(byId('subtitle'), caption, Boolean(caption), deckMotion.captions);
}
window.addEventListener('resize', portfolioMotion.settleCaptions);
portfolioMotion.reducedMotion.addEventListener('change', portfolioMotion.settleCaptions);

function renderProject(slide, previousSlide) {
  const {project, item, layout, label} = slide;
  const {title, caption} = projectCaption(slide);
  byId('selection').hidden = true;
  renderCaption(title, caption);
  byId('details').textContent = caption ? 'Details' : title;
  stage.dataset.layout = layout;
  if (customLayouts[layout]) {
    customLayouts[layout].render(stage, slide, revealed, previousSlide);
  } else if (layout === 'shelf') {
    renderShelf(project);
  } else if (item.type === 'video') {
    stage.append(renderVideo(item, label));
  } else {
    const image = new Image();
    image.alt = label;
    image.src = asset(item.viewerSrc || item.src);
    stage.append(image);
  }
  revealPhones(slide);
}

function openDetails() {
  const {project} = slides[current];
  if (!project) return;
  byId('title').textContent = project.frames || project.slug === 'bookshelf' ? project.title : project.items[0].title;
  byId('story').textContent = stories[project.slug] || project.description;
  byId('frames').replaceChildren();
  slides.forEach((slide, i) => {
    if (slide.project !== project) return;
    const button = jumpButton(slide.label, i);
    button.setAttribute('aria-current', i === current);
    byId('frames').append(button);
  });
  notes.showModal();
}

const descriptions = document.querySelectorAll('#timeline p');
// A step reveals one whole company. CSS sequences the year, rule and name.
const builds = Array.from(document.querySelectorAll('#timeline > div'), row => {
  const button = row.querySelector('button');
  const name = button.textContent;
  const year = row.querySelector('span').textContent;
  return {row, button, name, year, cue: year + ' · ' + name};
});
let revealed = 0;

function showTimeline(count, animate) {
  revealed = count;
  expandEmployer(-1);
  builds.forEach(({row, button}, i) => {
    button.disabled = i >= count;
    row.classList.toggle('revealing', animate && i === count - 1);
  });
  byId('status').textContent = 'Work history. ' + builds.slice(0, count).map(build => build.cue).join(', ');
}

// The presenter preview and every navigation control follow the same route.
function adjacentSlide(direction) {
  const slide = slides[current];
  const target = direction > 0 ? slide.next : slide.prev;
  return target ?? (current + direction + slides.length) % slides.length;
}

function step(direction) {
  const slide = slides[current];
  const count = revealed + direction;
  if (slide.id === 'timeline' && count >= 1 && count <= builds.length) {
    showTimeline(count, direction > 0);
  } else if (slide.cues && count >= 0 && count <= slide.cues.length) {
    revealed = count;
    customLayouts[slide.layout].reveal(stage, slide, count, direction > 0);
    byId('status').textContent = count ? slide.label + '. ' + slide.cues[count - 1] : slide.label;
  } else {
    return show(adjacentSlide(direction), direction > 0);
  }
  window.dispatchEvent(new Event('slidechange'));
}

function expandEmployer(selected) {
  builds.forEach(({button}, index) => {
    button.setAttribute('aria-expanded', index === selected);
    descriptions[index].hidden = index !== selected;
  });
}
builds.forEach(({button}, index) => {
  descriptions[index].classList.add('enter');
  button.onclick = () => expandEmployer(button.getAttribute('aria-expanded') === 'true' ? -1 : index);
});

function show(index, forward = true) {
  const previousSlide = slides[current];
  current = (index + slides.length) % slides.length;
  const slide = slides[current];
  // A previous-frame step lands on the final reveal. Jumps start at the beginning.
  revealed = forward ? 0 : slide.cues?.length || 0;
  const cover = slide.id === 'cover';
  for (const section of main.children) section.hidden = section.id !== slide.id;
  const previous = stage.querySelector('video');
  if (previous) {
    previous.onpause = previous.onplay = previous.ontimeupdate = previous.onloadedmetadata = null;
    previous.pause();
    play.onclick = seek.oninput = null;
  }
  stage.replaceChildren();
  byId('details').hidden = !slide.project;
  byId('playback').hidden = slide.item?.type !== 'video';
  byId('start').hidden = !cover;
  byId('next').setAttribute('aria-label', cover ? 'Start presentation' : 'Next slide');
  byId('prev').hidden = byId('number').hidden = cover;
  byId('number').textContent = (current + 1) + ' / ' + slides.length;
  if (slide.id === 'divider') byId('divider').querySelector('h1').textContent = slide.label;
  if (slide.project) renderProject(slide, previousSlide);
  else renderCaption();
  const description = slide.project ? slide.project.title + ', ' + slide.label
    : byId(slide.id).getAttribute('aria-label') || byId(slide.id).innerText;
  byId('status').textContent = 'Slide ' + (current + 1) + '. ' + description;
  if (slide.id === 'timeline') showTimeline(forward ? 1 : builds.length, forward);
  window.dispatchEvent(new Event('slidechange'));
}

function jumpProject(direction) {
  if (slides[current].side) return show(sideGridIndex);
  for (let i = current + direction; slides[i]; i += direction) {
    if (slides[i].id === 'side-projects') return show(i);
    if (slides[i].side) continue;
    const project = slides[i].project;
    if (project && project !== slides[current].project) {
      show(slides[i] === phoneSlide ? i : slides.findIndex(slide => slide !== phoneSlide && slide.project === project));
      return;
    }
  }
  show(0);
}

byId('prev').onclick = () => step(-1);
byId('next').onclick = () => step(1);
byId('home').onclick = () => { contents.close(); show(0); };
byId('history').onclick = () => { contents.close(); show(slides.findIndex(slide => slide.id === 'timeline')); };
byId('side-index').onclick = () => { contents.close(); show(sideGridIndex); };
byId('index').onclick = () => contents.showModal();
byId('details').onclick = openDetails;
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
}
byId('full').hidden = !document.fullscreenEnabled;
byId('full').onclick = () => document.fullscreenElement
  ? document.exitFullscreen() : document.documentElement.requestFullscreen();

// A prototype may replace the tapped control before its event reaches the
// deck. Inspect the original path to keep those actions inside the phone.
function insidePhone(event) {
  return event.composedPath().some(node => node.matches?.('.story-device, .story-copy, .story-canvas:has(.story-context.editing.open)'));
}

function phoneRoute() {
  return location.hash === '#iphone' || location.hash === '#iphone/home';
}

function phoneView() {
  return phoneRoute() && slides[current] === phoneSlide;
}

function editingSlide(event) {
  const path = event.composedPath();
  return path.includes(stage) && path.some(node => node.matches?.('input, textarea, select, [contenteditable]'));
}

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || editingSlide(event)) return;
  if (event.target.closest('#motion-panel input, #motion-panel select')) return;
  const key = event.key.toLowerCase();
  if (key === 't') {
    if (!event.repeat) theme.click();
    return;
  }
  if (document.querySelector('dialog[open]')) {
    if (key === 'i') contents.close();
    if (key === 'd') notes.close();
    return;
  }
  if (slides[current].layout === 'story' && storyHome.key(stage.firstElementChild, event, phoneView())) {
    event.preventDefault();
    return;
  }
  if (key === 'i') contents.showModal();
  else if (key === 'd') openDetails();
  else if (key === 'f' && document.fullscreenEnabled) byId('full').click();
  else if (key === 'escape' && slides[current].side) show(sideGridIndex);
  else if (key === 'escape' || key === 'home') show(0);
  else if (event.target === seek) return;
  else if (key === 'arrowright' || ((key === ' ' || (key === 'enter' && !current)) && !event.target.closest('button'))) step(1);
  else if (key === 'arrowleft') step(-1);
  else if (key === 'arrowdown') jumpProject(1);
  else if (key === 'arrowup') jumpProject(-1);
  else return;
  event.preventDefault();
});

main.onclick = event => {
  if (event.defaultPrevented || insidePhone(event) || phoneView()) return;
  if (!event.target.closest('button, video') && !window.getSelection().toString()) step(1);
};
let touchStart;
main.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 && !insidePhone(event) && !phoneView() ? event.touches[0] : null;
}, {passive: true});
main.addEventListener('touchend', event => {
  if (!touchStart) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) > Math.max(64, 2 * Math.abs(dy))) step(dx < 0 ? 1 : -1);
});
