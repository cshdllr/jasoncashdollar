// One self-contained demo per slide visit. No account, uploads, or live donations.
const story = (() => {
  const {icon} = storyArt;
  const photos = ['images/ig-fundraisers/story/kitten.webp', 'images/ig-fundraisers/story/recycling.webp'];
  const avatar = 'images/ig-fundraisers/story/profile.webp';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const palettes = ['Purple', 'Pink', 'Orange', 'Green', 'Black'];
  const node = (name, text) => {
    const el = document.createElement('div');
    el.className = name;
    if (text) el.textContent = text;
    return el;
  };

  function button(name, label, action, symbol) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = name;
    el.setAttribute('aria-label', label);
    if (symbol) el.innerHTML = icon(symbol);
    else el.textContent = label;
    el.onclick = action;
    return el;
  }

  function picture(path) {
    const image = new Image();
    image.alt = '';
    image.draggable = false;
    image.src = '../' + path;
    return image;
  }

  function animate(el, frames, duration = 280) {
    if (!reduced.matches) el.animate(frames, {duration, easing: 'cubic-bezier(.2,.75,.25,1)'});
  }

  function device() {
    const canvas = node('story-canvas');
    canvas.innerHTML = '<div class="story-scene"><div class="story-device">' +
      '<i class="story-rail" aria-hidden="true"><i></i><i></i></i>' +
      '<div class="story-display"><div class="story-app"></div></div></div></div>';
    const phone = canvas.querySelector('.story-device');
    const app = canvas.querySelector('.story-app');
    const status = node('story-status');
    status.setAttribute('aria-hidden', 'true');
    status.innerHTML = '<b>9:26</b><i></i>' + icon('wifi') + '<small>90</small>';
    app.append(status);
    canvas.onpointermove = e => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      const r = canvas.getBoundingClientRect();
      const near = phone.contains(e.target) || app.dataset.mode !== 'editor';
      phone.style.setProperty('--story-yaw', (near ? 0 : ((e.clientX-r.x)/r.width-.5)*11) + 'deg');
      phone.style.setProperty('--story-pitch', (near ? 0 : (.5-(e.clientY-r.y)/r.height)*4) + 'deg');
    };
    canvas.onpointerleave = () => {
      phone.style.removeProperty('--story-yaw');
      phone.style.removeProperty('--story-pitch');
    };
    return {canvas, app};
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
    ctx.font = '680 29px Inter, sans-serif';
    function fit() {
      const width = ctx.measureText(data.title.toUpperCase()).width;
      const factor = Math.min(.70, 318 / (width || 1));
      heading.style.width = 93 / factor + '%';
      heading.style.transform = 'translateX(-50%) scaleX(' + factor + ')';
    }
    heading.oninput = () => { data.title = heading.value; fit(); };
    fit();
    return panel;
  }

  // Both the caption tool and the sticker headline use real editable fields.
  function editCard(app, data, finish) {
    const draft = {...data};
    const overlay = node('story-customize');
    const panel = card(draft, true);
    const input = panel.querySelector('input');
    function close(save) {
      overlay.remove();
      draft.title = draft.title.trim() || data.title;
      finish(save ? draft : data);
    }
    const color = button('story-rainbow', 'Change sticker color', () => {
      draft.color = (draft.color + 1) % palettes.length;
      panel.dataset.color = palettes[draft.color];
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
    const {canvas, app} = device();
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
    const close = button('story-round story-close', 'Start over', reset, 'close');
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
    const mine = button('story-audience', 'Your story', () => share(0));
    mine.prepend(picture(avatar));
    const friends = button('story-audience', 'Close Friends', () => share(1));
    const star = node('story-friends');
    star.innerHTML = icon('star');
    friends.prepend(star);
    bottom.append(mine, friends, button('story-round story-send', 'Share options', () => share(0), 'arrow'));
    board.append(background, stickers);
    chrome.append(close, rail, caption, bottom);
    editor.append(board, chrome, trash);
    app.append(editor, message);
    app.dataset.mode = 'editor';
    if (miniature) {
      // A thumbnail sits inside its own button in both the strip and presenter.
      for (const control of chrome.querySelectorAll('button')) {
        const copy = node(control.className);
        copy.append(...control.childNodes);
        control.replaceWith(copy);
      }
      canvas.inert = true;
      return canvas;
    }

    let fundraiser, captionText = '', effect = 0, photo = 0, messageTimer;
    let back;
    function mode(next, dismiss) {
      app.querySelector('.story-layer')?.remove();
      app.dataset.mode = next;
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
      if (e.key === 'Escape' && back) {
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
    }
    function remove(piece) {
      if (fundraiser === piece) fundraiser = null;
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
      editCard(app, piece.data, data => {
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
        resume();
        if (fundraiser) remove(fundraiser);
        const data = {org, color:0, title:'Help support ' + org.handle.toUpperCase()};
        fundraiser = addPiece('Edit donation sticker, ' + data.title, card(data), customize);
        fundraiser.data = data;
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

    function dragSheet(sheet, handle) {
      handle.onpointerdown = e => {
        const start = e.clientY;
        handle.setPointerCapture(e.pointerId);
        let offset = 0;
        handle.onpointermove = move => {
          offset = Math.max(0, move.clientY-start);
          sheet.style.translate = '0 ' + offset + 'px';
        };
        handle.onpointerup = () => {
          handle.onpointermove = null;
          if (offset > sheet.clientHeight * .1) resume();
          else {
            if (offset > 3) handle.addEventListener('click', e => e.stopImmediatePropagation(), {once:true, capture:true});
            sheet.style.translate = '';
          }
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
      const pane = layer('reset');
      const sheet = node('story-reset-dialog', 'Start over?');
      sheet.append(button('story-discard', 'Discard changes', () => {
        stickers.replaceChildren();
        fundraiser = null;
        photo = effect = 0;
        captionText = '';
        caption.textContent = 'Add a caption…';
        background.src = '../' + photos[0];
        background.style.filter = '';
        background.classList.remove('story-boomerang');
        loop.setAttribute('aria-pressed', false);
        resume();
      }), button('story-cancel', 'Keep editing', resume));
      pane.append(sheet);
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
        const row = button('story-share-row', name, () => select(i));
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
      const confirm = button('story-confirm', 'Share', () => {
        const preview = layer('view');
        const viewer = node('story-viewer');
        viewer.append(picture(avatar), node('story-view-name', audiences[selected]),
          button('story-view-close','Close preview',resume,'close'));
        preview.append(viewer, node('story-no-post', 'Preview only · Nothing was posted'));
        if (captionText) preview.append(node('story-view-caption', captionText));
        if (fundraiser) {
          const hit = button('story-preview-donate', 'Preview Donate', () => toast('Demo only · No payment will be taken'));
          hit.textContent = '';
          // Read the logical sticker position, not the animated share thumbnail.
          hit.style.left = fundraiser.x / 402 * 100 + '%';
          hit.style.top = (62 + fundraiser.y) / 874 * 100 + '%';
          hit.style.transform = 'scale(' + fundraiser.scale + ')';
          preview.append(hit);
        }
      });
      sheet.append(choices, confirm);
      pane.append(sheet);
      dragSheet(sheet, handle);
    }
    return canvas;
  }

  function render(stage) { stage.append(compose(false)); }
  function preview() { return compose(true); }
  return {render, preview};
})();
