// Instagram's limited-library picker. All media comes from the portfolio.
const storyPicker = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const icons = 'images/ig-fundraisers/story/story-tools.png';
  const names = ['Kitten', 'Recycling'];
  const svg = body => '<svg viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
  const cog = svg('<path d="M10 2h4l.55 1.8a9 9 0 0 1 3.15 1.8l1.85-.4 2 3.45-1.3 1.45a9 9 0 0 1 0 3.8l1.3 1.45-2 3.45-1.85-.4a9 9 0 0 1-3.15 1.8L14 22h-4l-.55-1.8a9 9 0 0 1-3.15-1.8l-1.85.4-2-3.45 1.3-1.45a9 9 0 0 1 0-3.8l-1.3-1.45 2-3.45 1.85.4a9 9 0 0 1 3.15-1.8Z"/>');
  const camera = svg('<path fill="currentColor" stroke="none" d="M9 2h6l2 2q5 0 5 5v8q0 5-5 5H7q-5 0-5-5V9q0-5 5-5Z"/><circle cx="12" cy="13" r="4.2" stroke="#444" stroke-width="2"/>');
  const select = svg('<rect x="3" y="3" width="14" height="14" rx="4"/><path d="M8 21h8a5 5 0 0 0 5-5V8"/>');

  function create({feed, app, panel, appStatus, photos, choose, close}) {
    const screen = document.createElement('div');
    screen.className = 'story-picker';
    screen.tabIndex = -1;
    screen.setAttribute('role','group');
    screen.setAttribute('aria-label','Add to story');
    screen.hidden = true;
    const tools = ['Add Yours','Effects','Music','Collage'];
    screen.innerHTML = `
      <div class="ig-pick-top">
        <button class="ig-pick-close" aria-label="Close photo picker">${storyArt.icon('close')}</button>
        <h2>Add to story</h2>
        <button class="ig-pick-gear" aria-label="Story settings">${cog}</button>
      </div>
      <div class="ig-pick-tools">${tools.map((name,i) => `
        <button aria-pressed="false">
          <span>${i < 3 ? `<img src="../${icons}" alt="" style="left:-${i*100}%">` :
            photos.map(src => `<img src="../${src}" alt="">`).join('')}</span>${name}
        </button>`).join('')}
      </div>
      <div class="ig-pick-row">
        <button class="ig-pick-album"><b>Recents</b>${storyArt.icon('down')}</button>
        <button class="ig-pick-select" aria-pressed="false">${select}<span>Select</span></button>
      </div>
      <div class="ig-pick-access"><p>You’ve given Instagram access to a select number of photos and videos.</p>
        <button>Manage</button>
      </div>
      <div class="ig-pick-grid">
        <button class="ig-pick-camera" aria-label="Try camera with sample photo">${camera}</button>
        ${photos.map((src,i) => `<button class="ig-pick-photo" aria-label="${names[i]}">
          <img src="../${src}" alt="" draggable="false">${i === 1 ? storyArt.icon('loop') : ''}
        </button>`).join('')}
      </div>
      <div class="ig-pick-tip" role="status" hidden></div>
      <div class="ig-pick-shade" hidden><div class="ig-pick-sheet" role="dialog" aria-modal="true"></div></div>`;
    feed.before(screen);
    const get = selector => screen.querySelector(selector);
    const grid = get('.ig-pick-grid');
    const choices = [...grid.querySelectorAll('.ig-pick-photo')];
    const shade = get('.ig-pick-shade');
    const sheet = get('.ig-pick-sheet');
    const album = get('.ig-pick-album b');
    const tip = get('.ig-pick-tip');
    const allowed = photos.map(() => true);
    let tool, timer, returnTo;
    function notify(text) {
      tip.textContent = text;
      tip.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(() => { tip.hidden = true; },2000);
    }
    function filter() {
      choices.forEach((choice,i) => {
        choice.hidden = !allowed[i] || (album.textContent === 'Favorites' && i !== 0);
      });
    }
    function done() {
      shade.hidden = true;
      for (const child of screen.children) child.inert = false;
      returnTo?.focus({preventScroll:true});
    }
    function options(trigger,title,labels,pick) {
      returnTo = trigger;
      sheet.replaceChildren();
      sheet.setAttribute('aria-label',title);
      const heading = document.createElement('strong');
      heading.textContent = title;
      sheet.append(heading);
      for (const [i,label] of [...labels,'Done'].entries()) {
        const button = document.createElement('button');
        button.textContent = label;
        button.onclick = () => i === labels.length ? done() : pick(i,button);
        sheet.append(button);
      }
      for (const child of screen.children) child.inert = child !== shade;
      shade.hidden = false;
      sheet.querySelector('button').focus({preventScroll:true});
    }
    function manage(e) {
      options(e.currentTarget,'Photos in this demo',names,(i,button) => {
        allowed[i] = !allowed[i];
        button.setAttribute('aria-pressed',allowed[i]);
        album.textContent = 'Recents';
        filter();
      });
      sheet.querySelectorAll('button').forEach((b,i) => {
        if (i < photos.length) b.setAttribute('aria-pressed',allowed[i]);
      });
    }
    shade.onclick = e => { if (e.target === shade) done(); };
    get('.ig-pick-access button').onclick = get('.ig-pick-gear').onclick = manage;
    get('.ig-pick-album').onclick = e => {
      const albums = ['Recents','Favorites'];
      options(e.currentTarget,'Albums',albums,i => {
        album.textContent = albums[i];
        filter();
        done();
      });
    };
    get('.ig-pick-select').onclick = e => {
      const active = grid.classList.toggle('selecting');
      e.currentTarget.setAttribute('aria-pressed',active);
      e.currentTarget.querySelector('span').textContent = active ? 'Cancel' : 'Select';
    };
    const actions = [...screen.querySelectorAll('.ig-pick-tools button')];
    actions.forEach((button,i) => {
      button.onclick = () => {
        if (i >= 2) return notify(tools[i] + ' isn’t available in this demo');
        tool = tool === tools[i] ? null : tools[i];
        actions.forEach((b,j) => b.setAttribute('aria-pressed',tool === tools[j]));
        if (tool) notify('Choose a photo for ' + tool);
      };
    });

    // Settle the previous navigation before starting another, including quick
    // taps during a transition. The feed stays mounted at its scroll position.
    let transition;
    function run(duration, tracks, complete) {
      if (reduced.matches) return complete();
      const motions = tracks.map(([node,frames]) => node.animate(frames,{duration,fill:'both'}));
      transition = () => {
        transition = null;
        motions[0].onfinish = null;
        complete();
        motions.forEach(m => m.cancel());
      };
      motions[0].onfinish = transition;
    }
    function slide(opening) {
      transition?.();
      screen.hidden = feed.hidden = false;
      screen.inert = feed.inert = true;
      panel.classList.add('ios-dark');
      const movingStatus = appStatus.cloneNode(true);
      movingStatus.style.color = '#111';
      feed.append(movingStatus);
      const reverse = frames => opening ? frames : frames.reverse();
      run(292,[
        [feed,reverse([0,.06,.12,.24,.4,.56,.73,.87,.96,1].map(x => ({
          transform:'translateX(' + x*100 + '%)', borderRadius:'calc(' + Math.min(1,x*16)*56 + ' * var(--u))'
        })))],
        [screen,reverse([{transform:'translateX(-25%)',opacity:.1},{transform:'none',opacity:1}])],
        [appStatus,reverse([{opacity:0},{opacity:1}])]
      ],() => {
        movingStatus.remove();
        panel.classList.toggle('ios-dark',opening);
        feed.hidden = feed.inert = opening;
        screen.hidden = !opening;
        screen.inert = false;
        (opening ? screen : feed).focus({preventScroll:true});
      });
    }

    let origin;
    function zoom(entering) {
      transition?.();
      screen.hidden = app.hidden = false;
      screen.inert = app.inert = true;
      const frame = screen.getBoundingClientRect();
      const thumb = origin.getBoundingClientRect();
      const scale = thumb.width/frame.width;
      const x = thumb.left-frame.left;
      const y = thumb.top-frame.top-62*thumb.width/402;
      const from = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
      const reverse = frames => entering ? frames : frames.reverse();
      const ease = 'cubic-bezier(.23,.3,.22,1)';
      run(252,[
        [app,reverse([from,'none'].map((transform,i) => ({
          transform,transformOrigin:'0 0',easing:ease,
          // Keep the editor's top and bottom bars out of the thumbnail.
          clipPath:i ? 'inset(0%)' : 'inset(7.09% 0% 11.1%)'
        })))],
        [app.querySelector('.story-chrome'),reverse([{opacity:0},{opacity:1}])],
        [screen,reverse([{opacity:1},{opacity:.12}])]
      ],() => {
        screen.hidden = entering;
        app.hidden = !entering;
        screen.inert = app.inert = false;
        (entering ? app : screen).focus({preventScroll:true});
      });
    }
    function selectPhoto(index,cell) {
      origin = cell;
      choose(index,tool);
      tool = null;
      tip.hidden = true;
      actions.forEach(button => button.setAttribute('aria-pressed','false'));
      zoom(true);
    }
    choices.forEach((cell,i) => { cell.onclick = () => selectPhoto(i,cell); });
    get('.ig-pick-camera').onclick = e => selectPhoto(0,e.currentTarget);
    get('.ig-pick-close').onclick = dismiss;
    function dismiss() {
      if (!shade.hidden) return done();
      transition?.();
      if (screen.hidden) return;
      close();
      slide(false);
    }
    return {
      visible: () => !screen.hidden,
      open() {
        if (!app.hidden && origin) zoom(false);
        else slide(true);
      },
      dismiss
    };
  }
  return {create};
})();
