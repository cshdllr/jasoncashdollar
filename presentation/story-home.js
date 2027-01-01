// A single device persists while its apps are suspended. Keep the portfolio
// slide and the speaker/filmstrip thumbnails on the same home-screen layout.
const storyHome = (() => {
  const apps = {
    instagram: ['Instagram', 'images/ig-fundraisers/home/instagram.jpg'],
    photos: ['Photos', 'images/ig-fundraisers/home/photos.jpg'],
    maps: ['Google Maps', 'images/ig-fundraisers/home/google-maps.png'],
    bookshelf: ['Books'],
    weather: ['Weather'],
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
    feature.append(...storyWidgets.add(control,miniature ? null : open),ig,...folders.Work.map(tile));
    pages.append(feature);
    dock.append(...['photos','maps','Side projects','Work'].map(tile));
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
    const feed = storyFeed.create({
      openStory:openPicker, viewStory:() => posts.open(), viewExample:() => posts.open(true),
      openFundraiser:() => campaign.open(), onTab:tab => describe(tab)
    });
    feed.tabIndex = -1;
    const igScreen = el('ios-ig');
    igScreen.append(feed,app);
    app.hidden = true;
    const {describe:point, describeEditor, show, hide} = storyPoints.create(canvas);
    function describe(key) {
      point(feed.dataset.tab === 'profile' && (key === 'feed' || key === 'posted') ? 'profile' : key);
    }
    const campaign = storyFundraiser.create({feed,igScreen,describe});
    const browser = storyLaunch.browser({content,panel,appStatus,igScreen,describe});
    const posts = storyPost.create({feed,app,igScreen,panel,describe,openPicker,checkout:browser.open});
    suspended.set('instagram',{screen:igScreen, show, hide});
    let active, folderView, firstLaunch = true;
    const launcher = storyLaunch.create({root,board,paper,status,panel,glyph,handle,browser,onHome() {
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
      if (folderView?.closing) finishFolder(folderView);
      // Launch a child app from its settled cell even on a very fast tap.
      folderView?.flight?.finish();
      browser.reset();
      if (!suspended.has(id)) {
        if (id === 'maps') suspended.set(id, storyMaps.create(apps.maps[1]));
        else if (id === 'photos') suspended.set(id, storyPhotos.create({canvas}));
        else suspended.set(id, {screen:id === 'weather' ? storyWidgets.forecast() : storyLibrary.create(id)});
      }
      active = suspended.get(id);
      content.replaceChildren(active.screen);
      panel.setAttribute('aria-label',apps[id][0]);
      panel.classList.toggle('ios-dark',id === 'maps' || id === 'weather' || (id === 'instagram' && (feed.hidden || !!picker?.visible())));
      panel.classList.toggle('story-light-sheet',id === 'instagram' && !!igScreen.querySelector('.sg-sheet'));
      board.inert = true;
      launcher.launch(icon);
      active.show?.();
      if (id === 'instagram' && firstLaunch) {
        firstLaunch = false;
        if (!reduced.matches) feed.querySelector('.story-feed-post').animate(
          [{opacity:0,offset:0},{opacity:0,offset:.29},{opacity:1}], {duration:410});
      }
    }

    // Travel and icon scale sampled independently from the 60 Hz recording.
    // On dismissal the icons get small before the last stretch into the dock.
    const grow = [
      [0,0,0],[.074,.108,.10],[.148,.327,.30],[.222,.533,.49],[.296,.692,.65],
      [.370,.803,.78],[.444,.876,.86],[.519,.926,.92],[.593,.955,.95],
      [.667,.974,.97],[.741,.984,.98],[.815,.992,.99],[1,1,1]
    ];
    const shrink = [
      [0,0,0],[.08,.052,.063],[.16,.224,.25],[.24,.451,.49],[.32,.64,.69],
      [.40,.764,.79],[.48,.86,.875],[.56,.91,.925],[.64,.949,.95],
      [.72,.97,.975],[.80,.983,.99],[.90,.995,.998],[1,1,1]
    ];

    function finishFolder(view) {
      view.flight?.cancel();
      view.surface?.cancel();
      view.trigger.style.opacity = '';
      view.overlay.remove();
      if (folderView === view) folderView = null;
    }

    function moveFolder(opening) {
      const view = folderView;
      const {overlay,grid,glass,trigger} = view;
      // A second tap during the spring continues from the visible rectangle.
      const start = view.flight && grid.getBoundingClientRect();
      view.flight?.cancel();
      view.surface?.cancel();
      view.closing = !opening;
      overlay.inert = !opening;
      overlay.classList.toggle('expanded',opening);
      root.classList.toggle('ios-folder-open',opening);
      pages.inert = dock.inert = dots.inert = opening;
      trigger.style.opacity = '0';
      (opening ? grid.firstElementChild : trigger).focus({preventScroll:true});
      if (reduced.matches) {
        if (!opening) finishFolder(view);
        return;
      }
      const full = grid.getBoundingClientRect();
      const icon = trigger.getBoundingClientRect();
      const mini = trigger.firstElementChild.firstElementChild.getBoundingClientRect();
      const first = grid.firstElementChild.getBoundingClientRect();
      const center = (rect,axis) => axis === 'x' ? rect.left+rect.width/2 : rect.top+rect.height/2;
      const scale = mini.width/first.width;
      // Align the actual rows of icons, including the extra space below row 3.
      const docked = [
        center(mini,'x') - center(full,'x') + (center(full,'x') - center(first,'x'))*scale,
        center(mini,'y') - center(full,'y') + (center(full,'y') - center(first,'y'))*scale, scale
      ];
      const expanded = [0,0,1];
      const from = start ? [center(start,'x')-center(full,'x'),center(start,'y')-center(full,'y'),start.width/full.width]
        : opening ? docked : expanded;
      const to = opening ? expanded : docked;
      // The dock has a wider rim than the open folder. Fit its glass to
      // the button and the moving icons to their thumbnails independently.
      const glassFrames = [];
      const translate = (x,y) => 'translate(' + x*100/full.width + '%,' + y*100/full.height + '%)';
      const frames = (opening ? grow : shrink).map(([offset,travel,size]) => {
        const x = from[0]+(to[0]-from[0])*travel;
        const y = from[1]+(to[1]-from[1])*travel;
        const s = from[2]+(to[2]-from[2])*size;
        const folded = (1-s)/(1-scale);
        const dx = center(icon,'x') - center(full,'x') - docked[0];
        const dy = center(icon,'y') - center(full,'y') - docked[1];
        const sx = 1 + (icon.width/full.width-1)*folded;
        const sy = 1 + (icon.height/full.height-1)*folded;
        glassFrames.push({
          offset, transform:translate(x+dx*folded,y+dy*folded) + ' scale(' + sx + ',' + sy + ')',
          borderRadius:(13+14*folded) + '%'
        });
        return {offset,transform:translate(x,y) + ' scale(' + s + ')'};
      });
      const duration = (opening ? 450 : 416) * Math.max(.25,Math.sqrt(Math.abs(to[2]-from[2])/(1-scale)));
      view.surface = glass.animate(glassFrames,{duration,fill:'both'});
      const motion = grid.animate(frames,{duration,fill:'both'});
      view.flight = motion;
      motion.onfinish = () => {
        if (view.flight !== motion) return;
        if (!opening) return finishFolder(view);
        motion.cancel();
        view.surface.cancel();
        view.flight = null;
      };
    }

    function closeFolder() {
      if (folderView && !folderView.closing) moveFolder(false);
    }
    function folder(name,trigger) {
      if (folderView?.trigger === trigger) return moveFolder(true);
      if (folderView) finishFolder(folderView);
      const overlay = el('ios-folder-overlay');
      const label = el('ios-folder-title');
      label.textContent = name;
      const glass = el('ios-folder-glass');
      const grid = el('ios-folder');
      grid.setAttribute('role','group');
      grid.setAttribute('aria-label',name);
      grid.append(...folders[name].map(tile));
      overlay.append(label,glass,grid);
      overlay.onclick = e => { if (!e.target.closest('button')) closeFolder(); };
      board.append(overlay);
      folderView = {overlay,grid,glass,trigger};
      moveFolder(true);
    }

    // The preceding page still offers the complete project grid and recent reads.
    const portfolio = el('ios-page ios-portfolio');
    const widget = control('ios-recent','Recent reads');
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
    widget.onclick = () => open('bookshelf',widget);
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
      if (running && active.key?.(e)) return true;
      if (e.key === 'Escape') {
        if (running && active.screen === igScreen && (browser.back() || posts.back() || campaign.back())) return true;
        if (running && active.screen === igScreen && picker?.visible()) picker.dismiss();
        else if (running && active.screen === igScreen && !feed.hidden && feed.back()) return true;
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
    return {describeEditor, closeEditor:openPicker, publish:posts.publish};
  }
  function key(canvas, event, standalone) {
    return handlers.get(canvas)?.(event,standalone);
  }
  return {mount, key};
})();
