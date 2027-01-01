// A local walkthrough of the Story donation flow. No account or payment data.
const storyGiving = (() => {
  const {icon} = storyArt;
  const bios = {
    marshallproj: 'Nonprofit journalism about the criminal justice system in the United States.',
    aspca: 'Helping animals in need and working to prevent cruelty to animals.',
    americancancersociety: 'Supporting people with cancer and their families through research and patient services.',
    stjude: 'Helping children with cancer and other life-threatening diseases through research and treatment.',
    alzassociation: 'Advancing research and providing care and support for people affected by dementia.',
    aclu_nationwide: 'Defending the civil rights and liberties of people across the United States.',
    wwp: 'Connecting injured veterans and their families with programs and support.',
    autismspeaks: 'Providing resources for people with autism and their families.',
    humanesociety: 'Protecting animals from cruelty and helping them find safe places to live.',
    trevorproject: 'The world’s largest suicide prevention and crisis intervention organization for LGBTQ youth.'
  };

  function node(name, text, tag = 'div') {
    const el = document.createElement(tag);
    el.className = 'sg-' + name;
    if (text) el.textContent = text;
    return el;
  }

  function button(name, label, action, symbol) {
    const el = node(name, label, 'button');
    el.type = 'button';
    if (symbol) {
      el.setAttribute('aria-label', label);
      el.innerHTML = icon(symbol);
    }
    el.onclick = () => action();
    return el;
  }

  function profile(org) {
    const row = node('profile');
    const logo = new Image();
    logo.src = '../' + org.src;
    logo.alt = '';
    logo.draggable = false;
    const info = node('org');
    info.append(node('handle', org.handle), node('name', org.name));
    row.append(logo, info);
    return row;
  }

  function sheet({org, amount = 10, close, proceed}) {
    const overlay = node('sheet');
    const panel = node('panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Choose a donation amount');
    const grip = button('grip', '', close);
    grip.setAttribute('aria-label', 'Close donation sheet');
    const bio = org.description || bios[org.handle] || 'Show your support for ' + org.name + ' with a donation.';
    const following = org.extra || (org.following ? 'Following' : 'Nonprofit organization');
    const amounts = node('amounts');
    const footnote = node('destination', '100% of your donation goes to ');
    footnote.append(node('account', org.handle, 'strong'));
    const next = button('primary', 'Continue', () => proceed(value));
    const presets = [5, 10, 20];
    let value = amount || 10;
    let custom = !presets.includes(value);
    const pad = node('pad');
    const display = node('value', '', 'output');
    pad.append(display);

    function refresh() {
      Array.from(amounts.children).forEach((option, index) => {
        option.setAttribute('aria-pressed', custom ? index === presets.length : presets[index] === value);
      });
      pad.hidden = !custom;
      display.textContent = '$' + value;
      next.disabled = !value;
    }
    for (const n of presets) {
      amounts.append(button('amount', '$' + n, () => {
        value = n;
        custom = false;
        refresh();
      }));
    }
    amounts.append(button('amount', 'Other', () => {
      if (!custom) value = 0;
      custom = true;
      refresh();
    }));
    // Only whole-dollar amounts can be entered on the simulated keypad.
    for (const key of ['1','2','3','4','5','6','7','8','9','Clear','0','⌫']) {
      const digit = button('digit', key, () => {
        if (key === 'Clear') value = 0;
        else if (key === '⌫') value = Math.floor(value / 10);
        else if (value < 1000) value = value * 10 + Number(key);
        refresh();
      });
      if (key === '⌫') digit.setAttribute('aria-label', 'Delete last digit');
      pad.append(digit);
    }
    refresh();
    panel.append(grip, profile(org), node('bio', bio), node('social', following), amounts, pad, footnote, next);
    overlay.append(panel);
    overlay.onclick = event => { if (event.target === overlay) close(); };
    return overlay;
  }

  function safari(back) {
    const top = node('address');
    top.setAttribute('aria-hidden', 'true');
    top.innerHTML = `
      <span><small>A</small>A</span>
      <svg viewBox="0 0 16 20"><rect x="2" y="8" width="12" height="10" rx="1" fill="currentColor"/>
        <path d="M4 8V6a4 4 0 0 1 8 0v2"/></svg>instagram.com
      <svg viewBox="0 0 24 24"><path d="M17 6a9 9 0 1 0 4 7M13 2l4 4-4 4"/></svg>`;
    const bar = node('bar');
    bar.innerHTML = `
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m8 3 9 9-9 9"/></svg>
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 8H5q-2 0-2 2v10q0 2 2 2h14q2 0 2-2V10q0-2-2-2h-3M12 15V1M8 5l4-4 4 4"/></svg>
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5Q8 2 2 4v16q6-2 10 1 4-3 10-1V4q-6-2-10 1v16"/></svg>
      <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="7" y="7" width="15" height="15" rx="2"/><path d="M7 17H4q-2 0-2-2V4q0-2 2-2h11q2 0 2 2v3"/></svg>`;
    bar.prepend(button('back', 'Go back', back, 'back'));
    return [top, bar];
  }

  function checkout({org, amount = 10, back, done}) {
    const screen = node('checkout');
    const [address, bar] = safari(back);
    const title = node('title', 'Checkout');
    title.prepend(button('back', 'Back to donation amount', back, 'back'));
    const body = node('body');
    const recipient = profile(org);
    const total = '$' + amount.toFixed(2);
    recipient.append(node('total', total));
    const audience = node('audience', 'Username Only', 'span');
    const visibility = button('visibility', '', () => {
      audience.textContent = audience.textContent === 'Username Only' ? 'Anonymous' : 'Username Only';
    });
    audience.setAttribute('aria-live', 'polite');
    visibility.append(audience);
    visibility.insertAdjacentHTML('beforeend', icon('next'));
    const card = node('card', '•••• 4242');
    card.prepend(node('visa', 'VISA', 'span'));
    const contact = node('contact', 'Alex Morgan');
    contact.append(node('name', 'alex@example.com'));
    const donate = button('primary', 'Donate', complete);
    body.append(node('heading', 'Donation'), recipient,
      node('heading', 'Donation Visibility'), visibility,
      node('heading', 'Payment Method'), card,
      node('heading', 'Contact Info'), contact,
      node('notice', 'This is a demo. You won’t be charged and no information will be shared.'),
      donate, node('fine-print', 'Sample payment and contact details'));
    screen.append(address, title, body, bar);

    function complete() {
      const confirmation = node('confirmation');
      const mark = node('check');
      mark.innerHTML = icon('check');
      const message = node('message', total + ' for ' + org.name);
      message.setAttribute('role', 'status');
      confirmation.append(mark, message, node('notice', 'Demo complete. No payment was made.'));
      const finish = button('primary', 'Done', done);
      body.replaceChildren(confirmation, finish);
      title.textContent = 'Thank You';
      bar.querySelector('button').onclick = () => done();
      finish.focus({preventScroll: true});
    }
    return screen;
  }

  return {sheet, checkout};
})();
