// The feed, viewer and composer live for one visit to the phone. A published
// board is a separate DOM snapshot, never an upload or a link to a real account.
const storyPost = (() => {
  const {node, button, picture, icon} = storyArt;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const profile = 'images/ig-fundraisers/story/profile.webp';

  function alsoShare(avatar, complete, heading = 'Also share to') {
    const sheet = node('story-share-sheet');
    const sharing = heading === 'Also share to';
    const mentioning = heading === 'Mention';
    function finish() { complete(highlight.getAttribute('aria-pressed') === 'true'); }
    sheet.finish = finish;
    const handle = button('story-handle', 'Finish sharing', finish);
    handle.textContent = '';
    const search = node('story-find');
    const input = document.createElement('input');
    input.type = 'search';
    input.placeholder = 'Search';
    input.setAttribute('aria-label','Search suggested accounts');
    search.innerHTML = icon('search');
    search.append(input);
    const list = node('story-also-list');
    const highlight = button('story-highlight', 'Add to Highlights', () => {
      const added = highlight.getAttribute('aria-pressed') === 'true';
      highlight.setAttribute('aria-pressed', !added);
      highlight.querySelector('b').textContent = added ? 'Add to Highlights' : 'Added to Highlights';
      highlight.lastElementChild.outerHTML = icon(added ? 'down' : 'check');
    });
    highlight.setAttribute('aria-pressed','false');
    highlight.innerHTML = '<i>♥</i><b>Add to Highlights</b>' + icon('down');
    list.append(highlight);
    function recipient(name, subtitle, src, action) {
      const row = node('story-recipient');
      const info = node('story-share-info', name);
      info.append(node('story-share-secondary', subtitle));
      const send = button('story-other-send',action, () => {
        const sent = send.getAttribute('aria-pressed') === 'true';
        send.setAttribute('aria-pressed', !sent);
        send.textContent = sent ? action : action === 'Share' ? 'Shared' : action === 'Send' ? 'Sent' : 'Added';
      });
      send.setAttribute('aria-label',action + ' to ' + name);
      send.setAttribute('aria-pressed','false');
      row.append(picture(src),info,send);
      list.append(row);
      return row;
    }
    const fb = recipient('Your Facebook story','Jason Cashdollar · Custom',avatar,'Share');
    fb.classList.add('story-also-facebook');
    const title = node('story-suggested','Suggested');
    list.append(title);
    const rows = storyArt.orgs.map(org => recipient(org.name,org.handle,org.src,
      sharing || heading === 'Send to' ? 'Send' : 'Add'));
    if (!sharing) fb.remove();
    if (mentioning || heading === 'Send to') highlight.remove();
    input.oninput = () => {
      const term = input.value.trim().toLowerCase();
      highlight.hidden = fb.hidden = !!term;
      for (const row of rows) row.hidden = !row.textContent.toLowerCase().includes(term);
      title.textContent = rows.every(row => row.hidden) ? 'No matching accounts' : 'Suggested';
      list.scrollTop = 0;
    };
    sheet.append(handle,node('story-share-heading',heading),search,list,
      button('story-confirm','Done',finish));
    return sheet;
  }

  function create({feed, app, igScreen, panel, describe, openPicker, checkout}) {
    const posts = [];
    const self = feed.querySelector('.story-feed-self');
    const sample = feed.querySelector('.story-feed-example');
    let viewer, index, dialog, settle, example;
    let collection = posts, source = self;
    const myAvatar = () => feed.dataset.tab === 'profile' ? feed.querySelector('.igp-avatar') : self;

    // The Story shrinks into the creator's avatar and reopens from the same
    // point. Measure the actual circle so the arc also tracks a scrolled feed.
    function zoom(surface, opening, complete) {
      if (reduced.matches) return complete();
      const screen = igScreen.getBoundingClientRect();
      const target = source.querySelector('span').getBoundingClientRect();
      const x = (target.left + target.width / 2 - screen.left) / screen.width * 100 - 50;
      const y = (target.top + target.height / 2 - screen.top) / screen.height * 100 - 50;
      const frames = [
        [0, 1, .16, 0], [.12, .96, .23, .98], [.31, .75, .42, 1],
        [.54, .26, .79, 1], [.78, .02, .986, 1], [1, 0, 1, 1]
      ].map(([offset,travel,scale,opacity]) => ({
        offset, opacity, transform: 'translate(' + x*travel + '%,' + y*travel + '%) scale(' + scale + ')',
        borderRadius: (screen.width * .145 * travel) + 'px'
      }));
      const motion = surface.animate(frames, {
        duration:opening ? 296 : 354, direction:opening ? 'normal' : 'reverse', fill:'both'
      });
      settle = () => {
        settle = motion.onfinish = null;
        complete();
        motion.cancel();
      };
      motion.onfinish = settle;
    }

    function feedState() {
      const latest = posts.at(-1);
      feed.setStory(latest ? latest.uploading ? 'uploading' : latest.seen ? 'seen' : 'posted' : '', latest?.closeFriends);
    }

    function publish(post, reset) {
      settle?.();
      post.time = Date.now();
      post.uploading = true;
      posts.push(post);
      source = myAvatar();
      feed.hidden = false;
      feed.inert = true;
      feedState();
      app.inert = true;
      panel.classList.remove('ios-dark');
      describe(post.org ? 'posted' : 'feed');
      zoom(app,false, () => {
        app.hidden = true;
        app.inert = false;
        reset();
        feed.inert = false;
        source.focus({preventScroll:true});
      });
      // Opening the Story while the simulated upload runs is allowed.
      setTimeout(() => {
        post.uploading = false;
        if (post === posts.at(-1)) feedState();
        if (viewer && post === collection[index]) viewer.classList.remove('is-uploading');
      }, 2300);
    }

    function showDialog(surface) {
      dialog = surface;
      viewer.inert = true;
      panel.classList.add('story-light-sheet');
      igScreen.append(surface);
      surface.tabIndex = -1;
      surface.focus({preventScroll:true});
    }

    function closeDialog() {
      dialog?.remove();
      dialog = null;
      panel.classList.remove('story-light-sheet');
      viewer.inert = false;
      viewer.focus({preventScroll:true});
      describe(collection[index]?.org ? 'view' : 'feed');
    }

    function give() {
      const post = collection[index];
      const sheet = storyGiving.sheet({
        org:post.org, amount:post.amount || 10, close:closeDialog,
        proceed(amount) {
          post.amount = amount;
          checkout({
            org:post.org, amount,
            back() { describe('amount'); },
            done() {
              post.total = (post.total || 0) + amount;
              closeDialog();
            }
          });
        }
      });
      showDialog(sheet);
      describe('amount');
    }

    function menu(title, actions) {
      const overlay = node('story-actions-overlay');
      const sheet = node('story-actions-menu');
      sheet.setAttribute('role','dialog');
      sheet.setAttribute('aria-label',title);
      sheet.append(node('story-actions-title',title));
      for (const [label,action] of actions) {
        const item = button(label.startsWith('Delete') ? 'danger' : '',label,() => { closeDialog(); action(); });
        sheet.append(item);
      }
      const cancel = button('story-actions-cancel','Cancel',closeDialog);
      sheet.append(cancel);
      overlay.append(sheet);
      overlay.onclick = e => { if (e.target === overlay) closeDialog(); };
      showDialog(overlay);
    }

    function more() {
      const post = posts[index];
      menu('Your story', [
        ['Delete story', () => menu('Delete this story?', [['Delete', () => {
          posts.splice(index,1);
          close();
        }]])],
        [post.highlighted ? 'Remove from Highlights' : 'Add to Highlights', () => { post.highlighted = !post.highlighted; }],
        ['Story settings', () => menu(post.closeFriends ? 'Visible to Close Friends' : 'Visible to your followers', [
          [post.closeFriends ? 'Share with all followers' : 'Limit to Close Friends', () => {
            post.closeFriends = !post.closeFriends;
            render(index);
          }]
        ])]
      ]);
    }

    function showShare(heading) {
      const overlay = node('story-also story-resend');
      overlay.append(alsoShare(profile,closeDialog,heading));
      overlay.onclick = e => { if (e.target === overlay) closeDialog(); };
      showDialog(overlay);
    }

    function replyBar(post) {
      const form = document.createElement('form');
      form.className = 'story-reply';
      const reply = document.createElement('input');
      reply.type = 'text';
      reply.placeholder = 'Send message...';
      reply.setAttribute('aria-label','Story reply');
      const heart = button('story-view-like','Like story', () => {
        post.liked = !post.liked;
        heart.setAttribute('aria-pressed',post.liked);
      });
      heart.innerHTML = storyFeed.icon('heart');
      heart.setAttribute('aria-pressed',!!post.liked);
      const focus = () => reply.focus({preventScroll:true});
      const send = button('', 'Reply to story',focus);
      reply.oninput = () => {
        const writing = !!reply.value.trim();
        send.setAttribute('aria-label',writing ? 'Send reply' : 'Reply to story');
        send.type = writing ? 'submit' : 'button';
        send.onclick = writing ? null : focus;
        send.innerHTML = storyFeed.icon(writing ? 'send' : 'comment');
      };
      reply.oninput();
      form.onsubmit = e => {
        e.preventDefault();
        reply.value = '';
        reply.placeholder = 'Reply sent · Demo only';
        reply.oninput();
        reply.blur();
      };
      form.append(reply,heart,send);
      return form;
    }

    function footer(post) {
      const bar = node('story-view-actions');
      const activity = button('', 'Activity', () => {
        menu(post.total ? '$' + post.total + ' raised in this demo' : 'No activity yet',[]);
      });
      activity.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="10" cy="7" r="4"/><path d="M2 20c0-7 16-7 16 0q-8 2-16 0M16 3q5 3 1 8m1 3q3 1 4 4"/></svg>';
      activity.append('Activity');
      bar.append(activity);
      for (const [label,symbol,action] of [
        ['Share on…','share',() => showShare()],['Mention','mention',() => showShare('Mention')],
        ['Send','share',() => showShare('Send to')],['More','more',more]
      ]) {
        const item = button('', label,action,symbol);
        if (label === 'Share on…') item.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17a10 10 0 1 1 4 4l-6 1Z"/><path d="M9 7q-3 1 0 5t7 4l1-2-3-1-1 1q-3-1-4-4l1-1Z" fill="currentColor"/></svg><i>f</i>';
        item.append(node('story-view-label',label));
        bar.append(item);
      }
      return bar;
    }

    function render(next) {
      index = next;
      const post = collection[index];
      post.seen = true;
      const board = post.board;
      for (const piece of board.querySelectorAll('.story-piece')) {
        if (piece.querySelector('.story-card')) {
          piece.setAttribute('aria-label','Donate to ' + post.org.name);
          piece.onclick = give;
        } else piece.inert = true;
      }
      viewer.classList.toggle('is-uploading',!!post.uploading);
      viewer.classList.toggle('is-private',!!post.closeFriends);
      const top = node('story-viewer');
      const progress = node('story-elapsed');
      collection.forEach((_,i) => progress.append(node(i < index ? 'done' : i === index ? 'playing' : '')));
      const add = post.author ? node('story-view-avatar') : button('story-view-avatar','Add another photo to your Story', () => {
        close(false);
        openPicker();
      });
      add.replaceChildren(picture(post.author ? post.org.src : profile));
      const seconds = Math.floor((Date.now() - post.time) / 1000);
      const age = seconds < 60 ? Math.max(1,seconds) + 's' : Math.floor(seconds/60) + 'm';
      top.append(progress, add, node('story-view-name',post.author || 'Your story'), node('story-age',post.author ? '2h' : age));
      if (post.author) {
        const options = button('story-view-menu','Story options',() => menu(post.author, [
          ['Share story',() => showShare('Send to')]
        ]));
        options.innerHTML = storyFeed.icon('menu');
        top.append(options);
      }
      top.append(button('story-view-close','Close story',close,'close'));
      const uploading = node('story-uploading','Uploading…');
      uploading.setAttribute('role','status');
      uploading.append(button('','More',more,'more'));
      viewer.replaceChildren(board,top,uploading,post.author ? replyBar(post) : footer(post));
      if (post.caption) viewer.append(node('story-view-caption',post.caption));
      describe(post.org ? 'view' : 'feed');
    }

    function open(sampleStory = false) {
      settle?.();
      if (viewer || (!sampleStory && !posts.length)) return;
      source = sampleStory ? sample : myAvatar();
      collection = sampleStory ? [example ??= story.example()] : posts;
      if (sampleStory) sample.classList.add('seen');
      viewer = node('story-playback');
      viewer.setAttribute('role','group');
      viewer.setAttribute('aria-label','Story viewer');
      viewer.tabIndex = -1;
      igScreen.append(viewer);
      feed.inert = true;
      panel.classList.add('ios-dark');
      render(collection.length - 1);
      viewer.focus({preventScroll:true});
      zoom(viewer,true, () => { feed.hidden = true; });
      viewer.onpointerdown = e => {
        if (!e.isPrimary || e.target.closest('button') || !e.target.closest('.story-board')) return;
        viewer.setPointerCapture(e.pointerId);
        const start = e.clientY;
        const hold = setTimeout(() => viewer?.classList.add('holding'),190);
        function release(up) {
          clearTimeout(hold);
          viewer.onpointerup = viewer.onpointercancel = null;
          const held = viewer.classList.contains('holding');
          viewer.classList.remove('holding');
          if (up.type === 'pointercancel') return;
          const rect = viewer.getBoundingClientRect();
          if (up.clientY - start > rect.width * .18) return close();
          if (held) return;
          const left = up.clientX < rect.left + .33*rect.width;
          if (left) render(Math.max(0,index-1));
          else if (index+1 < collection.length) render(index+1);
          else close();
        }
        viewer.onpointerup = viewer.onpointercancel = release;
      };
    }

    function close(animate = true) {
      settle?.();
      if (!viewer) return;
      if (dialog) closeDialog();
      panel.classList.remove('ios-dark');
      feed.hidden = false;
      feedState();
      viewer.inert = true;
      describe(posts.at(-1)?.org ? 'posted' : 'feed');
      const finish = () => {
        viewer.remove();
        viewer = null;
        feed.inert = false;
        source.focus({preventScroll:true});
      };
      if (animate) zoom(viewer,false,finish);
      else finish();
    }

    function back() {
      if (!viewer) return false;
      if (dialog) closeDialog();
      else close();
      return true;
    }
    return {open, publish, back};
  }
  return {create, alsoShare};
})();
