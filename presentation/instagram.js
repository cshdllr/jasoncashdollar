// Figma Slides 10–22. A cue is one presenter action, even when it
// starts a sequence of several animations.
const instagram = (() => {
  const frames = [
    {kind: 'title', label: 'Nonprofit Fundraisers'},
    {kind: 'compare', label: 'Stories vs. Posts', cues: [
      'Stories', 'Advantages of Stories', 'Drawbacks of Stories',
      'Posts', 'Advantages of Posts', 'Drawbacks of Posts'
    ]},
    {kind: 'explore', label: 'Explorations · Fundraiser card', cues: ['Show the fundraiser card'],
      overlay: 'images/ig-fundraisers/ig-fundraiser.webp', rect: [1181, 292, 396, 496],
      alt: 'ACLU fundraiser with a photo, progress, description, and Donate button'},
    {kind: 'explore', label: 'Explorations · Sticker concepts',
      overlay: 'images/ig-fundraisers/ig-concepts.webp', rect: [1180, 245, 400, 600],
      alt: 'Five St. Jude sticker concepts showing different donation and progress treatments'},
    {kind: 'explore', label: 'Explorations · Donation sticker',
      overlay: 'images/ig-fundraisers/ig-sticker.webp', rect: [1182, 389, 394, 253],
      alt: 'A single purple Help support ACLU sticker'},
    {kind: 'stack', label: 'Sticker color options'},
    {kind: 'anatomy', label: 'Donation sticker anatomy',
      cues: ['Default title, Donate CTA, profile name, and username']},
    {kind: 'video', label: 'Creating a fundraiser',
      poster: 'images/ig-fundraisers/ig-video-1-poster.jpg'},
    {kind: 'video', label: 'Viewing a fundraiser',
      poster: 'images/ig-fundraisers/ig-video-2-poster.jpg'},
    {kind: 'checkout', label: 'Donation checkout'},
    {kind: 'photo', label: 'Introducing donation stickers at F8'},
    {kind: 'video', label: 'Fundraiser page',
      poster: 'images/ig-fundraisers/ig-video-3-poster.jpg'},
    {kind: 'reflections', label: 'Reflections'}
  ];

  function slides(project) {
    return frames.map((frame, position) => ({
      ...frame, position, item: frame.poster && project.items.find(item => item.poster === frame.poster)
    }));
  }

  function element(className, text) {
    const el = document.createElement('div');
    el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function artwork(src, alt) {
    const img = new Image();
    img.src = '../' + src;
    img.alt = alt;
    img.draggable = false;
    return img;
  }

  // Keep artwork in design coordinates, including the transparent padding
  // around each sticker. The phone and its overlays scale as a single unit.
  function place(node, x, y, width, height, parentWidth = 1920, parentHeight = 1080) {
    node.style.left = x / parentWidth * 100 + '%';
    node.style.top = y / parentHeight * 100 + '%';
    node.style.width = width / parentWidth * 100 + '%';
    node.style.height = height / parentHeight * 100 + '%';
    return node;
  }

  function build(node, number, motion, delay = 0) {
    node.dataset.step = number;
    node.dataset.motion = motion;
    if (delay) node.style.setProperty('--delay', delay);
    return node;
  }

  function comparison(canvas) {
    const feed = artwork('images/ig-fundraisers/ig-feed.webp', 'Instagram feed with Stories above a photo post');
    feed.className = 'ig-feed';
    canvas.append(feed);
    function column(name, first, pros, cons) {
      const group = element('ig-column ig-' + name.toLowerCase());
      const heading = element('ig-line', name);
      group.append(build(heading, first, first === 1 ? 'right' : 'left'));
      for (const [i, points] of [pros, cons].entries()) {
        const list = element('ig-list ' + (i ? 'ig-cons' : 'ig-pros'));
        list.setAttribute('role', 'list');
        list.setAttribute('aria-label', i ? 'Drawbacks' : 'Advantages');
        for (const point of points) {
          const row = element('ig-row', point);
          row.setAttribute('role', 'listitem');
          list.append(row);
        }
        group.append(build(list, first + 1 + i, 'up'));
      }
      canvas.append(group);
    }
    column('Stories', 1, ['Lower barrier', 'Newer features', 'Rapid growth'],
      ['Ephemeral', 'Unshareable', 'Lightweight']);
    column('Posts', 4, ['Permanent', 'Shareable'],
      ['No new features', 'Less flexible creation', 'One and done']);
  }

  function exploration(canvas, frame) {
    const phone = element('ig-phone');
    const story = artwork('images/ig-fundraisers/ig-story.webp', 'Instagram Story of a march');
    const overlay = artwork(frame.overlay, frame.alt);
    const [x, y, w, h] = frame.rect;
    place(overlay, x - 1136, y - 50, w, h, 487, 980);
    if (frame.cues) build(overlay, 1, 'fade');
    phone.append(story, overlay);
    canvas.append(element('ig-caption', 'Explorations'), phone);
  }

  function stickers(canvas, kind, previous) {
    const stack = kind === 'stack';
    const pack = element('ig-pack');
    const transition = (stack && previous === 'anatomy') || (!stack && previous === 'stack');
    if (transition) pack.classList.add('ig-transform');
    if (stack || transition) {
      const behind = element('ig-variants');
      behind.setAttribute('aria-hidden', !stack);
      for (const [color, src, x, y] of [
        ['Black', 'images/ig-fundraisers/ig-variant-black.webp', 811, 615],
        ['Pink', 'images/ig-fundraisers/ig-variant-pink.webp', 760, 505],
        ['Green', 'images/ig-fundraisers/ig-variant-green.webp', 709, 394],
        ['Orange', 'images/ig-fundraisers/ig-variant-orange.webp', 658, 284]
      ]) {
        behind.append(place(artwork(src, color + ' sticker'), x - 50, y - 90, 602, 432));
      }
      pack.append(behind);
    }
    const purple = artwork('images/ig-fundraisers/ig-purple.webp', 'Help support ACLU. Donations go to aclu_nationwide. Donate.');
    purple.className = 'ig-featured';
    pack.append(purple);
    canvas.append(pack);
    if (!stack) {
      for (const [i, text] of ['Default title', 'Donate CTA', 'Profile name', 'Username'].entries()) {
        const label = element('ig-line ig-callout', text);
        label.dataset.order = i;
        canvas.append(build(label, 1, i < 2 ? 'right' : 'left', i));
      }
    }
  }

  function compose(frame, count, preview, previous) {
    const canvas = element('ig-canvas');
    canvas.dataset.kind = frame.kind;
    switch (frame.kind) {
      case 'title':
        canvas.append(element('ig-title', 'Nonprofit\nFundraisers'));
        break;
      case 'compare':
        comparison(canvas);
        break;
      case 'explore':
        exploration(canvas, frame);
        break;
      case 'stack':
      case 'anatomy':
        stickers(canvas, frame.kind, previous);
        break;
      case 'video': {
        const demo = preview ? artwork(frame.poster, '') : renderVideo(frame.item, frame.label);
        demo.className = 'ig-demo';
        canvas.append(element('ig-caption', frame.label), demo);
        break;
      }
      case 'checkout': {
        const checkout = artwork('images/ig-fundraisers/ig-checkout.webp', 'Checkout for a $50 donation to The Trevor Project');
        checkout.className = 'ig-phone';
        canvas.append(element('ig-caption', frame.label), checkout);
        break;
      }
      case 'photo': {
        const launch = artwork('images/ig-fundraisers/ig-f8-zuckerberg.jpg', 'Donation stickers announced onstage at F8');
        launch.className = 'ig-launch';
        canvas.append(launch);
        break;
      }
      case 'reflections': {
        const lines = element('ig-reflections');
        for (const line of ['A higher level of craft', 'Over-communication is key in complex team structures',
          'Build relationships with the people you work with']) lines.append(element('ig-thought', line));
        canvas.append(element('ig-caption', frame.label), lines);
        break;
      }
    }
    reveal(canvas, frame, count, false);
    return canvas;
  }

  function reveal(root, frame, count, forward) {
    if (!frame.cues) return;
    for (const layer of root.querySelectorAll('[data-step]')) {
      const index = Number(layer.dataset.step);
      layer.hidden = index > count;
      layer.classList.toggle('ig-enter', forward && index === count);
    }
  }

  function render(stage, frame, count, previous) {
    stage.append(compose(frame, count, false, previous?.kind));
    // Prepare the next composition during the talk. Use its poster only,
    // so decoding a future demo never competes with the current video.
    if (frame.position + 1 < frames.length) {
      for (const image of preview(frame.position + 1).querySelectorAll('img')) {
        image.decode().catch(() => {});
      }
    }
  }

  // The rail shows the completed composition. The speaker view passes
  // the exact build number for its upcoming preview.
  function preview(position, count = Infinity) {
    return compose(frames[position], count, true);
  }
  return {slides, render, reveal, preview};
})();
