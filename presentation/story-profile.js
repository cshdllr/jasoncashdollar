// The profile is one of the feed's tabs. Its header and grid scroll independently
// of Home so switching back to it doesn't lose the current row.
const storyProfile = (() => {
  const {node, icon} = storyArt;
  const svg = content => '<svg viewBox="0 0 24 24" aria-hidden="true">' + content + '</svg>';
  const lock = svg('<rect x="5" y="9" width="14" height="13" rx="3"/><path d="M7.5 9V6a4.5 4.5 0 0 1 9 0v3"/>');
  const menu = svg('<path d="M3 5h18M3 12h18M3 19h18"/>');
  const threads = svg('<path d="M20 8C19 3.7 16 2 12 2 6 2 3.5 6.2 3.5 12S6.4 22 12 22c9.5 0 11.5-11 1.2-11-6.2 0-6.1 6.2-1.9 6.2 3.1 0 4.1-2.5 4.1-6C15.4 6.1 10.6 5.4 8.5 8"/>');
  const discover = svg('<circle cx="15" cy="7.5" r="3.5"/><path d="M1 11h6M4 8v6m4 4c2-5 12-5 14 0q1 2-7 2t-7-2Z"/>');
  const donation = svg('<ellipse cx="12" cy="9.7" rx="10.4" ry="8.2"/><path d="M1.6 9.7V14a10.4 8.2 0 0 0 20.8 0V9.7"/><path fill="currentColor" stroke="none" d="M12 14.5Q6.4 11 6.4 8.4C6.4 5.2 10.2 4.5 12 6.8c1.8-2.3 5.6-1.6 5.6 1.6Q17.6 11 12 14.5Z"/>');
  const grid = svg([1,9,17].map(y => [3,9.7,16.4].map(x =>
    `<rect x="${x}" y="${y}" width="4.6" height="6" rx=".95"/>`).join('')).join(''));
  const tagged = svg('<path d="M8 4q1 0 2-1.5t2-1.2q1.1 0 2 1.2Q15 4 16 4h1q5 0 5 5v8q0 5-5 5H7q-5 0-5-5V9q0-5 5-5ZM5 21q7-8 14 0"/><circle cx="12" cy="10.5" r="3.5"/>');
  const album = svg('<rect fill="currentColor" stroke="none" x="1.5" y="1.5" width="17" height="17" rx="5"/><path d="M8.5 21.5H15q6.5 0 6.5-6.5V8.5"/>');

  // Local portfolio photos stand in for private posts. The running artboards
  // contain a route at the left, so frame only the photograph on the right.
  const posts = [
    ['images/viewer/running-7.webp', 'Running a road race', 'race'],
    ['images/ig-fundraisers/home/photos/creek.webp', 'Crossing the creek'],
    ['images/ig-fundraisers/home/photos/sledding.webp', 'Family sledding', 'sledding'],
    ['images/ig-fundraisers/home/photos/mountains.webp', 'Mountain trail'],
    ['images/ig-fundraisers/home/photos/forest.webp', 'In the forest'],
    ['images/ig-fundraisers/home/photos/finish-line.webp', 'Running to the finish'],
    ['images/ig-fundraisers/home/photos/trail.webp', 'Trail at sunset'],
    ['images/viewer/running-2.webp', 'Boston Marathon medal', 'medal'],
    ['images/jason2.jpg', 'Snowy portrait']
  ];
  const tabs = [
    ['Posts', grid, [0,1,2,3,4,5,6,7,8]],
    ['Reels', storyFeed.icon('reels'), [5,6,1]],
    ['Tagged', tagged, [2,0,5]]
  ];

  function create({openFundraiser,openStory,viewStory}) {
    const profile = node('igp-profile');
    profile.setAttribute('role','group');
    profile.setAttribute('aria-label','Jason Cashdollar’s profile');
    profile.innerHTML = `
      <div class="igp-header">
        <button class="igp-create" aria-label="Create a story">${icon('plus')}</button>
        <div class="igp-account">${lock}cshdllr${icon('down')}</div>
        ${menu}
      </div>
      <div class="igp-bio">
        <div class="igp-summary">
          <div class="igp-portrait">
            <button class="igp-avatar" aria-label="Your story"><span>
              <img src="../images/ig-fundraisers/story/profile.webp" alt="">
            </span></button>
            <button class="igp-add" aria-label="Add to your story">${icon('plus')}</button>
          </div>
          <div class="igp-details">
            <strong>Jason Cashdollar</strong>
            <div class="igp-stats">
              <div><strong>612</strong>posts</div>
              <div><strong>786</strong>followers</div>
              <div><strong>547</strong>following</div>
            </div>
          </div>
        </div>
        <p>New York Times bestselling reader</p>
        <div class="igp-links">
          <span>${threads}cshdllr</span>
          <button class="igp-fundraiser">${donation}<span>Everytown for Gun Safety</span></button>
        </div>
        <div class="igp-actions">
          <span>Edit profile</span><span>Share profile</span><span>${discover}</span>
        </div>
      </div>
      <div class="igp-highlights">
        <button class="igp-new" aria-label="New story"><span>${icon('plus')}</span>New</button>
        <div><span class="igp-covid"><img src="../images/ig-fundraisers/home/photos/finish-line.webp" alt=""><b>We raised<br>$1,235</b></span>COVID-26.2</div>
        <div><span class="igp-tnf"><img src="../images/viewer/running-5.webp" alt=""></span>TNF50</div>
        <div><span class="igp-vanity"><b>Time for a vanity license</b>Plate Drop<small>🚙</small></span>Vanity</div>
      </div>
      <div class="igp-tabs" role="group" aria-label="Profile views">
        ${tabs.map(([name,symbol]) => `<button aria-label="${name}">${symbol}</button>`).join('')}
      </div>
      <div class="igp-grid"></div>`;
    const find = selector => profile.querySelector(selector);
    profile.onpointerdown = e => {
      if (e.pointerType !== 'mouse' || e.button || e.target.closest('button')) return;
      const origin = profile.scrollTop + e.clientY;
      profile.setPointerCapture(e.pointerId);
      profile.onpointermove = move => { profile.scrollTop = origin - move.clientY; };
      profile.onlostpointercapture = () => { profile.onpointermove = null; };
    };
    find('.igp-create').onclick = find('.igp-add').onclick = find('.igp-new').onclick = openStory;
    find('.igp-avatar').onclick = viewStory;
    find('.igp-fundraiser').onclick = openFundraiser;
    const bar = find('.igp-tabs');
    const tiles = find('.igp-grid');
    const buttons = Array.from(bar.children);
    function select(index) {
      bar.style.setProperty('--igp-tab', index);
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
      tiles.innerHTML = tabs[index][2].map(i => {
        const [path, alt, crop] = posts[i];
        const badge = index === 1 ? tabs[1][1] : [1,3,4,5].includes(i) ? album : '';
        return `<div class="igp-tile"><img src="../${path}" class="${crop ? 'igp-' + crop : ''}" alt="${alt}" loading="lazy">${badge}</div>`;
      }).join('');
    }
    buttons.forEach((button,i) => { button.onclick = () => select(i); });
    select(0);
    return profile;
  }

  return {create};
})();
