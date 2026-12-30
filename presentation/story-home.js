// A single device persists while its apps are suspended. Keep the portfolio
// slide and the speaker/filmstrip thumbnails on the same home-screen layout.
const storyHome = (() => {
  const apps = {
    instagram: ['Instagram', 'images/ig-fundraisers/home/instagram.jpg'],
    photos: ['Photos', 'images/ig-fundraisers/home/photos.jpg'],
    bookshelf: ['Books', 'images/ig-fundraisers/home/books.jpg'],
    'propel-shepherd': ['Propel', 'images/logos/logo-propel.png'],
    'facebook-fundraisers': ['Facebook', 'images/logos/logo-facebook.png'],
    'ameelio-mail': ['Ameelio', 'images/logos/logo-ameelio.png'],
    pixelmon: ['Pixélmon', '#8b5dfb', '👾'],
    days: ['DAYS', '#121212', '✳'],
    glance: ['Glance', '#337dff', '◉'],
    numbercrunch: ['Number Crunch', '#ff633e', '42'],
    chrono: ['Chrono', '#185f55', '◷'],
    'color-research': ['Color Research', 'conic-gradient(#ff7d64,#fff476,#66ddaa,#5c8fff,#bc66fc,#ff7d64)', ''],
    slimeballbench: ['SlimeBallBench', '#68b477', '⚽'],
    onemillionrockpaperscissors: ['One million RPS', '#ffc234', '✌️']
  };
  const folders = {
    Work: ['propel-shepherd','facebook-fundraisers','ameelio-mail'],
    'Side projects': ['pixelmon','days','glance','numbercrunch','chrono','color-research','slimeballbench','onemillionrockpaperscissors']
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const handlers = new WeakMap();
  function el(name, tag = 'div') {
    const item = document.createElement(tag);
    item.className = name;
    return item;
  }
  function image(path) {
    const img = new Image();
    img.alt = '';
    img.draggable = false;
    img.src = '../' + path;
    return img;
  }
  function face(id) {
    const shell = el('ios-face');
    if (folders[id]) {
      shell.classList.add('ios-group');
      for (const key of folders[id]) shell.append(face(key));
    } else {
      const [,src,mark] = apps[id];
      if (mark == null) shell.append(image(src));
      else {
        shell.style.background = src;
        shell.textContent = mark;
      }
    }
    return shell;
  }

  function mount({canvas, app, status, miniature, photos, choosePhoto}) {
    const root = el('ios-system');
    const display = app.parentElement;
    const island = status.querySelector('i');
    island.className = 'story-island';
    const paper = el('ios-paper');
    paper.append(image('images/ig-fundraisers/home/wallpaper.jpg'));
    const board = el('ios-board');
    const dock = el('ios-dock');
    const pages = el('ios-pages');
    const dots = el('ios-dots');
    const feature = el('ios-page ios-feature');
    function control(name, label) {
      const item = el(name, miniature ? 'div' : 'button');
      if (!miniature) {
        item.type = 'button';
        item.setAttribute('aria-label', label);
      }
      return item;
    }
    function tile(id) {
      const item = control('ios-icon', folders[id] ? id : apps[id][0]);
      item.append(face(id));
      if (!miniature) item.onclick = () => folders[id] ? folder(id,item) : open(id,item);
      return item;
    }
    const ig = tile('instagram');
    ig.classList.add('ios-instagram');
    feature.append(ig);
    pages.append(feature);
    dock.append(...['photos','bookshelf','Side projects','Work'].map(tile));
    const controls = ['Portfolio page','Instagram page'].map(name => control('ios-page-dot', name));
    dots.append(...controls);
    controls[1].setAttribute('aria-current', 'true');
    board.append(pages,dock,dots);
    root.append(paper,board,status,island);
    display.replaceChildren(root);
    if (miniature) {
      canvas.inert = true;
      return;
    }

    const panel = el('ios-window');
    panel.tabIndex = -1;
    panel.hidden = true;
    const appStatus = status.cloneNode(true);
    const handle = control('ios-home-bar','Return to Home Screen');
    handle.setAttribute('aria-description','Swipe up or click to go home');
    const glyph = el('ios-zoom-icon');
    glyph.setAttribute('aria-hidden','true');
    const content = el('story-app ios-content');
    panel.append(content,appStatus,handle,glyph);
    root.append(panel);
    const suspended = new Map();
    const feed = storyFeed.create({openStory:openPicker});
    feed.tabIndex = -1;
    const igScreen = el('ios-ig');
    igScreen.append(feed,app);
    app.hidden = true;
    const {describe, describeEditor, show, hide} = storyPoints.create(canvas);
    suspended.set('instagram',{screen:igScreen, show, hide});
    let active, folderView, firstLaunch = true;
    const launcher = storyLaunch.create({root,board,paper,status,panel,glyph,handle,onHome() {
      active.hide?.();
      for (const video of active.screen.querySelectorAll('video')) video.pause();
      board.inert = false;
    }});

    let picker;
    function openPicker() {
      picker ??= storyPicker.create({feed,app,panel,appStatus,photos,
        close() { describe('feed'); },
        choose(index,tool) {
          describe('editor');
          choosePhoto(index,tool);
        }
      });
      describe('picker');
      picker.open();
    }

    function open(id, icon) {
      if (!suspended.has(id)) {
        suspended.set(id, id === 'photos' ? storyPhotos.create({canvas}) : {screen:storyLibrary.create(id)});
      }
      active = suspended.get(id);
      content.replaceChildren(active.screen);
      panel.setAttribute('aria-label',apps[id][0]);
      panel.classList.toggle('ios-dark',id === 'instagram' && (feed.hidden || !!picker?.visible()));
      board.inert = true;
      launcher.launch(icon);
      active.show?.();
      if (id === 'instagram' && firstLaunch) {
        firstLaunch = false;
        if (!reduced.matches) feed.querySelector('.story-feed-post').animate(
          [{opacity:0,offset:0},{opacity:0,offset:.29},{opacity:1}], {duration:410});
      }
    }

    function closeFolder() {
      if (!folderView) return;
      const {overlay,trigger} = folderView;
      overlay.remove();
      pages.inert = dock.inert = dots.inert = false;
      trigger.focus({preventScroll:true});
      folderView = null;
    }
    function folder(name,trigger) {
      const overlay = el('ios-folder-overlay');
      const label = el('ios-folder-title');
      label.textContent = name;
      const grid = el('ios-folder');
      grid.setAttribute('role','group');
      grid.setAttribute('aria-label',name);
      grid.append(...folders[name].map(tile));
      overlay.append(label,grid);
      overlay.onclick = e => { if (!e.target.closest('button')) closeFolder(); };
      board.append(overlay);
      pages.inert = dock.inert = dots.inert = true;
      folderView = {overlay,trigger};
      grid.firstElementChild.focus({preventScroll:true});
      if (!reduced.matches) grid.animate([{transform:'translateY(48%) scale(.22)',opacity:0},{transform:'none',opacity:1}],
        {duration:330,easing:'cubic-bezier(.2,.82,.25,1.08)'});
    }

    // Keep the uncluttered second page from the recording. The preceding
    // page is a shortcut to the other work and the current reading shelf.
    const portfolio = el('ios-page ios-portfolio');
    const widget = control('ios-widget','Recent reads');
    const heading = el('ios-widget-label');
    heading.textContent = 'Recent reads';
    widget.append(heading);
    const stack = el('ios-stack');
    for (const book of window.PORTFOLIO_PREVIEWS.find(p => p.slug === 'bookshelf').items.slice(0,3)) {
      const jacket = el('ios-jacket');
      jacket.textContent = book.title;
      if (book.src) {
        const cover = new Image();
        cover.alt = '';
        cover.referrerPolicy = 'no-referrer';
        cover.onload = () => jacket.replaceChildren(cover);
        cover.src = book.src;
      }
      stack.append(jacket);
    }
    widget.append(stack);
    widget.onclick = () => open('bookshelf',dock.children[1]);
    portfolio.append(widget,...[...folders.Work, ...folders['Side projects']].map(tile));
    pages.prepend(portfolio);
    let page = 1;
    function selectPage(next) {
      page = next;
      pages.classList.toggle('ios-first', !page);
      portfolio.inert = !!page;
      feature.inert = !page;
      controls.forEach((dot,i) => dot.setAttribute('aria-current', String(page === i)));
    }
    controls.forEach((dot,i) => dot.onclick = () => selectPage(i));
    selectPage(1);
    let down, swiped;
    pages.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      swiped = false;
      down = {x:e.clientX, y:e.clientY};
    };
    pages.onpointermove = e => {
      if (!down || !e.buttons) return;
      const dx = e.clientX - down.x;
      if (!swiped && Math.abs(dx) < Math.max(5,1.4*Math.abs(e.clientY-down.y))) return;
      if (!swiped) pages.setPointerCapture(e.pointerId);
      swiped = true;
      if (reduced.matches) return;
      // Rubber-band a drag beyond either end of the two-page strip.
      const edge = (page === 0 && dx > 0) || (page === 1 && dx < 0);
      const offset = (1-page) * pages.clientWidth + dx * (edge ? .17 : 1);
      pages.style.transition = 'none';
      pages.style.transform = 'translateX(' + offset + 'px)';
    };
    pages.onpointercancel = pages.onpointerup = e => {
      if (!down) return;
      const dx = e.clientX - down.x;
      pages.style.transition = pages.style.transform = '';
      if (e.type === 'pointerup' && Math.abs(dx) > Math.max(pages.clientWidth*.12,1.4*Math.abs(e.clientY-down.y))) {
        selectPage(dx > 0 ? 0 : 1);
        swiped = true;
      }
      down = null;
    };
    pages.addEventListener('click', e => {
      if (swiped && e.detail) e.stopImmediatePropagation();
    },true);
    // In the dedicated phone view, keyboard navigation stays inside the
    // device. Normal slide navigation still works at the deck bookmark.
    handlers.set(canvas, (e, standalone) => {
      const running = root.classList.contains('ios-running');
      if (e.key === 'Escape') {
        if (running && active.screen === igScreen && picker?.visible()) picker.dismiss();
        else if (running) launcher.minimize();
        else if (folderView) closeFolder();
        else if (!page) selectPage(1);
        else return false;
        return true;
      }
      if (!standalone) return false;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (!running && !folderView) selectPage(Number(e.key === 'ArrowRight'));
        return true;
      }
      if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) {
        if (!running && !folderView && page) ig.click();
        else if (running && active.screen === igScreen && !feed.hidden && !feed.inert) openPicker();
        return true;
      }
      return ['ArrowUp','ArrowDown'].includes(e.key);
    });
    return {describeEditor, closeEditor:openPicker};
  }
  function key(canvas, event, standalone) {
    return handlers.get(canvas)?.(event,standalone);
  }
  return {mount, key};
})();
