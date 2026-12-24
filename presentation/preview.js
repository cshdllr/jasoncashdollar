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
