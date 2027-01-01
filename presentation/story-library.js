// Reuse the portfolio's public previews. Do not fetch a project's media until launch.
const storyLibrary = (() => {
  function node(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function cover(book, index) {
    const frame = node('span', 'sl-cover');
    frame.style.setProperty('--jacket', ['#35606c', '#a53731', '#718254', '#496286', '#84644a', '#6a536c'][index % 6]);
    frame.append(node('span', '', book.title));
    if (book.src) {
      const art = new Image();
      art.alt = '';
      art.referrerPolicy = 'no-referrer';
      art.onload = () => frame.replaceChildren(art);
      art.src = book.src;
    }
    return frame;
  }

  // The local reading log adds dates and ratings. A file-based preview can
  // still render the complete shelf with no access to the JSON or Goodreads.
  let log;
  async function bookDetails(detail, book, index) {
    detail.classList.add('sl-book');
    detail.append(cover(book, index), node('h2', '', book.title),
      node('p', '', book.description.join(' ')));
    if (location.protocol === 'file:') return;
    log ??= fetch('../data/books.json').then(r => r.json()).then(data => data.books).catch(() => []);
    const info = (await log).find(entry => book.bookId ? entry.bookId === book.bookId : entry.imageUrl === book.src);
    if (!info) return;
    const meta = node('div', 'sl-facts');
    for (const [label, value] of [['Published', info.bookPublished], ['Pages', info.numPages],
      ['My rating', info.rating ? info.rating + ' / 5' : null]]) {
      if (!value) continue;
      const fact = node('div', '', label);
      fact.append(node('strong', '', value));
      meta.append(fact);
    }
    detail.append(meta);
  }

  function artwork(item, full = false) {
    const img = new Image();
    img.alt = item.alt || item.label;
    img.draggable = false;
    if (!full) img.loading = 'lazy';
    img.src = '../' + (full ? item.src : item.thumbnail || item.src);
    return img;
  }

  function inspect(detail, item) {
    const viewport = node('div', 'sl-zoom');
    viewport.append(artwork(item, true));
    detail.append(viewport, node('h2', '', item.label));
    // Magnified desktop screenshots fill the display height. Touch users
    // scroll the viewport directly. Mouse users pan it with the demo pointer.
    viewport.tabIndex = 0;
    viewport.onpointerdown = event => {
      if (event.pointerType !== 'mouse') return;
      viewport.setPointerCapture(event.pointerId);
      const left = viewport.scrollLeft;
      viewport.onpointermove = move => { viewport.scrollLeft = left + event.clientX - move.clientX; };
      viewport.onlostpointercapture = () => { viewport.onpointermove = null; };
    };
    viewport.onkeydown = event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      viewport.scrollLeft += viewport.clientWidth * (event.key === 'ArrowLeft' ? -.8 : .8);
    };
  }

  function movie(item, grid) {
    const frame = node('button', 'sl-media sl-player');
    const video = node('video', '');
    video.setAttribute('aria-label', item.label);
    video.playsInline = video.muted = true;
    video.disablePictureInPicture = true;
    video.preload = 'none';
    video.poster = '../' + item.poster;
    video.src = '../' + item.src;
    const label = () => {
      frame.setAttribute('aria-label', (video.paused ? 'Play ' : 'Pause ') + item.label);
      frame.classList.toggle('sl-playing', !video.paused);
    };
    frame.append(video);
    frame.onclick = async () => {
      if (!video.paused) return video.pause();
      try {
        await video.play();
      } catch (error) {
        if (error.name === 'AbortError') return;
        const fallback = node('div', 'sl-media');
        fallback.append(artwork({...item, thumbnail: item.poster}));
        frame.replaceWith(fallback);
      }
    };
    video.onplay = () => {
      label();
      for (const other of grid.querySelectorAll('video')) {
        if (other !== video) other.pause();
      }
    };
    video.onpause = label;
    label();
    return frame;
  }

  function create(slug) {
    const books = slug === 'bookshelf';
    const shepherd = slug === 'propel-shepherd';
    const project = (shepherd ? propel.projects : window.PORTFOLIO_PREVIEWS).find(p => p.slug === slug);
    const items = shepherd ? project.frames.filter(frame => frame.src && !frame.zoomed)
      : project.items.map(item => ({...item, label: item.description.join(' ')}));
    const screen = node('div', 'story-library');
    screen.dataset.project = slug;
    const list = node('div', 'sl-list');
    screen.append(list);
    list.append(node('h1', '', books ? 'Library' : project.title));
    if (books) {
      const book = storyWidgets.book;
      const feature = node('button', 'sl-featured');
      const info = node('span', 'sl-featured-info');
      info.append(node('strong', '', book.title), node('span', 'sl-author', book.description[0]));
      feature.append(cover(book, 0),info);
      feature.insertAdjacentHTML('beforeend',storyArt.icon('next'));
      feature.onclick = () => expand(feature,book,0);
      list.append(feature,node('h2', 'sl-section', 'Recently read'));
    } else {
      if (shepherd) list.append(node('h2', 'sl-section', project.description));
      list.append(node('p', 'sl-copy', shepherd
        ? 'Shepherd helps teams at Propel write a specification, work through feedback, and decide whether to roll out an experiment.'
        : stories[slug]));
    }
    const grid = node('div', books ? 'sl-shelf' : 'sl-gallery');
    list.append(grid);

    function expand(trigger, item, index) {
      const detail = node('div', 'sl-detail');
      const close = node('button', 'sl-close');
      close.innerHTML = storyArt.icon('close');
      close.setAttribute('aria-label', 'Close details');
      close.onclick = () => {
        detail.remove();
        list.inert = false;
        trigger.focus({preventScroll: true});
      };
      detail.onkeydown = event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        close.click();
      };
      detail.append(close);
      if (books) bookDetails(detail, item, index);
      else inspect(detail, item);
      list.inert = true;
      screen.append(detail);
      close.focus({preventScroll: true});
    }
    items.forEach((item, index) => {
      if (item.type === 'video') {
        const group = node('div', 'sl-project');
        group.append(movie(item, grid), node('span', '', item.label));
        grid.append(group);
        return;
      }
      const button = node('button', books ? 'sl-spine' : 'sl-project');
      if (books) {
        button.append(cover(item, index), node('strong', '', item.title),
          node('span', 'sl-author', item.label.replace(/^By /, '')));
      } else {
        const art = node('span', 'sl-media');
        art.append(artwork(item));
        button.append(art, node('span', '', item.label));
      }
      button.onclick = () => expand(button, item, index);
      grid.append(button);
    });
    return screen;
  }
  return {create};
})();
