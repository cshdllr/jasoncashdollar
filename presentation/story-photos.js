// The running project pairs a route and photo on each artboard. The library
// shows just the photograph. The detail view can reveal the complete artboard.
const storyPhotos = (() => {
  const paths = {
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    library: 'M5 6h14q3 0 3 3v9q0 3-3 3H5q-3 0-3-3V9q0-3 3-3Zm1-3h12M2 17l6-6 6 6 3-3 5 5M16 10h.1',
    heart: 'M12 21C8 18 2 13 2 8.5 2 3 9 1 12 6c3-5 10-3 10 2.5C22 13 16 18 12 21Z',
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
    back: 'M15 4l-8 8 8 8',
    map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15'
  };

  function icon(name) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>';
  }

  function create({canvas}) {
    const photos = window.PORTFOLIO_PREVIEWS.find(project => project.slug === 'running').items;
    const name = index => photos[index].description.join(' ');
    const screen = document.createElement('div');
    screen.className = 'story-photos sp-screen';
    screen.tabIndex = -1;
    screen.setAttribute('role', 'group');
    screen.setAttribute('aria-label', 'Photos from my runs');
    screen.innerHTML = `
      <div class="sp-library">
        <div class="sp-header">
          <div><h1>Library</h1><span aria-live="polite"></span></div>
          <button class="sp-density sp-glass" aria-label="Compact grid" aria-pressed="false">${icon('grid')}</button>
        </div>
        <div class="sp-grid"></div>
        <div class="sp-tools">
          <div class="sp-tabs sp-glass">
            <button aria-pressed="true">${icon('library')}Library</button>
            <button aria-pressed="false">${icon('heart')}Favorites</button>
          </div>
          <button class="sp-search sp-glass" aria-label="Search photos">${icon('search')}</button>
        </div>
        <div class="sp-query sp-glass" hidden>
          ${icon('search')}<input type="search" placeholder="Search races" aria-label="Search races"><button>Done</button>
        </div>
      </div>
      <div class="sp-detail" hidden>
        <div class="sp-header">
          <button class="sp-back sp-glass" aria-label="Back to library">${icon('back')}</button>
          <div aria-live="polite"><b></b><span></span></div>
          <button class="sp-favorite sp-glass" aria-label="Favorite photo">${icon('heart')}</button>
        </div>
        <div class="sp-view sp-crop"></div>
        <div class="sp-film"></div>
        <button class="sp-route sp-glass" aria-pressed="false">${icon('map')}<span>Show route</span></button>
      </div>`;
    const find = selector => screen.querySelector(selector);
    const library = find('.sp-library');
    const grid = find('.sp-grid');
    const detail = find('.sp-detail');
    const view = find('.sp-view');
    const favorite = find('.sp-favorite');
    const route = find('.sp-route');
    const back = find('.sp-back');
    const tabs = screen.querySelectorAll('.sp-tabs button');
    const query = find('.sp-query');
    const input = find('input');
    const favorites = new Set();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let selected = 0;
    let favoritesOnly = false;
    let origin;

    function image(index) {
      const img = new Image();
      img.src = '../' + photos[index].viewerSrc;
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      return img;
    }

    function photoButton(index) {
      const button = document.createElement('button');
      button.className = 'sp-crop';
      button.setAttribute('aria-label', name(index));
      button.append(image(index));
      button.onclick = event => {
        event.stopPropagation();
        if (detail.hidden) origin = button;
        select(index);
      };
      return button;
    }

    const thumbs = photos.map((_, i) => photoButton(i));
    const film = thumbs.map((_, i) => photoButton(i));
    const empty = document.createElement('div');
    empty.className = 'sp-empty';
    grid.append(...thumbs, empty);
    find('.sp-film').append(...film);

    function filter() {
      const term = input.value.trim().toLowerCase();
      let count = 0;
      thumbs.forEach((button, i) => {
        button.hidden = (favoritesOnly && !favorites.has(i)) || !name(i).toLowerCase().includes(term);
        if (!button.hidden) count++;
      });
      find('h1').textContent = favoritesOnly ? 'Favorites' : 'Library';
      find('.sp-header span').textContent = count + (count === 1 ? ' Photo' : ' Photos');
      empty.hidden = !!count;
      empty.textContent = term ? 'No photos found' : 'Tap the heart on a photo to add it here.';
      tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', favoritesOnly === (i === 1)));
    }

    tabs.forEach((tab, i) => tab.onclick = () => {
      favoritesOnly = i === 1;
      filter();
      grid.scrollTop = 0;
    });
    find('.sp-density').onclick = event => {
      event.currentTarget.setAttribute('aria-pressed', grid.classList.toggle('compact'));
    };
    function search(active) {
      query.hidden = !active;
      find('.sp-tools').hidden = active;
      input.value = '';
      filter();
      (active ? input : find('.sp-search')).focus({preventScroll:true});
    }
    find('.sp-search').onclick = () => search(true);
    input.oninput = filter;
    input.onkeydown = event => {
      if (event.key === 'Escape') { event.preventDefault(); search(false); }
      if (event.key === 'Enter') input.blur();
    };
    find('.sp-query button').onclick = () => search(false);

    function setRoute(active) {
      route.setAttribute('aria-pressed', active);
      route.querySelector('span').textContent = active ? 'Show photo' : 'Show route';
      view.classList.toggle('sp-full', active);
    }

    function select(index) {
      const direction = detail.hidden ? 0 : Math.sign(index - selected);
      selected = index;
      setRoute(false);
      detail.hidden = false;
      library.hidden = true;
      find('.sp-detail b').textContent = name(index);
      find('.sp-detail .sp-header span').textContent = (index + 1) + ' of ' + photos.length;
      favorite.setAttribute('aria-pressed', favorites.has(index));
      film.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
      const photo = image(index);
      photo.alt = name(index);
      view.replaceChildren(photo);
      if (!reduced.matches) {
        view.animate([{opacity: .3, transform: direction ? 'translateX(' + direction * 25 + '%)' : 'scale(.84)'}, {opacity: 1, transform: 'none'}],
          {duration: 300, easing: 'cubic-bezier(.2,.75,.18,1)'});
      }
      if (!detail.contains(document.activeElement)) back.focus({preventScroll:true});
    }

    favorite.onclick = () => {
      if (favorites.has(selected)) favorites.delete(selected);
      else favorites.add(selected);
      favorite.setAttribute('aria-pressed', favorites.has(selected));
      filter();
    };
    route.onclick = () => setRoute(!view.classList.contains('sp-full'));
    back.onclick = () => {
      detail.hidden = true;
      library.hidden = false;
      const fallback = query.hidden ? tabs[Number(favoritesOnly)] : input;
      const returnTo = origin && !origin.hidden && origin.offsetWidth ? origin : fallback;
      returnTo.focus({preventScroll:true});
    };
    function move(direction) {
      if (photos[selected + direction]) select(selected + direction);
    }
    screen.onkeydown = event => {
      if (detail.hidden || !['Escape','ArrowRight','ArrowLeft'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'Escape') back.click();
      else move(event.key === 'ArrowRight' ? 1 : -1);
    };
    view.onpointerdown = event => {
      view.setPointerCapture(event.pointerId);
      view.onpointerup = end => {
        const delta = end.clientX - event.clientX;
        if (Math.abs(delta) > view.offsetWidth * .1) move(delta < 0 ? 1 : -1);
      };
    };
    filter();

    // A sibling of the scene keeps the flying photos behind the phone, even
    // while the app window itself is zooming out or following a swipe.
    const fan = document.createElement('div');
    fan.className = 'story-photo-fan';
    fan.inert = true;
    for (const i of [0, 1, 4, 2, 7, 3]) fan.append(photoButton(i));
    canvas.prepend(fan);
    return {
      screen,
      show() { fan.inert = false; fan.classList.add('open'); },
      hide() { fan.inert = true; fan.classList.remove('open'); }
    };
  }
  return {create};
})();
