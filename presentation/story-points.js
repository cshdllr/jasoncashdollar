const storyPoints = (() => {
  // Each point belongs to a moment in the prototype, independent of the
  // presentation's slide order. Returning to a screen restores its point.
  const defaults = {
    feed: 'Posts lasted longer, but we chose Stories because people were already talking about causes there.',
    profile: 'Stories disappear after a day. A link in the bio gives people a place to find the fundraiser again.',
    fundraiser: 'The cover and profile photo show who’s asking. The organization’s name and posts help people check where their money will go.',
    profileAmount: 'A $5 starting amount makes a small gift feel welcome. People can change it or cover the processing fee.',
    visibility: 'Sharing your name and sharing how much you gave are separate decisions. You can support a cause without announcing the amount.',
    profileCheckout: 'The browser opens inside Instagram. People can check the recipient and total, then close it to return to the fundraiser.',
    picker: 'We wanted a fundraiser to start with a photo someone already had a reason to share.',
    editor: 'Our first card showed the goal, progress and donors. It covered too much of the photo.',
    tray: 'A sticker fit alongside polls and questions. People already knew how to add one to a Story.',
    funds: 'People could find a nonprofit the same way they’d find a friend on Instagram, by name or username.',
    placed: 'A Donate button alone didn’t say who would get the money. We kept the nonprofit’s username above it.',
    placement: 'A movable sticker let people decide which part of their photo needed to stay in view.',
    customize: 'A default headline made it easy to get started. People could rewrite it to say why they cared.',
    colors: 'Five colors helped the sticker fit different photos. The nonprofit and Donate button stayed in place.',
    share: 'We kept the usual Story audiences so people could choose how public to make their appeal.',
    also: 'The Story was ready to go. Sharing it to another audience was optional, so it came after the main decision.',
    posted: 'A fundraiser looked like any other Story in the feed. Friends saw the cause when they opened it.',
    view: 'Friends could reach checkout in one tap, while the Story that inspired them was still fresh.',
    amount: 'A few common amounts made giving quick. Other left room for a gift of any size.',
    checkout: 'Before giving, donors could confirm the nonprofit, the amount and who could see their gift.'
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const editors = new WeakMap();
  const storageKey = key => 'presentation.story.instagram.' + key;
  const points = {...defaults};
  let persistent = true;
  try {
    for (const key of Object.keys(points)) {
      points[key] = localStorage.getItem(storageKey(key)) ?? defaults[key];
    }
  } catch { persistent = false; }

  function create(canvas) {
    const context = document.createElement('div');
    context.className = 'story-context';
    context.innerHTML = `
      <div class="story-context-left"><span>Instagram</span><h1>Donation sticker</h1></div>
      <div class="story-copy">
        <p class="story-context-right" aria-live="polite" aria-atomic="true"></p>
        <div class="story-point-tools" hidden>
          <span role="status"></span>
          <button class="story-point-reset" title="Restore this talking point">Reset</button>
          <button class="story-point-copy" title="Copy all talking points">Copy all</button>
          <button class="story-point-done">Done</button>
        </div>
      </div>`;
    canvas.prepend(context);
    const copy = context.querySelector('p');
    const title = context.querySelector('h1');
    const actions = context.querySelector('.story-point-tools');
    const status = actions.querySelector('span');
    const reset = actions.querySelector('.story-point-reset');
    const toggle = document.getElementById('edit-points');
    let point, fade, original;
    // Reserve enough room below the phone for longer custom copy on portrait screens.
    new ResizeObserver(([entry]) => {
      canvas.style.setProperty('--point-height', Math.ceil(entry.contentRect.height) + 'px');
      context.classList.toggle('scrollable', copy.scrollHeight > copy.clientHeight);
    }).observe(copy);

    function updateStatus() {
      status.textContent = persistent ? 'Saved locally' : 'This tab only';
      reset.disabled = points[point] === defaults[point];
    }

    function save(text) {
      points[point] = text;
      try {
        if (text === defaults[point]) localStorage.removeItem(storageKey(point));
        else localStorage.setItem(storageKey(point), text);
      } catch { persistent = false; }
      updateStatus();
    }

    function setEditing(enabled) {
      if (enabled === context.classList.contains('editing')) return;
      copy.blur();
      context.classList.toggle('editing', enabled);
      actions.hidden = !enabled;
      copy.setAttribute('aria-live', enabled ? 'off' : 'polite');
      if (enabled) {
        copy.contentEditable = 'plaintext-only';
        copy.setAttribute('role', 'textbox');
        copy.setAttribute('aria-label', 'Talking point');
        copy.setAttribute('aria-multiline', 'true');
        updateStatus();
      } else {
        for (const attribute of ['contenteditable', 'role', 'aria-label', 'aria-multiline']) {
          copy.removeAttribute(attribute);
        }
      }
    }
    editors.set(canvas, setEditing);
    copy.onfocus = () => { original = points[point]; };
    copy.oninput = () => save(copy.textContent ? copy.innerText : '');
    copy.onblur = () => { copy.textContent = points[point]; };
    copy.onkeydown = event => {
      if (event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        copy.textContent = original;
        save(original);
        copy.blur();
      } else if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        copy.blur();
      }
    };
    reset.onclick = () => {
      copy.textContent = defaults[point];
      save(defaults[point]);
      copy.focus();
    };
    actions.querySelector('.story-point-copy').onclick = async () => {
      const text = JSON.stringify(points, null, 2);
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = 'Copied';
      } catch {
        window.prompt('Copy all talking points', text);
      }
    };
    actions.querySelector('.story-point-done').onclick = () => toggle.click();

    function describe(key) {
      if (!Object.hasOwn(points, key) || key === point) return;
      copy.blur();
      point = key;
      updateStatus();
      // Disable editing while the previous point fades away. This keeps an
      // interrupted transition from applying an edit to the wrong screen.
      const opacity = Number(getComputedStyle(copy).opacity);
      fade?.cancel();
      function replace() {
        title.textContent = ['profile','fundraiser','profileAmount','visibility','profileCheckout'].includes(key)
          ? 'Profile fundraiser' : 'Donation sticker';
        copy.textContent = points[key];
        copy.scrollTop = 0;
        context.inert = !context.classList.contains('open');
      }
      if (reduced.matches || !context.classList.contains('open')) return replace();
      function reveal(from) {
        replace();
        fade = copy.animate([{opacity:from},{opacity:1}], {duration:300,easing:'ease-out'});
      }
      if (points[key] === copy.textContent) return reveal(opacity);
      context.inert = true;
      const outgoing = copy.animate([{opacity},{opacity:0}], {duration:155 * opacity,easing:'ease-in',fill:'forwards'});
      fade = outgoing;
      outgoing.onfinish = () => {
        if (fade !== outgoing) return;
        outgoing.cancel();
        reveal(0);
      };
    }

    function describeEditor(mode, hasSticker) {
      if (mode === 'editor' && hasSticker) return describe('placed');
      if (!hasSticker && (mode === 'view' || mode === 'share')) return describe('editor');
      describe(mode);
    }

    function show() {
      context.inert = false;
      context.classList.add('open');
    }
    function hide() {
      copy.blur();
      context.inert = true;
      context.classList.remove('open');
    }
    describe('feed');
    setEditing(toggle.getAttribute('aria-pressed') === 'true');
    return {show, hide, describe, describeEditor};
  }

  function edit(canvas, enabled) { editors.get(canvas)?.(enabled); }
  return {create, edit};
})();
