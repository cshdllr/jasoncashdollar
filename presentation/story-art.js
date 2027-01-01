// Visible nonprofit choices and profile artwork from the original demo.
const storyArt = (() => {
  const orgs = [
    {handle: 'marshallproj', name: 'The Marshall Project', src: 'images/ig-fundraisers/story/marshallproj.webp', following: true},
    {handle: 'aspca', name: 'ASPCA', src: 'images/ig-fundraisers/story/aspca.webp', following: true, extra: 'Followed by a friend'},
    {handle: 'americancancersociety', name: 'The American Cancer Society', src: 'images/ig-fundraisers/story/americancancersociety.webp', extra: 'Followed by a friend'},
    {handle: 'stjude', name: 'St. Jude’s Children’s Hospital', src: 'images/ig-fundraisers/story/stjude.webp'},
    {handle: 'alzassociation', name: 'Alzheimer’s Association', src: 'images/ig-fundraisers/story/alzassociation.webp'},
    {handle: 'aclu_nationwide', name: 'ACLU', src: 'images/ig-fundraisers/story/aclu_nationwide.webp', extra: 'Followed by 3 others'},
    {handle: 'wwp', name: 'Wounded Warrior Project', src: 'images/ig-fundraisers/story/wwp.webp'},
    {handle: 'autismspeaks', name: 'Autism Speaks', src: 'images/ig-fundraisers/story/autismspeaks.webp', extra: 'Followed by a friend'},
    {handle: 'humanesociety', name: 'The Humane Society of the US', src: 'images/ig-fundraisers/story/humanesociety.webp', extra: 'Followed by a friend'}
  ];
  const icons = {
    close: 'M4 4l16 16M4 20 20 4',
    back: 'm16 3-9 9 9 9',
    check: 'm3 12 6 6 12-12',
    search: 'M17 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 5 5',
    down: 'm6 9 6 6 6-6',
    next: 'm9 6 6 6-6 6',
    arrow: 'M2 12h19m-7-7 7 7-7 7',
    sticker: 'M9 2h6q7 0 7 7v4q0 2-1.5 3.5l-4 4Q15 22 13 22H9q-7 0-7-7V9q0-7 7-7Zm4 20v-3q0-6 6-6h3M8 9v.7M15 9v.7M7.5 14q2 2.5 5 1.5',
    music: 'M9 18.5V5L21 2v14M9 9l12-3M9 18.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    loop: 'M12 12C8 7 7 7 5.5 7a5 5 0 1 0 0 10C10 17 14 7 18.5 7a5 5 0 1 1 0 10C17 17 16 17 12 12Z',
    bin: 'M3 5h18M9 5V2h6v3M5 5l1 15q.1 2 2 2h8q2 0 2-2l1-15M10 10v7M14 10v7',
    location: 'M21 10q0 5-9 12Q3 15 3 10a9 9 0 1 1 18 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    mention: 'M16 8v6q0 4 4 2c4-4 1-14-8-14A10 10 0 1 0 18 20M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    add: 'M6 15H4a2 2 0 0 1-2-2V4q0-2 2-2h9q2 0 2 2v2M9 8h10q2 0 2 2v9q0 2-2 2H9q-2 0-2-2v-9q0-2 2-2Zm5 3v7m-3.5-3.5h7',
    scissors: 'M5 2l13 15M19 2 6 17M8 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    photo: 'M2 5q0-3 3-3h14q3 0 3 3v14q0 3-3 3H5q-3 0-3-3ZM3 18l5-5 4 4 5-6 5 5M8 7v.8',
    question: 'M3 12a9 9 0 1 1 16 6l1 4-5-1a9 9 0 0 1-12-9ZM9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.2',
    poll: 'M3 5h6M3 12h18M3 19h12',
    link: 'm8 9 4-4a5 5 0 0 1 7 7l-3 3M8 10l-3 3a5 5 0 0 0 7 7l4-4M9 15l6-6',
    hash: 'M10 2 6 22M18 2l-4 20M3 8h19M2 16h18',
    clock: 'M21 12a9 9 0 1 1-9-9m4 1 .2.1m3 2 .1.2m1.5 2 .1.2M12 12l4-5',
    share: 'M2 5q0-1 2-1h17q2 0 1 2l-9 15q-1 1-1.5-.5L9 12 2 6Z M9 12 21 5',
    plus: 'M12 3v18M3 12h18'
  };
  const solid = {
    sparkle: 'M9 0l1.5 5L16 7l-5.5 1.5L9 14 7.3 8.5 2 7l5.3-2ZM18 10l1.5 4.5L24 16l-4.5 1.5L18 22l-1.5-4.5L12 16l4.5-1.5ZM5 14l1.3 3.7L10 19l-3.7 1.3L5 24l-1.3-3.7L0 19l3.7-1.3Z',
    star: 'm12 1 3.2 6.9L23 9l-5.6 5.4 1.4 7.6-6.8-3.6L5.2 22l1.4-7.6L1 9l7.8-1.1Z',
    verified: 'M12 0l3 2.2 3.6-.3 1.2 3.4 3 1.9-.6 3.6L24 14l-2.4 2.6-.6 3.6-3.5.6-2.5 2.8-3.2-1.3-3.3 1.3-2.3-2.8-3.4-.6-.5-3.6L0 14l1.6-3.2L1 7.2l3-1.9 1.3-3.4 3.6.3Z',
    more: 'M6 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    donation: 'M12 3a10 8.5 0 1 1 0 17 10 8.5 0 1 1 0-17Zm0 14c-11-6-4-11 0-8 4-3 11 2 0 8Z'
  };
  function icon(name) {
    let body = solid[name] ? '<path d="' + solid[name] + '" style="fill:currentColor;stroke:none" fill-rule="evenodd"/>' : '<path d="' + icons[name] + '"/>';
    if (name === 'verified') body += '<path stroke="white" stroke-width="2" d="m7 12 3 3 6-6"/>';
    if (name === 'donation') body += '<path d="M2 12v2a10 8 0 1 0 20 0v-2"/>';
    return '<svg aria-hidden="true" viewBox="0 0 24 24">' + body + '</svg>';
  }
  const node = (name, text) => {
    const el = document.createElement('div');
    el.className = name;
    if (text) el.textContent = text;
    return el;
  };

  function button(name, label, action, symbol) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = name;
    el.setAttribute('aria-label', label);
    if (symbol) el.innerHTML = icon(symbol);
    else el.textContent = label;
    el.onclick = action;
    return el;
  }

  function picture(path) {
    const image = new Image();
    image.alt = '';
    image.draggable = false;
    image.src = '../' + path;
    return image;
  }

  return {icon, orgs, node, button, picture};
})();
