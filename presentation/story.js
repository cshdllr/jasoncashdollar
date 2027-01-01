// One self-contained demo per slide visit. No account, uploads, or live donations.
const story = (() => {
  const {icon, node, button, picture} = storyArt;
  const photos = ['images/ig-fundraisers/story/kitten.webp', 'images/ig-fundraisers/story/recycling.webp'];
  const avatar = 'images/ig-fundraisers/story/profile.webp';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const palettes = ['Purple', 'Pink', 'Orange', 'Green', 'Black'];
  function animate(el, frames, duration = 280) {
    if (!reduced.matches) el.animate(frames, {duration, easing: 'cubic-bezier(.2,.75,.25,1)'});
  }

  // Keep the pointer above the phone so it never scrolls with a sheet.
  function demoPointer(canvas, phone) {
    const dot = node('story-pointer');
    dot.setAttribute('aria-hidden', 'true');
    canvas.append(dot);
    function hide() {
      canvas.classList.remove('story-pointing');
      dot.classList.remove('pressed');
    }
    function track(e) {
      if (e.pointerType !== 'mouse') return hide();
      const rect = canvas.getBoundingClientRect();
      dot.style.translate = `calc(${e.clientX - rect.left}px - 50%) calc(${e.clientY - rect.top}px - 50%)`;
      dot.classList.toggle('pressed', !!(e.buttons & 1));
      canvas.classList.add('story-pointing');
    }
    phone.onpointerenter = track;
    for (const type of ['pointermove', 'pointerdown', 'pointerup']) {
      phone.addEventListener(type, track, true);
    }
    phone.onpointerleave = phone.onpointercancel = hide;
    phone.addEventListener('keydown', hide, true);
  }

  function device(miniature, choosePhoto) {
    const canvas = node('story-canvas');
    canvas.innerHTML = '<div class="story-scene"><div class="story-device">' +
      '<i class="story-rail" aria-hidden="true"><i></i><i></i></i>' +
      '<div class="story-display"><div class="story-app"></div></div></div></div>';
    const phone = canvas.querySelector('.story-device');
    const app = canvas.querySelector('.story-app');
    const status = node('story-status');
    status.setAttribute('aria-hidden', 'true');
    // One display-point coordinate system keeps the small glyphs aligned at any scale.
    status.innerHTML = `
      <i></i>
      <svg viewBox="0 0 402 62">
        <text x="74" y="38.5" text-anchor="middle">9:41</text>
        <g transform="translate(296 26.5)">
          <rect y="8" width="3" height="4" rx=".9"/>
          <rect x="5" y="5.5" width="3" height="6.5" rx=".9"/>
          <rect x="10" y="2" width="3" height="10" rx=".9"/>
          <rect x="15" width="3" height="12" rx=".9"/>
        </g>
        <g transform="translate(321.7 26)">
          <path d="M.2 3.5a12.4 12.4 0 0 1 16.9 0q.3.3 0 .6l-1.45 1.46q-.25.26-.55 0a9.6 9.6 0 0 0-12.9 0q-.3.26-.55 0L.2 4.1q-.3-.3 0-.6Z"/>
          <path d="M3.2 6.65a8 8 0 0 1 10.9 0q.3.27 0 .56L12.65 8.7q-.27.28-.56.02a5.25 5.25 0 0 0-6.88 0q-.29.26-.56-.02L3.2 7.21q-.3-.29 0-.56Z"/>
          <path d="M6.22 9.73a3.8 3.8 0 0 1 4.86 0q.28.26 0 .55l-2.12 2.18q-.31.32-.62 0l-2.12-2.18q-.28-.29 0-.55Z"/>
        </g>
        <g transform="translate(344 26)">
          <rect x=".5" y=".5" width="24" height="12" rx="3.8" fill="none" stroke="currentColor" stroke-width="1" opacity=".36"/>
          <rect x="2" y="2" width="21" height="9" rx="2.3"/>
          <path d="M26 4.4v4.2a2.3 2.3 0 0 0 0-4.2Z" opacity=".45"/>
        </g>
      </svg>`;
    app.append(status);
    const home = storyHome.mount({canvas, app, status, miniature, photos, choosePhoto});
    if (miniature) return {canvas};
    demoPointer(canvas, phone);
    return {canvas, app, home};
  }

  function card(data, editing = false) {
    const panel = node('story-card');
    panel.dataset.color = palettes[data.color];
    const brand = picture(data.org.src);
    const heading = document.createElement(editing ? 'input' : 'div');
    heading.className = 'story-headline';
    if (editing) {
      heading.maxLength = 48;
      heading.setAttribute('aria-label', 'Fundraiser headline');
      heading.enterKeyHint = 'done';
      heading.spellcheck = false;
      heading.value = data.title;
    } else heading.textContent = data.title;
    const recipient = node('story-receipt', 'Donations go to ');
    const handle = document.createElement('strong');
    handle.textContent = data.org.handle;
    recipient.append(handle);
    panel.append(brand, heading, recipient, node('story-donate', 'Donate'));
    // Match the original narrow, uppercase lettering and keep long names in the card.
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = '700 31.5px ' + getComputedStyle(document.documentElement).getPropertyValue('--ig-font');
    ctx.letterSpacing = '-0.4725px'; // Same -.015em tracking as .story-headline.
    function fit() {
      const width = ctx.measureText(data.title.toUpperCase()).width;
      const factor = Math.min(.70, 310 / (width || 1));
      heading.style.width = 93 / factor + '%';
      heading.style.transform = 'translateX(-50%) scaleX(' + factor + ')';
    }
    heading.oninput = () => { data.title = heading.value; fit(); };
    fit();
    if (!document.fonts.check(ctx.font)) document.fonts.ready.then(fit);
    return panel;
  }

  // Both the caption tool and the sticker headline use real editable fields.
  function editCard(app, data, describe, finish) {
    const draft = {...data};
    const overlay = node('story-customize');
    const panel = card(draft, true);
    const input = panel.querySelector('input');
    input.addEventListener('input', () => describe('customize'));
    function close(save) {
      overlay.remove();
      draft.title = draft.title.trim() || data.title;
      finish(save ? draft : data);
    }
    const color = button('story-rainbow', 'Change sticker color', () => {
      draft.color = (draft.color + 1) % palettes.length;
      panel.dataset.color = palettes[draft.color];
      describe('colors');
      color.setAttribute('aria-label', 'Change sticker color, ' + palettes[draft.color]);
      input.focus({preventScroll: true});
    });
    color.textContent = '';
    color.onpointerdown = e => e.preventDefault();
    overlay.append(panel, color);
    const keys = storyType.keyboard(input, {light: true, action: 'Done', onEnter: () => close(true)});
    if (keys) overlay.append(keys);
    overlay.onclick = e => {
      if (e.target === overlay || (panel.contains(e.target) && e.target !== input)) close(true);
    };
    overlay.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Escape') close(false);
      else if (e.target === input && e.key === 'Enter' && !e.isComposing) close(true);
    };
    app.append(overlay);
    input.focus({preventScroll: true});
    input.setSelectionRange(input.value.length, input.value.length);
  }

  function compose(miniature) {
    const {canvas, app, home} = device(miniature, choosePhoto);
    if (miniature) return canvas;
    const editor = node('story-editor');
    const board = node('story-board');
    const background = picture(photos[0]);
    const stickers = node('story-stickers');
    const chrome = node('story-chrome');
    const rail = node('story-tools');
    const bottom = node('story-publish');
    const trash = node('story-trash', 'Drag to delete');
    trash.insertAdjacentHTML('beforeend', icon('bin'));
    const caption = button('story-caption', 'Add a caption…', editCaption);
    const message = node('story-toast');
    message.setAttribute('role', 'status');
    message.hidden = true;
    const close = button('story-round story-close', 'Close story editor', reset, 'close');
    const type = button('story-round story-aa', 'Add text', () => textTool());
    type.textContent = 'Aa';
    const tray = button('story-round story-tray-button', 'Stickers', showTray, 'sticker');
    const more = button('story-round story-more', 'More tools', showPhotos, 'down');
    const loop = button('story-round', 'Boomerang', () => {
      const active = background.classList.toggle('story-boomerang');
      loop.setAttribute('aria-pressed', active);
      toast(active ? 'Boomerang on' : 'Boomerang off');
    }, 'loop');
    rail.append(type, tray,
      button('story-round', 'Music', () => toast('Music isn’t available in this demo'), 'music'),
      button('story-round', 'Photo effects', effects, 'sparkle'), loop, more);
    const mine = button('story-audience', 'Your story', () => publish(0));
    mine.prepend(picture(avatar));
    const friends = button('story-audience', 'Close Friends', () => publish(1));
    const star = node('story-friends');
    star.innerHTML = icon('star');
    friends.prepend(star);
    bottom.append(mine, friends, button('story-round story-send', 'Share options', () => share(0), 'arrow'));
    board.append(background, stickers);
    chrome.append(close, rail, caption, bottom);
    editor.append(board, chrome, trash);
    app.append(editor, message);
    app.dataset.mode = 'editor';
    let fundraiser, captionText = '', effect = 0, photo = 0, initialPhoto = 0, messageTimer;
    function choosePhoto(index, tool) {
      initialPhoto = photo = index;
      background.src = '../' + photos[index];
      if (tool === 'Effects') effects();
      if (tool === 'Add Yours') showTray();
    }
    let back;
    function mode(next, dismiss) {
      app.querySelector('.story-layer')?.remove();
      app.dataset.mode = next;
      home.describeEditor(next, !!fundraiser);
      back = dismiss;
      editor.inert = next !== 'editor';
      message.hidden = true;
      if (next === 'editor') app.focus({preventScroll: true});
    }
    app.tabIndex = -1;
    app.setAttribute('role', 'group');
    app.setAttribute('aria-label', 'Interactive Instagram Story editor');
    function resume() { mode('editor'); }
    function toast(text) {
      clearTimeout(messageTimer);
      message.textContent = text;
      message.hidden = false;
      messageTimer = setTimeout(() => { message.hidden = true; }, 2000);
    }
    function layer(name, dismiss = resume) {
      mode(name, dismiss);
      const surface = node('story-layer story-' + name);
      surface.tabIndex = -1;
      surface.onclick = e => { if (e.target === surface) dismiss(); };
      app.append(surface);
      surface.focus({preventScroll: true});
      return surface;
    }
    app.onkeydown = e => {
      if (e.key === 'Escape' && !e.defaultPrevented && back) {
        e.preventDefault();
        back();
      }
    };
    let swiped = false;
    board.onclick = e => { if (!swiped && !e.target.closest('.story-piece')) textTool(); };
    board.onpointerdown = e => {
      swiped = false;
      if (e.target.closest('.story-piece')) return;
      const start = e.clientY;
      board.setPointerCapture(e.pointerId);
      board.onpointerup = up => {
        board.onpointerup = null;
        if (start - up.clientY > board.clientWidth * .15) {
          swiped = true;
          showTray();
        }
      };
      board.onpointercancel = () => { board.onpointerup = null; };
    };

    // Positions use the recorded 402 × 715 photo coordinate system. They survive
    // changes in slide size, the filmstrip opening, and the share animation.
    function place(piece) {
      piece.el.style.left = piece.x / 402 * 100 + '%';
      piece.el.style.top = piece.y / 715 * 100 + '%';
      piece.el.style.setProperty('--piece-scale', piece.scale);
      if (piece === fundraiser) home.describeEditor('placement');
    }
    function remove(piece) {
      if (fundraiser === piece) {
        fundraiser = null;
        home.describeEditor(app.dataset.mode, false);
      }
      piece.el.remove();
    }
    function addPiece(label, child, edit) {
      const el = button('story-piece', label);
      const piece = {el, x:201, y:361, scale:1};
      el.replaceChildren(child);
      stickers.append(el);
      place(piece);
      animate(el, [{opacity:0, scale:.65}, {opacity:1, scale:1.05, offset:.65}, {scale:1}]);
      let moved = false;
      el.onclick = e => {
        if (e.detail && moved) return;
        if (edit) edit(piece);
      };
      el.onpointerdown = e => {
        if (e.button !== 0 || !e.isPrimary) return;
        moved = false;
        el.setPointerCapture(e.pointerId);
        const startX = piece.x, startY = piece.y;
        const ratio = 402 / board.getBoundingClientRect().width;
        let deleting = false;
        el.onpointermove = move => {
          const dx = (move.clientX - e.clientX) * ratio;
          const dy = (move.clientY - e.clientY) * ratio;
          if (!moved && Math.hypot(dx, dy) < 4) return;
          moved = true;
          message.hidden = true;
          editor.classList.add('story-drag');
          el.classList.add('story-active');
          const x = startX + dx, y = startY + dy;
          const cursorX = (move.clientX-board.getBoundingClientRect().left)*ratio;
          const cursorY = (move.clientY-board.getBoundingClientRect().top)*ratio;
          deleting = Math.hypot(cursorX - 201, cursorY - 676) < 58;
          editor.classList.toggle('story-deleting', deleting);
          const vertical = !deleting && Math.abs(x - 201) < 6;
          const horizontal = !deleting && Math.abs(y - 357.5) < 6;
          board.classList.toggle('story-v-guide', vertical);
          board.classList.toggle('story-h-guide', horizontal);
          piece.x = vertical ? 201 : Math.max(14, Math.min(388, x));
          piece.y = horizontal ? 357.5 : Math.max(18, Math.min(697, y));
          if (deleting) { piece.x = 201; piece.y = 676; }
          place(piece);
        };
        el.onpointercancel = () => {
          deleting = false;
          piece.x = startX;
          piece.y = startY;
          place(piece);
        };
        el.onlostpointercapture = () => {
          el.onpointermove = null;
          editor.classList.remove('story-drag', 'story-deleting');
          el.classList.remove('story-active');
          board.classList.remove('story-v-guide','story-h-guide');
          if (deleting) remove(piece);
        };
      };
      el.onkeydown = e => {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          remove(piece);
        } else if (e.key.startsWith('Arrow')) {
          e.preventDefault();
          const by = e.shiftKey ? 15 : 3;
          piece.x = Math.min(388, Math.max(14, piece.x + by * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft'))));
          piece.y = Math.min(697, Math.max(18, piece.y + by * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp'))));
          place(piece);
        }
      };
      el.onwheel = e => {
        if (e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        piece.scale = Math.min(1.16, Math.max(.3, piece.scale - e.deltaY * .0018));
        place(piece);
      };
      return piece;
    }

    function textTool(piece, initial) {
      mode('type');
      if (piece) piece.el.hidden = true;
      storyType.open(app, piece?.data || initial, data => {
        resume();
        if (!data.text.trim()) {
          if (piece) remove(piece);
          return;
        }
        const label = node('story-writing');
        storyType.style(label, data);
        if (!piece) piece = addPiece(data.text, label, p => textTool(p));
        piece.data = data;
        piece.el.hidden = false;
        piece.el.setAttribute('aria-label', 'Edit text ' + data.text);
        piece.el.replaceChildren(label);
      }, () => {
        if (piece) piece.el.hidden = false;
        resume();
      });
    }
    function customize(piece) {
      mode('customize');
      piece.el.hidden = true;
      editCard(app, piece.data, home.describeEditor, data => {
        resume();
        piece.data = data;
        piece.el.hidden = false;
        piece.el.replaceChildren(card(data));
        piece.el.setAttribute('aria-label', 'Edit donation sticker, ' + data.title);
      });
    }
    function donation() {
      mode('funds');
      storyFunds.pick(app, org => {
        if (fundraiser) remove(fundraiser);
        const data = {org, color:0, title:'Help support ' + org.handle.toUpperCase()};
        fundraiser = addPiece('Edit donation sticker, ' + data.title, card(data), customize);
        fundraiser.data = data;
        resume();
      }, showTray);
    }
    function editCaption() {
      const pane = layer('caption-editor');
      const input = document.createElement('textarea');
      input.maxLength = 180;
      input.value = captionText;
      input.placeholder = 'Add a caption…';
      input.setAttribute('aria-label', 'Story caption');
      function save() {
        captionText = input.value.trim();
        caption.textContent = captionText || input.placeholder;
        resume();
      }
      const keys = storyType.keyboard(input, {onEnter:save});
      pane.append(input, button('story-caption-done', 'Done', save));
      if (keys) pane.append(keys);
      input.focus({preventScroll:true});
    }

    function showTray() {
      const shade = layer('tray');
      const sheet = node('story-drawer');
      const handle = button('story-handle', 'Close stickers', resume);
      handle.textContent = '';
      const search = document.createElement('input');
      search.type = 'search';
      search.placeholder = 'Search';
      search.setAttribute('aria-label', 'Search stickers');
      const bar = node('story-search');
      bar.innerHTML = icon('search');
      bar.append(search);
      const options = node('story-options');
      const groups = [
        [['Location','location','#7836ff'], ['mention','mention','#ff6400'], ['Music','music','#ff0076']],
        [['GIF','search','#00c963'], ['Add Yours','add','#ff0073'], ['Frames','photo']],
        [['Photostrip','photo'], ['Cutouts','scissors','#00cb59']],
        [['Photo','photo','#00c859'], ['Highlight','clock','#ff006e']],
        [['Questions','question','#d600b3'], ['Avatar','sticker','#ff7500'], ['😍']],
        [['Poll','poll','#ff00ae'], ['😍','slider'], ['Link','link','#009dff']],
        [['hashtag','hash','#ff00b3'], ['Donation','donation','#008ff7']],
        [['Countdown','clock','#ed00bd']]
      ];
      for (const group of groups) {
        const row = node('story-option-row');
        for (const [name, symbol, tint] of group) {
          const chip = button('story-chip', name, () => {
            if (name === 'Donation') donation();
            else if (['Photo','Frames','Photostrip'].includes(name)) showPhotos();
            else if (name === 'Music') toast('Music isn’t available in this demo');
            else if (name === '😍') emoji(name);
            else textTool(null, {text: ({mention:'@', hashtag:'#', Location:'📍 '})[name] || name, font:'Classic', color:'#141414', background:'#fff', size:22});
          });
          chip.style.setProperty('--tint', tint || '#777');
          if (symbol === 'slider') chip.classList.add('story-slider');
          else if (symbol === 'photo' && !tint) chip.prepend(picture(photos[photo]));
          else if (symbol) chip.insertAdjacentHTML('afterbegin', icon(symbol));
          if (name === 'Donation') chip.classList.add('story-donation');
          row.append(chip);
        }
        options.append(row);
      }
      const favorites = node('story-favorites', 'Your stickers');
      const picks = node('story-picks');
      function emoji(value) {
        resume();
        addPiece(value, node('story-emoji', value));
      }
      for (const value of ['🐈‍⬛','🐾','😻']) {
        picks.append(button('story-favorite', value, () => emoji(value)));
      }
      const decorations = node('story-decoration-list');
      ['Battery','Flying heart','Star','Disco ball'].forEach((name, i) => {
        const design = node('story-decoration');
        design.style.backgroundImage = 'url("../' + 'images/ig-fundraisers/story/decorations.webp' + '")';
        design.style.backgroundPosition = (100*i/3) + '% center';
        const add = button('story-artwork', name, () => {
          resume();
          addPiece(name, design.cloneNode());
        });
        add.replaceChildren(design);
        decorations.append(add);
      });
      favorites.append(picks, decorations);
      const empty = node('story-none', 'No stickers found');
      empty.hidden = true;
      search.oninput = () => {
        const term = search.value.trim().toLowerCase();
        favorites.hidden = !!term;
        for (const chip of options.querySelectorAll('button')) {
          const keywords = chip.textContent === 'Donation' ? 'donation donate fundraiser nonprofit' : chip.textContent.toLowerCase();
          chip.hidden = !keywords.includes(term);
        }
        empty.hidden = !options.querySelector('button:not([hidden])');
      };
      search.onkeydown = e => {
        if (e.key === 'Enter') options.querySelector('button:not([hidden])')?.click();
      };
      sheet.append(handle, bar, options, empty, favorites);
      shade.append(sheet);
      dragSheet(sheet, handle);
    }

    function dragSheet(sheet, handle, dismiss = resume) {
      handle.onpointerdown = e => {
        if (!e.isPrimary || e.button !== 0) return;
        const start = e.clientY;
        handle.setPointerCapture(e.pointerId);
        let offset = 0;
        handle.onpointermove = move => {
          if (move.pointerId !== e.pointerId) return;
          offset = Math.max(0, move.clientY-start);
          sheet.style.translate = '0 ' + offset + 'px';
        };
        handle.onlostpointercapture = handle.onpointercancel = handle.onpointerup = end => {
          if (end.pointerId !== e.pointerId) return;
          handle.onpointermove = handle.onpointerup = handle.onlostpointercapture = handle.onpointercancel = null;
          sheet.style.translate = '';
          if (end.type !== 'pointerup') return;
          if (offset > sheet.clientHeight * .1) dismiss();
          else if (offset > 3) handle.addEventListener('click', e => e.stopImmediatePropagation(), {once:true, capture:true});
        };
      };
    }

    function showPhotos() {
      const pane = layer('photos');
      const sheet = node('story-photo-sheet', 'Story photo');
      const choices = node('story-choices');
      photos.forEach((src, index) => {
        const pick = button('story-choice', index ? 'Recycling' : 'Kitten', () => {
          photo = index;
          background.src = '../' + photos[photo];
          resume();
        });
        pick.setAttribute('aria-pressed', index === photo);
        pick.replaceChildren(picture(src));
        choices.append(pick);
      });
      sheet.append(choices, button('story-cancel', 'Cancel', resume));
      pane.append(sheet);
    }

    function effects() {
      const looks = [['Original', 'none'], ['Warm', 'sepia(.28) saturate(1.2)'], ['Mono','grayscale(1)'], ['Vivid','contrast(1.15) saturate(1.45)']];
      effect = (effect+1) % looks.length;
      background.style.filter = looks[effect][1];
      toast(looks[effect][0]);
    }

    function reset() {
      if (!stickers.childElementCount && !captionText && photo === initialPhoto && !effect &&
          !background.classList.contains('story-boomerang')) return home.closeEditor();
      const pane = layer('reset');
      const sheet = node('story-reset-dialog', 'Start over?');
      sheet.append(button('story-discard', 'Discard changes', () => {
        clearDraft();
        resume();
        home.closeEditor();
      }), button('story-cancel', 'Keep editing', resume));
      pane.append(sheet);
    }

    function clearDraft() {
      stickers.replaceChildren();
      fundraiser = null;
      photo = initialPhoto;
      effect = 0;
      captionText = '';
      caption.textContent = 'Add a caption…';
      background.src = '../' + photos[initialPhoto];
      background.style.filter = '';
      background.classList.remove('story-boomerang');
      loop.setAttribute('aria-pressed', false);
    }

    function publish(audience, highlighted = false) {
      // Capture the composed photo itself, including any text, effects and
      // user-positioned stickers. A new draft never mutates a published Story.
      const post = {
        board: board.cloneNode(true), caption: captionText, org: fundraiser?.data.org,
        closeFriends: audience === 1, highlighted
      };
      back = null;
      home.publish(post, () => {
        clearDraft();
        app.querySelector('.story-layer')?.remove();
        app.dataset.mode = 'editor';
        editor.inert = false;
        message.hidden = true;
      });
    }

    function alsoShare(audience) {
      const pane = layer('also', () => sheet.finish());
      const sheet = storyPost.alsoShare(avatar, highlighted => publish(audience,highlighted));
      pane.append(sheet);
      dragSheet(sheet, sheet.querySelector('.story-handle'), sheet.finish);
    }

    function share(initial) {
      const pane = layer('share');
      const sheet = node('story-share-sheet');
      const handle = button('story-handle', 'Close share options', resume);
      handle.textContent = '';
      sheet.append(handle, node('story-share-heading', 'Share'));
      const choices = node('story-destinations');
      const audiences = ['Your story', 'Close Friends', 'Message', 'Custom list or highlights'];
      let selected;
      function select(index) {
        selected = index;
        [...choices.children].forEach((el,i) => {
          el.setAttribute('aria-pressed', i === index);
          el.lastChild.innerHTML = (i > 1 && i !== index) ? icon('next') : '';
        });
      }
      audiences.forEach((name,i) => {
        const row = button('story-share-row', name, () => {
          if (i < 2) return select(i);
          // Browsing the optional destinations must never post to Your story.
          const restore = () => share(selected);
          const options = layer('also', restore);
          const sheet = storyPost.alsoShare(avatar,restore,i === 2 ? 'Send to' : name);
          options.append(sheet);
          dragSheet(sheet, sheet.querySelector('.story-handle'), restore);
        });
        const badge = node('story-share-icon');
        if (i === 0) badge.append(picture(avatar));
        else badge.innerHTML = icon(['','star','share','plus'][i]);
        const info = node('story-share-info', name);
        const hint = ['Sharing options  ›','35 people  ›','','Try Instagram Plus'][i];
        if (hint) info.append(node('story-share-secondary', hint));
        row.replaceChildren(badge, info, node('story-radio'));
        choices.append(row);
      });
      select(initial);
      const confirm = button('story-confirm', 'Share', () => alsoShare(selected));
      sheet.append(choices, confirm);
      pane.append(sheet);
      dragSheet(sheet, handle);
    }
    return canvas;
  }

  // The ready-made Story uses the same sticker and playback as a new post.
  function example() {
    const org = storyArt.orgs.find(org => org.handle === 'aspca');
    const board = node('story-board');
    const stickers = node('story-stickers');
    const piece = button('story-piece', 'Donate to ' + org.name);
    piece.style.cssText = 'left:56%; top:26%; --piece-scale:.77';
    piece.replaceChildren(card({title:'Help animals in need',color:2,org}));
    stickers.append(piece);
    board.append(picture(photos[0]),stickers);
    return {board, org, author:org.handle};
  }

  function render(stage, slide, revealed, previous) {
    const canvas = compose(false);
    stage.append(canvas);
    if (previous?.id === 'cover' && !reduced.matches) {
      canvas.querySelector('.story-scene').animate([{opacity:0},{opacity:1}],
        {duration:720, easing:'cubic-bezier(.22,.61,.36,1)'});
    }
  }
  function preview() { return compose(true); }
  return {render, preview, example};
})();
