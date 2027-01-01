// The feed leads into the Story composer. Presentation content stays outside the phone.
const storyFeed = (() => {
  const profile = 'images/ig-fundraisers/story/profile.webp';
  const trail = 'images/viewer/running-1.webp';
  const accounts = [
    ['aclu_nationwide', 'images/ig-fundraisers/story/aclu_nationwide.webp'],
    ['stjude', 'images/ig-fundraisers/story/stjude.webp'],
    ['instagram', 'images/ig-fundraisers/home/instagram.jpg']
  ];
  const wordmark = `<svg class="story-feed-word" aria-hidden="true" viewBox="4 3 172 40">
    <path fill="currentColor" stroke="none" fill-rule="evenodd" d="
      M5.1 5.2 9.5 3.8V31.9H5.1Z
      M13 11.8H17.15V14C18.45 12.25 20.3 11.2 22.9 11.2 27.45 11.2 30.3 14.35 30.3 19.1V26.65Q30.3 28.25 31.2 28.25C32.4 28.25 34.95 22 38.15 11.5H42.7C44.1 16.25 50.8 20.05 50.8 25.25 50.8 29.45 47.55 32.25 43.1 32.25 40.9 32.25 39.2 31.8 37.45 30.7L39.45 27.55Q41.05 28.8 43.05 28.8C45.3 28.8 46.7 27.35 46.7 25.45 46.7 22.65 42.35 19.5 40.6 16.6 36.65 28.3 35.2 32.25 30.6 32.25 27.8 32.25 26.15 30.55 26.15 27.45V19.9C26.15 16.65 24.45 14.95 21.85 14.95 19.1 14.95 17.15 17 17.15 20.15V31.9H13Z
      M53.65 6.75 57.8 5.55V11.8H62.6V15.4H57.8V25.45C57.8 28.1 59.6 29 62.3 27.8L63.8 31C63 31.7 61.1 32.15 59.65 32.15 55.6 32.15 53.65 29.95 53.65 26V15.4H49.5V11.8H53.65Z
      M79.75 11.8H83.9V31.9H79.75V30.15C78 31.55 75.95 32.25 73.55 32.25 67.95 32.25 63.75 27.95 63.75 21.75 63.75 15.55 67.95 11.2 73.55 11.2 75.95 11.2 78 11.95 79.75 13.75Z
      M73.8 14.95C70.25 14.95 67.9 17.8 67.9 21.75S70.25 28.65 73.8 28.65 79.75 25.75 79.75 21.75 77.35 14.95 73.8 14.95Z
      M102.6 11.8H106.75V32.35C106.75 38.3 103.55 41.95 98.15 41.95 94.25 41.95 91.45 39.9 91.45 36.4Q91.45 34.05 94.35 32.05C89.7 31.15 86.55 27.2 86.55 21.75 86.55 15.55 90.8 11.2 96.3 11.2 98.7 11.2 100.9 11.95 102.6 13.75Z
      M96.65 14.95C93.1 14.95 90.7 17.8 90.7 21.75S93.1 28.65 96.65 28.65 102.55 25.75 102.55 21.75 100.2 14.95 96.65 14.95Z
      M102.6 30.2C98.6 32.2 95.55 33.9 95.55 36.05 95.55 37.45 96.6 38.15 98.15 38.15 101.1 38.15 102.6 36.25 102.6 32.55Z
      M108.9 11.8H118.8L121.15 15.1C117.8 18.6 116.1 21.85 116.1 24.65 116.1 27.15 117.85 28.65 120.1 28.65 121.9 28.65 123.15 27.85 123.8 26.6Q122.9 24.3 122.9 21.75C122.9 15.55 127.15 11.2 132.7 11.2 135.05 11.2 137.25 11.95 138.95 13.75V11.8H143.1V31.9H138.95V30.15C137.2 31.55 135.15 32.25 132.75 32.25 129.95 32.25 127.5 31.2 125.65 29.35Q123.3 32.25 119.7 32.25C115.05 32.25 112 29.25 112 24.85Q112 20.1 115.9 15.4H108.9Z
      M133 14.95C129.45 14.95 127.1 17.8 127.1 21.75S129.45 28.65 133 28.65 138.95 25.75 138.95 21.75 136.55 14.95 133 14.95Z
      M146.5 11.8H150.65V13.95Q152.6 11.2 156 11.2C158.9 11.2 160.7 12.25 162 14.3 163.65 12.2 165.65 11.2 168.25 11.2 172.45 11.2 175.05 14.15 175.05 18.95V31.9H170.9V19.65C170.9 16.65 169.6 14.95 167.15 14.95 164.55 14.95 162.85 16.8 162.85 19.9V31.9H158.7V19.65C158.7 16.65 157.35 14.95 154.9 14.95 152.3 14.95 150.65 16.8 150.65 19.9V31.9H146.5Z"/>
  </svg>`;
  const glyphs = {
    heart: 'M12 21C7 17 2 14 2 8.6c0-6 7.2-7.7 10-2.4C15-.1 22 2.9 22 8.6 22 14 17 17 12 21Z',
    menu: 'M3 8h18M3 16h12',
    outline: 'M2 11.6Q2 10 3.4 8.7l6.5-6a3.1 3.1 0 0 1 4.2 0l6.5 6Q22 10 22 11.6v8.5q0 1.9-1.9 1.9h-3.6q-1.4 0-1.4-1.5v-6a3.1 3.1 0 1 0-6.2 0v6Q8.9 22 7.4 22H3.9Q2 22 2 20.1Z',
    home: 'M2 11.4c0-1 .4-1.9 1.2-2.6l6.7-6.1a3.1 3.1 0 0 1 4.2 0l6.7 6.1c.8.7 1.2 1.6 1.2 2.6v8.3a2.3 2.3 0 0 1-2.3 2.3h-3.8v-7a3.9 3.9 0 0 0-7.8 0v7H4.3A2.3 2.3 0 0 1 2 19.7Z',
    reels: 'M10.2 1.5h3.6q6.7 0 6.7 6.7v7.6q0 6.7-6.7 6.7h-3.6q-6.7 0-6.7-6.7V8.2q0-6.7 6.7-6.7ZM8.7 9.4c0-1.3 1.3-2 2.4-1.4l4.6 2.6c1.1.6 1.1 2.2 0 2.8L11.1 16c-1.1.6-2.4-.1-2.4-1.4Z',
    search: 'M18.8 10.4a8.4 8.4 0 1 1-16.8 0 8.4 8.4 0 1 1 16.8 0Zm-2.5 5.9 5.9 5.9',
    send: 'M3.8 3.5h16.3c2 0 2.6 1.6 1.6 3L12 20.1c-1.1 1.6-2.8 1.1-3.3-.8L7.4 13 2.3 7C1.2 5.6 2 3.5 3.8 3.5ZM7.4 13l8-5',
    comment: 'M21 21l-5.5-1.1A9.3 9.3 0 1 1 20 15Z',
    save: 'M4 19.4V5.6Q4 3 6.6 3h10.8Q20 3 20 5.6v13.8q0 2.8-2.3.9L12 15l-5.7 5.3Q4 22.2 4 19.4Z'
  };
  function icon(name) {
    return glyphs[name]
      ? `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${glyphs[name]}"/></svg>`
      : storyArt.icon(name);
  }
  const photo = src => `<img alt="" src="../${src}" draggable="false">`;

  function create({openStory,viewStory,viewExample,openFundraiser,onTab}) {
    const feed = document.createElement('div');
    feed.className = 'story-feed';
    feed.innerHTML = `
      <div class="story-feed-scroll">
        <div class="story-feed-head">
          <button class="story-feed-create" aria-label="Create a story">${icon('plus')}</button>
          <i>${wordmark}</i>
          <i class="story-feed-notice">${icon('heart')}</i>
        </div>
        <div class="story-feed-stories">
          <div class="story-feed-own">
            <button class="story-feed-self" aria-label="Your story">
              <span>${photo(profile)}</span>Your story
            </button>
            <button class="story-feed-add" aria-label="Add to your story">${icon('plus')}</button>
          </div>
          <button class="story-feed-example" aria-label="Watch ASPCA story">
            <span>${photo('images/ig-fundraisers/story/kitten.webp')}</span><b>aspca</b>
          </button>
          ${accounts.map(([name, src]) =>
            `<div><span>${photo(src)}</span><b>${name}</b></div>`).join('')}
        </div>
        <article class="story-feed-post">
          <div class="story-feed-meta">
            <div class="story-feed-author">${photo(profile)}<span><strong>cshdllr</strong>Four Pass Loop, Colorado</span></div>
            ${icon('menu')}
          </div>
          <div class="story-feed-photo">
            <img src="../${trail}" alt="Trail runners heading down to an alpine lake on the Four Pass Loop" draggable="false">
            ${icon('heart')}
          </div>
          <div class="story-feed-actions">
            <button aria-label="Like post" aria-pressed="false" data-feed="like">${icon('heart')}</button>
            <i>${icon('comment')}</i>
            <i>${icon('send')}</i>
            <button aria-label="Save post" aria-pressed="false" data-feed="save">${icon('save')}</button>
          </div>
          <p class="story-feed-likes">Liked by <strong>you</strong> and <strong>others</strong></p>
          <p class="story-feed-copy"><strong>cshdllr</strong> One of the most beautiful runs I’ve ever done.</p>
          <p class="story-feed-time">8 hours ago</p>
        </article>
      </div>
      <div class="story-feed-nav" role="navigation" aria-label="Instagram">
        <span class="story-tab-pill" aria-hidden="true"></span>
        <button aria-label="Home" aria-current="page">${icon('home')}</button>
        <i role="img" aria-label="Reels">${icon('reels')}</i>
        <i class="story-feed-notice">${icon('send')}</i>
        <i>${icon('search')}</i>
        <button class="story-tab-profile story-feed-notice" aria-label="Profile">${photo(profile)}</button>
      </div>`;
    const find = selector => feed.querySelector(selector);
    const self = find('.story-feed-self');
    const scroll = find('.story-feed-scroll');
    const stories = find('.story-feed-stories');
    find('.story-feed-create').onclick = find('.story-feed-add').onclick = openStory;
    const nav = find('.story-feed-nav');
    const home = nav.querySelector('button');
    const portrait = find('.story-tab-profile');
    const pill = find('.story-tab-pill');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    // Centers measured at 60 Hz. The page swaps on release while the pill
    // overshoots the new tab, then settles independently of the glass bar.
    const centers = [61,68,89,120,155,190,222,249,272,291,306,318,329,335,340,344,345,346,346,344,342,340,339,338,337,336];
    const widths = [372,372,372,372,368,366,364,362,362,360,358];
    let profilePage, travel, spring;
    feed.dataset.tab = 'feed';
    function selectTab(personal) {
      const tab = personal ? 'profile' : 'feed';
      if (tab === feed.dataset.tab) {
        (personal ? profilePage : scroll).scrollTo({top:0,behavior:reduced.matches ? 'instant' : 'smooth'});
        return;
      }
      if (!profilePage) {
        profilePage = storyProfile.create({openFundraiser,openStory,viewStory:() => self.onclick()});
        nav.before(profilePage);
      }
      const bar = nav.getBoundingClientRect();
      const from = (pill.getBoundingClientRect().left - bar.left) * 358 / bar.width - 5;
      travel?.cancel();
      spring?.cancel();
      feed.dataset.tab = tab;
      scroll.hidden = personal;
      profilePage.hidden = !personal;
      home.innerHTML = icon(personal ? 'outline' : 'home');
      portrait.classList.remove('story-feed-notice');
      (personal ? home : portrait).removeAttribute('aria-current');
      (personal ? portrait : home).setAttribute('aria-current','page');
      onTab(tab);
      if (reduced.matches) return;
      const end = personal ? 270.4 : 0;
      travel = pill.animate(centers.map((x,i) => {
        // Undo bar scaling so the pill follows the measured screen coordinates.
        const local = 201 + (x - 201) * 358 / (widths[i] || 358);
        const shift = from + (end - from) * (local - 65.8) / 270.4;
        return {transform:'translateX(' + shift * 100 / 77.6 + '%)'};
      }), {duration:417});
      spring = nav.animate({scale:widths.map(w => w / 358)}, {duration:167});
    }
    home.onclick = () => selectTab(false);
    portrait.onclick = () => selectTab(true);
    feed.back = () => {
      if (feed.dataset.tab !== 'profile') return false;
      selectTab(false);
      home.focus({preventScroll:true});
      return true;
    };
    self.onclick = () => feed.dataset.story && viewStory ? viewStory() : openStory();
    find('.story-feed-example').onclick = viewExample;
    feed.setStory = (state, closeFriends = false) => {
      if (state === 'uploading') {
        scroll.scrollTo(0,0);
        stories.scrollTo(0,0);
      }
      feed.dataset.story = state;
      self.classList.toggle('close-friends', !!state && closeFriends);
      self.setAttribute('aria-description', state ? 'View story · ' + state : 'Create a story');
    };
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
      image.querySelector('svg').animate([
        {opacity:0, scale:reduced.matches ? 1 : .55},
        {opacity:1, scale:reduced.matches ? 1 : 1.1, offset:.22},
        {opacity:1, scale:1, offset:.65},
        {opacity:0, scale:1}
      ], {duration:620, easing:'ease-out'});
    };
    return feed;
  }
  return {create,icon};
})();
