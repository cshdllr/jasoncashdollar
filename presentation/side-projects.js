// Each pair is a one-based frame number from the project's existing share links
// and the caption for that view. Keep the other frames in the strip and index.
const sideSelections = [
  {slug: 'pixelmon', views: [
    [1, 'A tiny RPG about getting buy-in at work'],
    [2, 'Explore the village and win over everyone from the designers to the CEO.']
  ]},
  {slug: 'color-research', views: [
    [2, 'Mix two swatches and name the color you discover.'],
    [3, 'One shared collection for all 16,777,216 hex colors']
  ]},
  {slug: 'days', art: 2, views: [
    [1, 'What would you do for your thousandth day with your dog?'],
    [2, 'Track the dates you care about in days, hours, or seconds.']
  ]},
  {slug: 'glance', art: 2, views: [
    [1, 'A browser extension for inspecting design details'],
    [2, 'Point at an element to see its type, spacing, and colors.']
  ]},
  {slug: 'numbercrunch', views: [
    [2, 'Everyone starts with the same numbers. Each move changes the board.'],
    [3, 'See how your score compares with everyone else’s.']
  ]},
  {slug: 'slimeballbench', views: [
    [1, 'Two AI models face off in a live game of slime soccer.']
  ]},
  {slug: 'chrono', image: 'images/previews/side-chrono.jpg', views: [
    [1, 'A daily challenge to put six historical events in order']
  ]},
  {slug: 'onemillionrockpaperscissors', image: 'images/previews/side-rps.jpg', views: [
    [1, 'A multiplayer game of rock, paper, scissors on one shared board']
  ]}
];

function setupSideProjects() {
  const sideGrid = byId('side-projects');
  const sideOverview = slides[sideGridIndex];
  // The grid occupies one step in the main deck. Any frame outside the
  // selected highlights remains reachable by link or thumbnail and returns here.
  let after = sideGridIndex + 1;
  while (slides[after]?.side) {
    slides[after].next = slides[after].prev = sideGridIndex;
    after++;
  }
  sideOverview.next = after % slides.length;
  slides[sideOverview.next].prev = sideGridIndex;

  for (const {slug, views, art = 1, image} of sideSelections) {
    const first = slides.findIndex(slide => slide.project?.slug === slug);
    if (first < 0) continue;
    const {project} = slides[first];
    const path = views.filter(([position]) => project.items[position - 1])
      .map(([position, detail]) => ({index: first + position - 1, detail}));
    if (!path.length) continue;
    path.forEach(({index, detail}, i) => {
      slides[index].detail = detail;
      slides[index].prev = path[i - 1]?.index ?? sideGridIndex;
      slides[index].next = path[i + 1]?.index ?? sideGridIndex;
    });
    const item = project.items[art - 1] || project.items[0];
    sideOverview.tiles.push({
      slug, index: path[0].index, title: projectCaption(slides[first]).title,
      src: asset(image || item.viewerSrc || item.poster || item.src),
      thumbnail: asset(image || item.thumbnail)
    });
  }

  let pendingTile;
  let hoverTimer;
  let keyboardTile;
  function cancelTileHover() {
    clearTimeout(hoverTimer);
    pendingTile?.classList.remove('holding');
    pendingTile = null;
  }

  function openTile(button, index, keyboard) {
    cancelTileHover();
    keyboardTile = keyboard ? button : null;
    show(index);
    if (keyboard) main.focus({preventScroll: true});
  }

  // Only arm on real mouse movement. Showing the grid underneath a stationary
  // pointer (especially on return from a detail) must never open a project.
  function bindSideTile(button, tile) {
    button.onclick = event => openTile(button, tile.index, event.detail === 0);
    button.onpointermove = event => {
      if (event.pointerType !== 'mouse' || event.buttons || pendingTile === button) return;
      cancelTileHover();
      pendingTile = button;
      button.classList.add('holding');
      hoverTimer = setTimeout(() => {
        if (current === sideGridIndex && button.matches(':hover') && !document.hidden &&
            !main.inert && !document.querySelector('dialog[open]')) openTile(button, tile.index, false);
        else cancelTileHover();
      }, 850);
    };
    button.onpointerleave = button.onpointerdown = button.onpointercancel = cancelTileHover;
  }

  sideGrid.append(sideBoard(sideOverview, bindSideTile));
  window.addEventListener('blur', cancelTileHover);
  document.addEventListener('keydown', cancelTileHover, true);
  window.addEventListener('slidechange', () => {
    cancelTileHover();
    if (current === sideGridIndex && keyboardTile) keyboardTile.focus({preventScroll: true});
    if (!slides[current].side) keyboardTile = null;
  });
}
