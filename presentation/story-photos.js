const storyPhotos = (() => {
  const photos = [
    ['images/ig-fundraisers/home/photos/sledding.webp', 'Family selfie on a green sled in the snow'],
    ['images/ig-fundraisers/home/photos/forest.webp', 'Child standing on a tree stump in the forest', true],
    ['images/ig-fundraisers/home/photos/creek.webp', 'Two children crossing a creek on a log', true],
    ['images/ig-fundraisers/home/photos/finish-line.webp', 'Running hand in hand toward the finish line'],
    ['images/ig-fundraisers/home/photos/trail.webp', 'Two runners on a mountain trail at dawn'],
    ['images/ig-fundraisers/home/photos/mountains.webp', 'A trail runner high above a mountain valley']
  ];
  const paths = {
    grid: 'M2 6h20M5 12h14M8 18h8',
    library: 'M7 8h13q2 0 2 2v10q0 2-2 2H7q-2 0-2-2V10q0-2 2-2ZM2 17V5q0-2 2-2h14M6 18l4-4 3 3 4-5 5 5M10 11.5h.1',
    albums: 'M4 10h16q2 0 2 2v8q0 2-2 2H4q-2 0-2-2v-8q0-2 2-2ZM4 6.6h16M6 3h12',
    heart: 'M12 21C8 18 2 13 2 8.5 2 3 9 1 12 6c3-5 10-3 10 2.5C22 13 16 18 12 21Z',
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5'
  };
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;

  function create({canvas}) {
    const screen = document.createElement('div');
    screen.className = 'story-photos sp-screen';
    screen.setAttribute('role','group');
    screen.setAttribute('aria-label','Photos');
    screen.innerHTML = `
      <div class="sp-library">
        <div class="sp-header">
          <div><h1>Library</h1><span aria-live="polite"></span></div>
          <button class="sp-density" aria-label="Compact grid" aria-pressed="false">${icon('grid')}</button>
          <button class="sp-select">Select</button>
        </div>
        <div class="sp-albums" hidden>
          <button>Family</button><button>Running</button><button>Favorites</button>
        </div>
        <div class="sp-grid"></div>
        <div class="sp-tools">
          <div class="sp-tabs sp-glass">
            <button aria-pressed="true">${icon('library')}Library</button>
            <button aria-pressed="false">${icon('albums')}Collections</button>
          </div>
          <button class="sp-search sp-glass" aria-label="Search photos">${icon('search')}</button>
        </div>
        <div class="sp-query sp-glass" hidden>
          ${icon('search')}<input type="search" placeholder="Search photos" aria-label="Search photos"><button>Done</button>
        </div>
        <button class="sp-favorite sp-glass" hidden>${icon('heart')}<span></span></button>
      </div>
      <div class="sp-detail" role="dialog" aria-modal="true" tabindex="-1" hidden
           aria-description="Swipe or use the left and right arrows to browse. Swipe down or press Escape to return to the library.">
        <div class="sp-shade"></div><div class="sp-track"></div>
      </div>`;
    const find = selector => screen.querySelector(selector);
    const grid = find('.sp-grid');
    const tabs = screen.querySelectorAll('.sp-tabs button');
    const albums = [...screen.querySelectorAll('.sp-albums button')];
    const query = find('.sp-query');
    const input = find('input');
    const favorite = find('.sp-favorite');
    const favorites = new Set();
    const chosen = new Set();
    let album = -1;
    let selecting = false;

    function photoButton(index) {
      const [src,description,portrait] = photos[index];
      const button = document.createElement('button');
      const image = new Image();
      image.width = 1280;
      image.height = portrait ? 1707 : 960;
      image.src = '../' + src;
      image.alt = description;
      image.draggable = false;
      button.append(image);
      button.onclick = event => {
        event.stopPropagation();
        // A desktop print may be outside the current album or search.
        if (thumbs[index].hidden) {
          album = -1;
          input.value = '';
          query.hidden = true;
          find('.sp-tools').hidden = selecting;
          filter();
        }
        if (selecting) {
          if (chosen.has(index)) chosen.delete(index);
          else chosen.add(index);
          filter();
          return;
        }
        viewer.open(index);
      };
      return button;
    }
    const thumbs = photos.map((_,i) => photoButton(i));
    const empty = document.createElement('div');
    empty.className = 'sp-empty';
    grid.append(...thumbs,empty);
    const viewer = storyPhotoViewer(find('.sp-library'),find('.sp-detail'),thumbs);

    function filter() {
      const term = input.value.trim().toLowerCase();
      let count = 0;
      thumbs.forEach((button,i) => {
        const included = album < 0 || (album === 0 ? i < 4 : album === 1 ? i >= 3 : favorites.has(i));
        button.hidden = !included || !photos[i][1].toLowerCase().includes(term);
        if (!button.hidden) count++;
        if (selecting) button.setAttribute('aria-pressed', chosen.has(i));
        else button.removeAttribute('aria-pressed');
        button.classList.toggle('starred',favorites.has(i));
      });
      find('h1').textContent = album < 0 ? 'Library' : 'Collections';
      find('.sp-header span').textContent = selecting ? chosen.size + ' Selected' : count + (count === 1 ? ' Item' : ' Items');
      empty.hidden = !!count;
      empty.textContent = term ? 'No photos found' : 'Select photos in Library to add favorites.';
      tabs.forEach((tab,i) => tab.setAttribute('aria-pressed', (album < 0) === (i === 0)));
      find('.sp-albums').hidden = album < 0;
      albums.forEach((button,i) => button.setAttribute('aria-pressed',album === i));
      favorite.disabled = !chosen.size;
      favorite.querySelector('span').textContent = chosen.size && [...chosen].every(i => favorites.has(i))
        ? 'Remove from Favorites' : 'Add to Favorites';
    }

    function search(active) {
      query.hidden = !active;
      find('.sp-tools').hidden = active;
      input.value = '';
      filter();
      (active ? input : find('.sp-search')).focus({preventScroll:true});
    }
    function selection(active) {
      selecting = active;
      chosen.clear();
      if (!active) input.value = '';
      query.hidden = true;
      find('.sp-select').textContent = active ? 'Cancel' : 'Select';
      favorite.hidden = !active;
      find('.sp-tools').hidden = active;
      filter();
    }
    tabs.forEach((tab,i) => tab.onclick = () => {
      album = i ? 0 : -1;
      input.value = '';
      filter();
    });
    albums.forEach((tab,i) => tab.onclick = () => {
      album = i;
      chosen.clear();
      filter();
    });
    find('.sp-density').onclick = event => {
      event.currentTarget.setAttribute('aria-pressed', grid.classList.toggle('compact'));
    };
    find('.sp-select').onclick = () => selection(!selecting);
    favorite.onclick = () => {
      const remove = [...chosen].every(i => favorites.has(i));
      for (const i of chosen) {
        if (remove) favorites.delete(i);
        else favorites.add(i);
      }
      selection(false);
    };
    find('.sp-search').onclick = () => search(true);
    input.oninput = filter;
    input.onkeydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); search(false); }
      if (e.key === 'Enter') input.blur();
    };
    find('.sp-query button').onclick = () => search(false);
    filter();

    // The desktop prints sit behind the moving phone and open the same viewer.
    const fan = document.createElement('div');
    fan.className = 'story-photo-fan';
    fan.inert = true;
    for (const i of [0,1,3,4,2,5]) fan.append(photoButton(i));
    canvas.prepend(fan);
    return {
      screen,
      key(e) {
        if (viewer.key(e)) return true;
        if (e.key !== 'Escape') return false;
        if (selecting) selection(false);
        else if (!query.hidden) search(false);
        else return false;
        return true;
      },
      show() { fan.inert = false; fan.classList.add('open'); },
      hide() { fan.inert = true; fan.classList.remove('open'); }
    };
  }
  return {create};
})();
