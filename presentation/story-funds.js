// The original donation sticker opened a dark, searchable nonprofit list.
window.storyFunds = (() => {
  function node(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function button(className, label, action, icon) {
    const el = node('button', className);
    el.type = 'button';
    el.setAttribute('aria-label', label);
    if (icon) el.innerHTML = storyArt.icon(icon);
    el.onclick = action;
    return el;
  }

  function profile(org) {
    const image = new Image();
    image.src = '../' + org.src;
    image.alt = '';
    image.draggable = false;
    const handle = node('strong', 'sf-handle', org.handle);
    handle.insertAdjacentHTML('beforeend', storyArt.icon('verified'));
    const info = node('span', 'sf-info');
    info.append(handle, node('span', 'sf-name', [org.name, org.extra].filter(Boolean).join(' · ')));
    return [image, info];
  }

  function pick(app, onSelect, onBack) {
    const panel = node('div', 'sf-picker');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Choose a nonprofit');
    panel.tabIndex = -1;
    const content = node('div', 'sf-content');
    const handle = button('sf-grip', 'Dismiss nonprofit picker', back);
    const search = node('div', 'sf-search');
    const field = node('label', 'sf-field');
    field.innerHTML = storyArt.icon('search');
    const input = node('input', 'sf-input');
    input.placeholder = 'Search nonprofits';
    input.setAttribute('aria-label', input.placeholder);
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.enterKeyHint = 'search';
    const clear = button('sf-clear', 'Clear search', () => {
      input.value = '';
      input.dispatchEvent(new Event('input', {bubbles: true}));
      input.focus({preventScroll: true});
    }, 'close');
    clear.onpointerdown = event => event.preventDefault();
    const cancel = button('sf-cancel', 'Cancel', back);
    cancel.textContent = 'Cancel';
    const results = node('div', 'sf-results');
    const intro = node('p', 'sf-intro',
      'All nonprofits are reviewed by Instagram and receive 100% of the money you raise.');
    field.append(input, clear);
    search.append(field, cancel);
    content.append(handle, search, results);
    panel.append(content);
    app.append(panel);

    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let closing = false;
    function close(done) {
      if (closing) return;
      closing = true;
      panel.inert = true;
      function finish() {
        if (!panel.isConnected) return;
        panel.remove();
        done();
      }
      if (reduce.matches) return finish();
      const exit = panel.animate([{transform: 'translateY(100%)'}],
        {duration: 170, easing: 'ease-in', fill: 'forwards'});
      exit.onfinish = finish;
    }
    function back() { close(onBack); }
    function choose(org) { close(() => onSelect(org)); }
    panel.onkeydown = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      back();
    };
    panel.onpointerdown = event => {
      // Keep Escape available even after clicking the list background.
      if (!event.target.closest('button, label')) panel.focus({preventScroll: true});
    };

    function details(org, from) {
      const shade = node('div', 'sf-shade');
      const sheet = node('div', 'sf-details');
      const add = button('sf-add', 'Add donation sticker', () => choose(org));
      add.textContent = 'Add donation sticker';
      const dismiss = button('sf-dismiss', 'Close details', hide, 'close');
      function hide() {
        shade.remove();
        content.inert = false;
        from.focus({preventScroll: true});
      }
      shade.onclick = event => { if (event.target === shade) hide(); };
      sheet.append(...profile(org), add, dismiss);
      shade.append(sheet);
      content.inert = true;
      panel.append(shade);
      add.focus({preventScroll: true});
    }

    function row(org) {
      const row = node('div', 'sf-row');
      const select = button('sf-select', org.name + ' (@' + org.handle + ')', () => choose(org));
      select.append(...profile(org));
      const more = button('sf-more', 'About ' + org.name, () => details(org, more), 'more');
      row.append(select, more);
      return row;
    }

    const groups = [
      ['Following', storyArt.orgs.filter(org => org.following)],
      ['Popular', storyArt.orgs.filter(org => !org.following)]
    ];
    function update() {
      const query = input.value.trim().toLowerCase().replace(/^@/, '');
      clear.hidden = !input.value;
      results.replaceChildren();
      if (!query) results.append(intro);
      for (const [label, orgs] of groups) {
        const matches = orgs.filter(org => (org.handle + ' ' + org.name).toLowerCase().includes(query));
        if (!matches.length) continue;
        if (!query) results.append(node('div', 'sf-category', label));
        results.append(...matches.map(row));
      }
      if (!results.childElementCount) {
        const empty = node('p', 'sf-empty', 'No nonprofits found');
        empty.setAttribute('role', 'status');
        results.append(empty);
      }
      results.scrollTop = 0;
    }

    function submit() {
      const matches = results.querySelectorAll('.sf-select');
      if (matches.length === 1) matches[0].click();
      else panel.focus({preventScroll: true});
    }
    const keyboard = storyType.keyboard(input, {light: true, action: 'Search', onEnter: submit});
    if (keyboard) {
      keyboard.hidden = true;
      content.append(keyboard);
      input.onfocus = () => { keyboard.hidden = false; };
      input.onblur = () => { keyboard.hidden = true; };
    }
    input.onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        submit();
      }
    };
    input.oninput = update;
    update();
    panel.focus({preventScroll: true});

    // A mouse drag scrolls without selecting the row at the end of the drag.
    // Wheel events and touch scrolling stay native.
    results.onpointerdown = event => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      // Hiding the keyboard on mouse-down could move a scrolled row out
      // from under the pointer before its click is dispatched.
      if (document.activeElement === input && event.target.closest('button')) event.preventDefault();
      const initial = results.scrollTop;
      results.onpointermove = move => {
        if (move.pointerId !== event.pointerId || !move.buttons) return;
        const delta = event.clientY - move.clientY;
        if (Math.abs(delta) < 5 && !results.hasPointerCapture(event.pointerId)) return;
        results.setPointerCapture(event.pointerId);
        results.scrollTop = initial + delta;
      };
    };
    results.onpointerup = results.onpointercancel = results.onpointerleave = () => { results.onpointermove = null; };

    // Drag the handle to return to the sticker tray.
    handle.onpointerdown = event => {
      if (event.button !== 0) return;
      const top = event.clientY;
      const height = panel.getBoundingClientRect().height;
      let offset = 0;
      handle.onclick = back;
      handle.setPointerCapture(event.pointerId);
      handle.onpointermove = move => {
        offset = Math.max(0, (move.clientY - top) / height);
        panel.style.transform = 'translateY(' + offset * 100 + '%)';
      };
      handle.onlostpointercapture = () => {
        handle.onpointermove = null;
        if (offset > .1) return back();
        if (!reduce.matches && offset) panel.animate([
          {transform: panel.style.transform}, {transform: 'none'}
        ], {duration: 160, easing: 'ease-out'});
        panel.style.transform = '';
        // A short drag can also synthesize a click on the captured button.
        if (offset > .005) handle.onclick = event => { if (!event.detail) back(); };
      };
    };
  }

  return {pick};
})();
