// Profile fundraiser flow. Everything, including the processing fee, is simulated.
const storyDonation = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dollars = cents => '$' + (cents / 100).toFixed(2);
  const spinner = '<span class="igd-spinner" aria-hidden="true">' +
    Array.from({length:8}, (_, i) => `<i style="--tick:${i}"></i>`).join('') + '</span>';

  function open({host, close, checkout, describe}) {
    const overlay = document.createElement('div');
    overlay.className = 'igd-overlay';
    overlay.innerHTML = `
      <div class="igd-panel" role="dialog" aria-modal="true" aria-label="Donate" tabindex="-1">
        <button class="igd-grip" type="button" aria-label="Close donation sheet"></button>
        <h2 class="igd-title" aria-hidden="true">Donate</h2>
        <h2 class="igd-title igd-privacy-title" aria-hidden="true">Donation visibility</h2>
        <button class="igd-back" type="button" aria-label="Back to donation amount" inert>${storyArt.icon('back')}</button>
        <div class="igd-loading">${spinner}</div>
        <div class="igd-amount-page">
          <label class="igd-field">Donation amount (USD)
            <input class="igd-amount" type="text" inputmode="decimal" enterkeyhint="done"
              autocomplete="off" maxlength="10" value="5">
          </label>
          <button class="igd-fee" type="button" role="checkbox" aria-checked="false">
            <span>Cover the donation processing fees
              <small>A payment processing fee will be deducted from your donation. Add <span class="igd-fee-value"></span> to your donation to cover the fee.</small>
            </span>
            <span class="igd-check">${storyArt.icon('check')}</span>
          </button>
          <button class="igd-open-visibility" type="button">
            Donation visibility <small></small>${storyArt.icon('next')}
          </button>
          <div class="igd-footer">
            <button class="igd-continue" type="button"><span>Continue</span>${spinner}</button>
          </div>
        </div>
        <div class="igd-privacy-page" inert>
          <p>Choose who can see your donations. If you choose to have your information shown, only the fundraiser organizer, your followers and the nonprofit will be able to see your username. If you only want the fundraiser organizer and the nonprofit to see your donations, choose Hidden.</p>
          <div class="igd-choices" role="radiogroup" aria-label="Donation visibility">
            <label class="igd-choice">
              <span>Hidden<small>Only cshdllr and everytown will see that you donated</small></span>
              <input type="radio" name="visibility" value="Hidden">
            </label>
            <label class="igd-choice">
              <span>Username only<small>cshdllr donated</small></span>
              <input type="radio" name="visibility" value="Username only" checked>
            </label>
            <label class="igd-choice">
              <span>Username and amount<small>cshdllr donated <span class="igd-preview"></span></small></span>
              <input type="radio" name="visibility" value="Username and amount">
            </label>
          </div>
        </div>
      </div>`;
    const find = selector => overlay.querySelector('.igd-' + selector);
    const panel = find('panel');
    const amount = find('amount');
    const fees = find('fee');
    const visibility = find('open-visibility');
    const next = find('continue');
    const previous = find('back');
    let cents, fee, choice, privacy = false, leaving = false, drag, timer;

    function refresh() {
      const value = amount.value.trim().replace(',', '.');
      cents = /^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(value) ? Math.round(Number(value) * 100) : 0;
      // The recording shows a 60¢ fee on a $5 donation. Model other amounts locally.
      fee = cents ? Math.round(cents * .06) + 30 : 0;
      next.disabled = !cents;
      amount.setAttribute('aria-invalid', String(!cents));
      find('fee-value').textContent = dollars(fee);
      find('preview').textContent = dollars(cents);
      choice = find('choice input:checked').value;
      visibility.querySelector('small').textContent = choice;
    }
    amount.oninput = refresh;
    amount.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); amount.blur(); }
    };
    fees.onclick = () => fees.setAttribute('aria-checked', fees.getAttribute('aria-checked') !== 'true');
    find('choices').onchange = refresh;
    refresh();

    function setPrivacy(show) {
      if (leaving) return;
      privacy = show;
      panel.classList.toggle('igd-private', show);
      panel.setAttribute('aria-label', show ? 'Donation visibility' : 'Donate');
      find('amount-page').inert = show;
      find('privacy-page').inert = previous.inert = !show;
      (show ? previous : visibility).focus({preventScroll:true});
      describe(show ? 'visibility' : 'profileAmount');
    }
    visibility.onclick = () => setPrivacy(true);
    previous.onclick = () => setPrivacy(false);

    function reveal(initial = false) {
      leaving = false;
      overlay.hidden = overlay.inert = false;
      panel.focus({preventScroll:true});
      next.removeAttribute('aria-busy');
      describe('profileAmount');
      if (reduced.matches) return;
      // First reveal the spinner at 318 pt, then expand to the 423 pt amount sheet.
      const offsets = initial ? [423,315,208,146,118,106,105,77,41,17,6,1,0] : [423,280,154,75,31,10,0];
      panel.animate(offsets.map(y => ({transform:`translateY(${100*y/494}%)`})),
        {duration:initial ? 400 : 200});
      overlay.animate([{backgroundColor:'transparent'}, {backgroundColor:'rgba(0,0,0,.52)'}],
        {duration:200, easing:'ease-out'});
      if (initial) {
        find('loading').animate([{visibility:'visible'},{visibility:'visible'}], {duration:210});
        find('amount-page').animate([{visibility:'hidden'},{visibility:'hidden'}], {duration:210});
      }
    }
    function dismiss(proceed = false) {
      if (leaving) return;
      clearTimeout(timer);
      leaving = true;
      overlay.inert = true;
      function finish() {
        if (proceed) {
          overlay.hidden = true;
          const total = cents + (fees.getAttribute('aria-checked') === 'true' ? fee : 0);
          checkout(total / 100, choice, cents / 100);
        } else {
          overlay.remove();
          close();
        }
      }
      if (reduced.matches) return finish();
      const opts = {duration:200, easing:'cubic-bezier(.23,.04,.26,1)'};
      overlay.animate({backgroundColor:'transparent'},opts);
      panel.animate({transform:'translateY(100%)'},opts).onfinish = finish;
    }
    next.onclick = () => {
      if (!cents || leaving || next.hasAttribute('aria-busy')) return;
      next.setAttribute('aria-busy','true');
      find('amount-page').inert = true;
      timer = setTimeout(() => dismiss(true), reduced.matches ? 0 : 600);
    };
    overlay.onclick = e => { if (e.target === overlay) dismiss(); };
    find('grip').onclick = () => dismiss();
    panel.onpointerdown = e => {
      if (!e.isPrimary || e.button || e.target.closest('input, .igd-field') || leaving) return;
      drag = {id:e.pointerId, start:e.clientY, time:e.timeStamp, y:0};
    };
    panel.onpointermove = e => {
      if (e.pointerId !== drag?.id) return;
      const y = Math.max(0, e.clientY - drag.start);
      if (!drag.y && y < 5) return;
      panel.setPointerCapture(e.pointerId);
      drag.y = y;
      panel.style.transform = `translateY(${y}px)`;
      overlay.style.backgroundColor = `rgba(0,0,0,${.52 * Math.max(0,1-y/panel.clientHeight)})`;
    };
    panel.onpointerup = panel.onpointercancel = panel.onlostpointercapture = e => {
      if (e.pointerId !== drag?.id) return;
      const {y,time} = drag;
      drag = null;
      if (!y) return;
      if (e.type === 'pointerup' && (y > panel.clientHeight * .22 || y / (e.timeStamp-time) > .65)) {
        return dismiss();
      }
      if (!reduced.matches) {
        panel.animate([{transform:panel.style.transform},{transform:'none'}],{duration:245,easing:'ease-out'});
        overlay.animate([{backgroundColor:overlay.style.backgroundColor},{backgroundColor:'rgba(0,0,0,.52)'}],{duration:245});
      }
      panel.style.transform = overlay.style.backgroundColor = '';
    };

    host.append(overlay);
    reveal(true);
    return {
      back() {
        if (privacy) setPrivacy(false);
        else dismiss();
        return true;
      },
      resume() {
        find('amount-page').inert = false;
        reveal();
      }
    };
  }
  return {open};
})();
