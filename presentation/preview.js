// Use the same compositions in the deck, slide rail and speaker window.
// Only the full-size slide needs interactive tiles.
function sideBoard(frame, bindTile) {
  const board = document.createElement('div');
  board.className = 'side-board';
  const title = document.createElement(bindTile ? 'h1' : 'div');
  title.textContent = frame.title || frame.label;
  title.className = 'side-heading';
  const tiles = document.createElement('div');
  tiles.className = 'side-tiles';
  for (const tile of frame.tiles) {
    const card = document.createElement(bindTile ? 'button' : 'div');
    card.dataset.project = tile.slug;
    const artwork = document.createElement('div');
    artwork.className = 'tile-art';
    const image = new Image();
    image.alt = '';
    image.draggable = false;
    image.loading = 'lazy';
    image.src = bindTile ? tile.src : tile.thumbnail;
    artwork.append(image);
    const label = document.createElement('div');
    label.className = 'tile-name';
    label.textContent = tile.title;
    card.append(artwork, label);
    if (bindTile) {
      card.insertAdjacentHTML('beforeend', `<svg aria-hidden="true" viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="14" pathLength="100" transform="rotate(-90 16 16)"/>
        <path d="M10.5 21.5 21.5 10.5M10.5 10.5h11v11"/>
      </svg>`);
      bindTile(card, tile);
    }
    tiles.append(card);
  }
  board.append(title, tiles);
  return board;
}

// The slide rail and the speaker's next-slide view share one lightweight
// representation. Never load a video just to show its thumbnail.
function slidePreview(frame) {
  const preview = document.createElement('span');
  preview.className = 'preview';
  preview.dataset.layout = frame.layout;
  preview.setAttribute('aria-hidden', 'true');

  function text(parent, value) {
    const span = document.createElement('span');
    span.textContent = value;
    parent.append(span);
    return span;
  }

  if (frame.layout === 'cover') {
    text(preview, 'Jason\nCashdollar');
    text(preview, frame.season);
  } else if (frame.layout === 'divider') {
    text(preview, frame.title);
  } else if (frame.layout === 'timeline') {
    for (const [name, year] of frame.jobs) text(text(preview, name), year);
  } else if (frame.layout === 'side-projects') {
    preview.append(sideBoard(frame));
  } else if (frame.layout === 'instagram') {
    preview.append(instagram.preview(frame.position, frame.revealed));
  } else if (frame.layout === 'story') {
    preview.append(story.preview());
  } else if (frame.layout === 'propel') {
    preview.append(propel.preview(frame.key, frame.position));
  } else {
    if (frame.caption) {
      const caption = text(preview, frame.title);
      text(caption, frame.caption);
    }
    const art = document.createElement('span');
    art.className = 'preview-art';
    for (const src of frame.images) {
      const image = new Image();
      image.alt = '';
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
      image.src = src;
      if (frame.layout === 'shelf') image.onerror = () => image.replaceWith(document.createElement('i'));
      art.append(image);
    }
    preview.append(art);
  }
  return preview;
}
