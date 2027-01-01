// Profile fundraisers stay inside Instagram. This is a local checkout preview,
// independent of the original Story flow that switches out to Safari.
const storyCheckout = (() => {
  const {node, icon, picture} = storyArt;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Browser's leading edge in display points at 60 Hz, from the screen recording.
  const edge = [402,393,362,322,277,235,196,160,130,106,84,66,52,42,33,26,20,16,12,10,8,6,4,4,3,2,2,2,1,1,1,1,1,0];
  const paths = {
    menu: 'M5 7h14M5 12h14M5 17h9',
    share: 'M7 8H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-1M12 14V1m-3.5 3.5L12 1l3.5 3.5',
    reload: 'M12 1l4 4-4 4M16 5h-4a8 8 0 1 0 8 8',
    compass: 'M21.5 12a9.5 9.5 0 1 0-19 0 9.5 9.5 0 0 0 19 0ZM17 7l-3.3 6.7L7 17l3.3-6.7Z'
  };
  const glyph = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;

  function open({host, underlay, amount, logo, visibility, close, done}) {
    const price = '$' + amount.toFixed(2);
    const shade = node('igc-shade');
    const browser = node('igc-browser');
    browser.tabIndex = -1;
    browser.setAttribute('role','dialog');
    browser.setAttribute('aria-label','Instagram in-app browser, demo checkout');
    browser.innerHTML = `
      <div class="igc-toolbar">
        <button type="button" class="igc-glass igc-close" aria-label="Close checkout">${icon('close')}</button>
        <div class="igc-url"><span></span></div>
        <button type="button" class="igc-glass igc-menu" aria-label="Browser options" aria-expanded="false">${glyph('menu')}</button>
      </div>
      <div class="igc-content">
        <div class="igc-page" tabindex="0" aria-label="Checkout details">
          <div class="igc-brand">
            Checkout with
            <svg viewBox="0 0 32 22" aria-hidden="true">
              <path stroke="#0668f7" stroke-width="3.7" d="M16 10C12 4 10.3 2.5 8.4 2.5 5 2.5 2 9.7 2 15.2 2 18 3.5 19.5 5.7 19.5 9.8 19.5 12.6 11 16.7 5.8 18.8 3.2 20.6 2.5 22.6 2.5 27.4 2.5 30 10.6 30 14.6 30 18 28.8 19.5 26.4 19.5 22.2 19.5 19.7 15.2 16 10Z"/>
            </svg><span>Meta</span>
          </div>
          <div class="igc-card igc-info">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path stroke="none" fill="currentColor" fill-rule="evenodd" d="M.5 10a11.5 9.4 0 0 1 23 0v4a11.5 9 0 0 1-23 0Zm2 4.2c2 9 17 9 19 0q-9.5 10.5-19 0ZM12 14c-8.5-4.4-3.4-10 0-6.6 3.4-3.4 8.5 2.2 0 6.6Z"/>
            </svg>
            <div>
              <div class="igc-heading">Everytown for Gun Safety</div>
              <p>Everytown for Gun Safety Support Fund (US 501(c)(3) Nonprofit). Donations may be tax deductible and can be used without restriction regardless of designations made by donors or fundraiser creators.</p>
              <p>Donations go to PayPal Giving Fund to distribute within 45 days. <span>Learn more about payout timelines and when nonprofits may not receive donations</span></p>
            </div>
          </div>
          <div class="igc-card">
            <button type="button" class="igc-row igc-total" aria-expanded="false">
              <span><b>Total: ${price}</b>PayPal Giving Fund benefiting Everytown for Gun Safety Support Fund</span>
              ${icon('down')}
            </button>
            <div class="igc-detail" hidden></div>
          </div>
          <div class="igc-card">
            <button type="button" class="igc-row igc-contact" aria-expanded="false">
              Contact
              <span>Jason Cashdollar<small>jason@example.com</small></span>
              ${icon('down')}
            </button>
            <div class="igc-detail" hidden>This example contact won’t receive an email.</div>
            <button type="button" class="igc-row igc-pay" aria-expanded="false">
              Pay with
              <span>Meta Pay<span class="igc-card-number"><i>VISA</i>Visa •••• 4242</span></span>
              ${icon('down')}
            </button>
            <div class="igc-detail" hidden>This is a demo card. No payment will be made.</div>
          </div>
        </div>
        <div class="igc-footer">
          <button type="button" class="igc-donate">Donate ${price}</button>
          <p class="igc-terms">This demo shows how a donation through PayPal Giving Fund would work. No money will be sent and no personal information will be shared.</p>
        </div>
      </div>
      <div class="igc-controls">
        <div class="igc-glass igc-back">${icon('back')}</div>
        <div class="igc-glass igc-actions">
          ${glyph('share')}
          <button type="button" class="igc-refresh" aria-label="Reload checkout">${glyph('reload')}</button>
          ${glyph('compass')}
        </div>
      </div>
      <div class="igc-options" hidden>
        <button type="button">Reload page ${glyph('reload')}</button>
        <button type="button">Close checkout ${icon('close')}</button>
      </div>`;
    const find = selector => browser.querySelector('.igc-' + selector);
    const content = find('content');
    const page = find('page');
    const options = find('options');
    const menu = find('menu');
    const refresh = find('refresh');
    find('total').prepend(picture(logo));
    find('detail').textContent = 'Donation visibility · ' + (visibility || 'Username only');
    host.append(shade,browser);

    let flight = [], timers = [], closing = false, complete = false;
    function move(out) {
      // An immediate Escape reverses from the current edge, without a jump.
      let visible = 1;
      if (out && flight[0]?.playState === 'running') {
        const width = browser.getBoundingClientRect().width;
        const x = new DOMMatrixReadOnly(getComputedStyle(browser).transform).m41;
        if (width) visible = Math.max(0, 1 - x / width);
      }
      for (const animation of flight) animation.cancel();
      if (reduced.matches) return;
      const progress = edge.map(x => out ? visible*x/402 : 1 - x/402);
      const timing = {duration:out ? 410 * Math.sqrt(visible) : 550, fill:'both'};
      flight = [
        browser.animate(progress.map(p => ({transform:`translateX(${(1-p)*100}%)`})),timing),
        shade.animate(progress.map(p => ({opacity:p})),timing)
      ];
      if (underlay) flight.push(underlay.animate(progress.map(p => ({transform:`translateX(${-30*p}%)`})),timing));
      return flight[0];
    }

    function dismiss() {
      if (closing) return;
      closing = true;
      timers.forEach(clearTimeout);
      browser.inert = true;
      const exit = move(true);
      function finish() {
        flight.forEach(a => a.cancel());
        browser.remove();
        shade.remove();
        if (complete) done();
        else close();
      }
      if (exit) exit.onfinish = finish;
      else finish();
    }

    // Preserve the redirect and progress bar without the recorded network wait.
    function load() {
      timers.forEach(clearTimeout);
      content.hidden = true;
      const url = find('url').firstElementChild;
      url.textContent = 'instagram.com';
      browser.classList.add('igc-loading');
      refresh.innerHTML = icon('close');
      function redirect() { url.textContent = 'checkout.instagram.com'; }
      function ready() {
        timers.forEach(clearTimeout);
        redirect();
        browser.classList.remove('igc-loading');
        content.hidden = false;
        page.scrollTop = 0;
        refresh.innerHTML = glyph('reload');
        refresh.onclick = load;
      }
      if (reduced.matches) return ready();
      refresh.onclick = ready;
      timers = [setTimeout(redirect,390), setTimeout(ready,850)];
    }

    function showMenu(show) {
      options.hidden = !show;
      menu.setAttribute('aria-expanded',show);
      (show ? options.firstElementChild : menu).focus({preventScroll:true});
    }
    menu.onclick = () => showMenu(options.hidden);
    options.firstElementChild.onclick = () => { showMenu(false); load(); };
    options.lastElementChild.onclick = find('close').onclick = dismiss;
    browser.addEventListener('click', e => {
      if (!options.hidden && !menu.contains(e.target) && !options.contains(e.target)) {
        e.stopPropagation();
        showMenu(false);
      }
    },true);
    for (const row of page.querySelectorAll('.igc-row')) {
      row.onclick = () => {
        const detail = row.nextElementSibling;
        detail.hidden = !detail.hidden;
        row.setAttribute('aria-expanded',!detail.hidden);
        if (!detail.hidden) {
          const delta = detail.getBoundingClientRect().bottom - page.getBoundingClientRect().bottom;
          if (delta > 0) page.scrollBy({top:delta,behavior:reduced.matches ? 'instant' : 'smooth'});
        }
      };
    }
    // Touch and trackpad scrolling are native. A mouse drag also scrolls the review.
    page.onpointerdown = e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const top = page.scrollTop;
      page.onpointermove = event => {
        const dy = event.clientY - e.clientY;
        if (!page.hasPointerCapture(e.pointerId) && Math.abs(dy) < 4) return;
        page.setPointerCapture(e.pointerId);
        page.scrollTop = top - dy;
      };
      page.onpointerup = page.onpointercancel = page.onpointerleave = () => { page.onpointermove = null; };
    };

    find('donate').onclick = () => {
      if (complete) return;
      complete = true;
      menu.hidden = refresh.hidden = true;
      content.innerHTML = `
        <div class="igc-thanks" role="status">${icon('check')}
          <b>${price} for Everytown for Gun Safety</b>
          <p>Demo complete. No payment was made.</p>
        </div>
        <div class="igc-footer"><button type="button" class="igc-done">Done</button></div>`;
      find('done').onclick = dismiss;
      find('done').focus({preventScroll:true});
    };

    move(false);
    load();
    browser.focus({preventScroll:true});
    return {back() {
      if (!options.hidden) showMenu(false);
      else dismiss();
      return true;
    }};
  }
  return {open};
})();
