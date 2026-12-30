// The feed leads into the Story composer. Presentation content stays outside the phone.
const storyFeed = (() => {
  const profile = 'images/ig-fundraisers/story/profile.webp';
  const trail = 'images/viewer/running-1.webp';
  const accounts = [
    ['aspca', 'images/ig-fundraisers/story/kitten.webp'],
    ['aclu_nationwide', 'images/ig-fundraisers/story/aclu_nationwide.webp'],
    ['stjude', 'images/ig-fundraisers/story/stjude.webp'],
    ['instagram', 'images/ig-fundraisers/home/instagram.jpg']
  ];
  const wordmark = `<svg class="story-feed-word" aria-hidden="true" viewBox="0 0 148 34">
    <path stroke-linecap="butt" d="M2 1v24M8.5 8v17m0-10c0-9 11.5-9 11.5-1v7q0 3 2.1 3c3 0 6-10 8-16 1 4 7 6 7 11 0 4-4 6-8 4.5M43 2v16q0 6 6 5M38 9h12M66.5 8v17M86 8v17c0 9-12 9-12 3M121 8v17m0-10c0-9 11.8-9 11.8-1v11m0-10c0-9 11.8-9 11.8-1v11"/>
    <ellipse cx="59.5" cy="16.6" rx="7" ry="7.6"/><ellipse cx="79" cy="16.6" rx="7" ry="7.6"/>
    <path d="M91 9h7c-3 3-4 5-4 8 0 9 8 9 9 0M116 9v15"/>
    <ellipse cx="109.4" cy="16.6" rx="6.6" ry="7.6"/>
  </svg>`;
  const glyphs = {
    heart: 'M12 21C7 17 2 14 2 8.6c0-6 7.2-7.7 10-2.4C15-.1 22 2.9 22 8.6 22 14 17 17 12 21Z',
    menu: 'M5 12h.01M12 12h.01M19 12h.01',
    home: 'M2 11q0-1 .9-2L10 2.3q2-1.9 4 0L21 9q1 1 1 2v9q0 2-2 2h-5v-7a3 3 0 0 0-6 0v7H4q-2 0-2-2Z',
    reels: 'M4 8Q4 2 10 2H14Q20 2 20 8V16Q20 22 14 22H10Q4 22 4 16Zm6 1q0-1.7 1.4-.9L16 11q1.5 1 0 2l-4.6 2.9Q10 16.7 10 15Z',
    send: 'M3.8 3.5h16.3c2 0 2.6 1.6 1.6 3L12 20.1c-1.1 1.6-2.8 1.1-3.3-.8L7.4 13 2.3 7C1.2 5.6 2 3.5 3.8 3.5ZM7.4 13l8-5',
    comment: 'M21 21l-5.5-1.1A9.3 9.3 0 1 1 20 15Z',
    save: 'M5 3h14v18l-7-5-7 5Z'
  };
  function icon(name) {
    return glyphs[name]
      ? `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${glyphs[name]}"/></svg>`
      : storyArt.icon(name);
  }
  const photo = src => `<img alt="" src="../${src}" draggable="false">`;

  function create({openStory}) {
    const feed = document.createElement('div');
    feed.className = 'story-feed';
    feed.innerHTML = `
      <div class="story-feed-scroll">
        <div class="story-feed-head">
          <button class="story-feed-create" aria-label="Create a story">${icon('plus')}</button>
          <i>${wordmark}${icon('down')}</i>
          <i class="story-feed-notice">${icon('heart')}</i>
        </div>
        <div class="story-feed-stories">
          <button class="story-feed-self" aria-label="Your story">
            <span>${photo(profile)}<i>${icon('plus')}</i></span>Your story
          </button>
          ${accounts.map(([name, src]) =>
            `<div><span>${photo(src)}</span><b>${name}</b></div>`).join('')}
        </div>
        <article class="story-feed-post">
          <div class="story-feed-meta">
            <div class="story-feed-author">${photo(profile)}<span><strong>cshdllr</strong>Four Pass Loop, Colorado</span></div>
            ${icon('menu')}
          </div>
          <div class="story-feed-photo sp-crop">
            <img src="../${trail}" alt="Trail runners heading down to an alpine lake on the Four Pass Loop" draggable="false">
            ${icon('heart')}
          </div>
          <div class="story-feed-actions">
            <button aria-label="Like post" aria-pressed="false" data-feed="like">${icon('heart')}</button>
            <i>${icon('comment')}</i>
            <i>${icon('send')}</i>
            <button aria-label="Save post" aria-pressed="false" data-feed="save">${icon('save')}</button>
          </div>
          <p class="story-feed-copy"><strong>cshdllr</strong> One of the most beautiful runs I’ve ever done.</p>
        </article>
      </div>
      <div class="story-feed-nav">
        <button aria-label="Home">${icon('home')}</button>
        <i>${icon('reels')}</i>
        <i class="story-feed-notice">${icon('send')}</i>
        <i>${icon('search')}</i>
        <i class="story-feed-notice">${photo(profile)}</i>
      </div>`;
    const find = selector => feed.querySelector(selector);
    find('.story-feed-create').onclick = find('.story-feed-self').onclick = openStory;
    find('.story-feed-nav button').onclick = () => find('.story-feed-scroll').scrollTo(0,0);
    for (const button of feed.querySelectorAll('[aria-pressed]')) {
      button.onclick = () => button.setAttribute('aria-pressed', button.getAttribute('aria-pressed') !== 'true');
    }

    // A double tap always likes the post, even if it was liked already.
    const image = find('.story-feed-photo');
    let lastTap = -Infinity;
    image.onclick = event => {
      const doubleTap = event.timeStamp - lastTap < 350;
      lastTap = doubleTap ? -Infinity : event.timeStamp;
      if (!doubleTap) return;
      find('[data-feed=like]').setAttribute('aria-pressed','true');
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      image.querySelector('svg').animate([
        {opacity:0, scale:reduced ? 1 : .55},
        {opacity:1, scale:reduced ? 1 : 1.1, offset:.22},
        {opacity:1, scale:1, offset:.65},
        {opacity:0, scale:1}
      ], {duration:620, easing:'ease-out'});
    };
    return feed;
  }
  return {create};
})();
