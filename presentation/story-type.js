// The composer and the fundraiser picker share one in-phone keyboard.
// A real input keeps cursor movement, selection, paste and IME support native.
window.storyType = (() => {
  function node(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function button(label, text, action) {
    const b = node('button', '', text);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.addEventListener('pointerdown', e => e.preventDefault());
    b.onclick = action;
    return b;
  }

  function icon(path) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<path d="' + path + '"/>';
    return svg;
  }

  function insert(input, value) {
    input.focus({preventScroll: true});
    const start = input.selectionStart;
    const end = input.selectionEnd;
    if (input.maxLength >= 0 && input.value.length - (end - start) + value.length > input.maxLength) return;
    // Delete whole code points so a backspace never leaves half an emoji.
    const remove = !value && start === end ? [...input.value.slice(0, start)].pop()?.length || 0 : 0;
    input.setRangeText(value, start - remove, end, 'end');
    input.dispatchEvent(new Event('input', {bubbles: true}));
  }

  function keyboard(input, {light = false, action = 'Return', onEnter} = {}) {
    if (matchMedia('(pointer: coarse)').matches) return null;
    const keys = node('div', 'story-keys');
    keys.classList.toggle('story-keys-light', light);
    keys.setAttribute('role', 'group');
    keys.setAttribute('aria-label', 'On-screen keyboard');
    keys.addEventListener('pointerdown', e => e.preventDefault());
    const search = action.toLowerCase() === 'search';
    let shift = !search && !input.value;
    let layout = 'letters';
    const predictions = node('div', 'story-keys-predictions');
    const rows = node('div', 'story-keys-rows');
    const utility = node('div', 'story-keys-utility');
    const emoji = button('Emoji', '', () => change(layout === 'emoji' ? 'letters' : 'emoji'));
    const smile = icon('M23 12a11 11 0 1 1-22 0 11 11 0 1 1 22 0ZM5 14q7 2 14 0a8 8 0 0 1-14 0ZM8 9v.5M16 9v.5');
    const mic = icon('M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v4M8 23h8');
    emoji.append(smile);
    utility.append(emoji, mic);
    keys.append(predictions, rows, utility);

    function change(next) {
      layout = next;
      rows.replaceChildren();
      emoji.replaceChildren(next === 'emoji' ? 'ABC' : smile);
      const abc = next === 'letters';
      const letters = {
        letters: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
        numbers: ['1234567890', '-/:;()$&@"', ".,?!'"],
        symbols: ['[]{}#%^*+=', '_\\|~<>€£¥•', ".,?!'"],
        emoji: ['😀😊🥹🥰😍🤩😎😇😆😅', '😂😉😌😕😭🙌👍👏💪💫', '💜🎉🔥💖✨🌈💙']
      }[next];

      function key(row, label, text, click, path) {
        const b = button(label, text, click);
        b.tabIndex = -1;
        if (path) b.append(icon(path));
        row.append(b);
        return b;
      }

      for (const [index, line] of letters.entries()) {
        const row = node('div', 'story-keys-row');
        if (index === 2) {
          if (abc) {
            const toggle = key(row, 'Shift', '', () => { shift = !shift; refresh(); },
              'M12 2 2 12h6v7h8v-7h6Z');
            toggle.className = 'story-key-shift';
          } else {
            const symbols = next === 'numbers';
            key(row, symbols ? 'Symbols' : 'Numbers', symbols ? '#+=' : '123', () => change(symbols ? 'symbols' : 'numbers'));
          }
        }
        for (const letter of line) {
          const b = key(row, letter, letter, () => insert(input, b.textContent));
          if (abc) b.dataset.letter = letter;
          b.className = 'story-key-char';
        }
        if (index === 2) key(row, 'Backspace', '', () => insert(input, ''),
          'M8 4h12q2 0 2 2v12q0 2-2 2H8l-7-8ZM11 9l6 6M17 9l-6 6');
        rows.append(row);
      }
      const bottom = node('div', 'story-keys-row');
      const mode = abc ? '123' : 'ABC';
      key(bottom, mode, mode, () => change(abc ? 'numbers' : 'letters'));
      key(bottom, 'Space', ' ', () => insert(input, ' '));
      const enter = key(bottom, action, '', () => onEnter ? onEnter() : insert(input, '\n'),
        search ? 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6' : 'M12 4h7q2 0 2 2v7q0 2-2 2H2m6-6-6 6 6 6');
      if (search) enter.className = 'story-key-search';
      rows.append(bottom);
      refresh();
    }

    function refresh() {
      const toggle = rows.querySelector('.story-key-shift');
      if (toggle) toggle.setAttribute('aria-pressed', shift);
      for (const key of rows.querySelectorAll('[data-letter]')) {
        key.textContent = shift ? key.dataset.letter.toUpperCase() : key.dataset.letter;
        key.setAttribute('aria-label', key.textContent);
      }
      if (search) {
        if (!predictions.childElementCount) predictions.append(...Array.from({length: 3}, () => node('span', '')));
        return;
      }
      const end = input.selectionStart;
      const word = input.value.slice(0, end).split(/\s+/).pop();
      // Keep suggestions local to the demo. No text leaves the Story.
      const suggestions = ['Test', 'Testing', 'Tested', 'Today', 'Thank', 'Thanks', 'Give', 'Giving',
        'Donate', 'Donation', 'Donations', 'Support', 'Supporting', 'Help', 'Helping', 'Hunger', 'Hungry'];
      const choices = word ? ['“' + word + '”', ...suggestions.filter(s =>
        s.length > word.length && s.toLowerCase().startsWith(word.toLowerCase()))] : ['I', 'The', 'I’m'];
      choices.length = 3;
      predictions.replaceChildren(...Array.from(choices, (s, i) => {
        if (!s) return node('span', '');
        const offer = button(s, s, () => {
          input.setSelectionRange(end - word.length, end);
          insert(input, (i === 0 && word ? word : s) + ' ');
        });
        offer.tabIndex = -1;
        return offer;
      }));
    }

    input.addEventListener('input', function followInput() {
      if (!keys.isConnected) return input.removeEventListener('input', followInput);
      shift = !search && (!input.value || /[.!?] $|\n$/.test(input.value));
      refresh();
    });
    change('letters');
    return keys;
  }

  const fonts = ['Dazzle', 'Doze', 'Modern', 'Classic', 'Typewriter', 'Strong', 'Literature'];
  const colors = ['#fff', '#000', '#139bff', '#27c57d', '#ffdc3e', '#ff912a', '#ff4147', '#f32894', '#9850f8'];

  function style(element, data) {
    element.classList.add('story-type-label');
    element.dataset.font = data.font;
    element.dataset.effect = data.effect;
    element.style.setProperty('--story-type-size', data.size);
    element.style.color = data.color;
    element.style.backgroundColor = data.background;
    element.style.textAlign = data.align;
    element.textContent = data.text;
  }

  function open(app, initial, onDone, onCancel) {
    const data = {text: '', font: 'Dazzle', color: '#fff', background: '#000', size: 34, align: 'center', effect: '', ...initial};
    const editor = node('div', 'story-type-editor');
    editor.setAttribute('role', 'dialog');
    editor.setAttribute('aria-label', 'Add text to your story');
    const field = node('div', 'story-type-field');
    const mirror = node('div', 'story-type-mirror');
    mirror.setAttribute('aria-hidden', 'true');
    const input = node('textarea', 'story-type-input');
    input.setAttribute('aria-label', 'Story text');
    input.setAttribute('autocapitalize', 'sentences');
    input.value = data.text;
    input.maxLength = 180;
    input.spellcheck = false;
    field.append(mirror, input);
    function update() {
      data.text = input.value;
      style(mirror, {...data, text: data.text ? data.text + '\u200b' : '\u00a0'});
      input.classList.add('story-type-label');
      input.dataset.font = data.font;
      input.dataset.effect = data.effect;
      input.style.cssText = mirror.style.cssText;
      input.style.backgroundColor = data.text ? data.background : 'transparent';
    }
    function finish(save) {
      if (!editor.isConnected) return;
      editor.remove();
      if (save && (initial || data.text.trim())) onDone(data);
      else onCancel();
    }
    editor.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape') finish(false);
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) finish(true);
    });
    input.oninput = update;
    const done = button('Done', 'Done', () => finish(true));
    done.className = 'story-type-done';
    const size = node('input', 'story-type-size');
    size.type = 'range';
    size.setAttribute('aria-label', 'Text size');
    size.min = '12';
    size.max = '70';
    size.value = data.size;
    size.oninput = () => { data.size = +size.value; update(); };
    size.onpointerup = () => input.focus({preventScroll: true});
    const controls = node('div', 'story-type-controls');
    const palette = node('div', 'story-type-palette');
    const toolbar = node('div', 'story-type-toolbar');
    const tools = node('div', 'story-type-tags');
    const font = button('Font', 'Aa', () => show('font'));
    const color = button('Color', '', () => show('color'));
    color.className = 'story-type-hue';
    function show(mode) {
      font.setAttribute('aria-pressed', mode === 'font');
      color.setAttribute('aria-pressed', mode === 'color');
      palette.dataset.mode = mode;
      palette.replaceChildren();
      for (const option of mode === 'font' ? fonts : colors) {
        const selected = (mode === 'font' ? data.font : data.color) === option;
        const b = button(option, mode === 'font' ? option : '', () => {
          if (mode === 'font') data.font = option;
          else {
            data.color = option;
            if (data.background === data.color) data.background = option === '#fff' ? '#000' : '#fff';
          }
          update();
          show(mode);
        });
        b.setAttribute('aria-pressed', selected);
        if (mode === 'font') b.dataset.font = option;
        else b.style.backgroundColor = option;
        palette.append(b);
      }
      const active = palette.querySelector('[aria-pressed=true]');
      if (mode === 'font') palette.scrollLeft = active.offsetLeft - (palette.clientWidth - active.offsetWidth) / 2;
    }
    function toggle(label, text, effect) {
      const b = button(label, text, () => {
        data.effect = data.effect === effect ? '' : effect;
        for (const key of toolbar.querySelectorAll('[data-toggle]')) key.setAttribute('aria-pressed', data.effect === key.dataset.toggle);
        update();
      });
      b.dataset.toggle = effect;
      b.setAttribute('aria-pressed', data.effect === effect);
      return b;
    }
    const align = button('Text alignment', '', () => {
      data.align = {center: 'left', left: 'right', right: 'center'}[data.align];
      drawAlign();
      update();
    });
    function drawAlign() {
      const x = data.align === 'left' ? 3 : data.align === 'right' ? 15 : 9;
      align.replaceChildren(icon('M3 4h18M' + ((3 + x) / 2) + ' 12h12M' + x + ' 20h6'));
    }
    drawAlign();
    const background = button('Text background', 'A', () => {
      data.background = {'#000': '#fff', '#fff': 'transparent', transparent: '#000'}[data.background];
      if (data.color === data.background) data.color = data.color === '#fff' ? '#000' : '#fff';
      update();
    });
    background.className = 'story-type-background';
    toolbar.append(font, color, toggle('Slant', 'A', 'slant'), toggle('Outline', 'A', 'outline'), align, background, toggle('Glow', 'A', 'glow'));
    const location = button('Location', 'Location', () => insert(input, '📍'));
    location.prepend(icon('M12 22C9 18 4 14 4 9a8 8 0 1 1 16 0c0 5-5 9-8 13ZM14 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0'));
    tools.append(button('Mention', '@  Mention', () => insert(input, '@')), location);
    controls.append(palette, toolbar, tools);
    editor.append(field, size, done, controls);
    const keys = keyboard(input);
    if (keys) editor.append(keys);
    app.append(editor);
    update();
    show('font');
    input.focus({preventScroll: true});
    input.setSelectionRange(input.value.length, input.value.length);
    editor.onclick = e => { if (e.target === editor) finish(true); };
  }

  return {open, style, keyboard};
})();
