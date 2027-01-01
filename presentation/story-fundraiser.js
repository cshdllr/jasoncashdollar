// A profile fundraiser has its own navigation stack. The Story sticker still
// leaves Instagram for Safari, while this checkout stays in the app.
const storyFundraiser = (() => {
  const {node,icon} = storyArt;
  const logo = 'images/ig-fundraisers/story/everytown.webp';
  const posts = 'images/ig-fundraisers/story/everytown-posts.webp';
  const cover = 'images/ig-fundraisers/home/photos/trail.webp';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Leading edge of the pushed page in the 60 fps capture, in display points.
  const edge = [402,369,322,261,201,154,113,82,59,42,30,21,15,11,8,5,3,2,1,0];

  function pageContent() {
    const page = node('igf-page');
    page.setAttribute('role','region');
    page.setAttribute('aria-label','Everytown for Gun Safety fundraiser');
    page.innerHTML = `
      <div class="igf-scroll">
        <div class="igf-cover">
          <img src="../${cover}" alt="">
          <div class="igf-title">
            <div>29 days left</div>
            <h2>Everytown for Gun Safety</h2>
            <div class="igf-host">
              <img src="../images/ig-fundraisers/story/profile.webp" alt="">
              <img src="../${logo}" alt="">
              <span><b>cshdllr</b> for <b>everytown</b></span>${icon('verified')}
            </div>
          </div>
        </div>
        <div class="igf-progress">
          <strong><span>$0</span> raised of $100</strong>
          <div><i></i></div>
        </div>
        <div class="igf-about">
          <strong>About the organization</strong>
          <div class="igf-org">
            <img src="../${logo}" alt="">
            <div><b>everytown ${icon('verified')}</b>Everytown for Gun Safety<small>1.1M followers</small></div>
          </div>
          <p>We are a movement of parents, students, survivors, educators, gun owners &amp; concerned citizens fighting to end gun violence &amp; build safer communities.</p>
          <img class="igf-posts" src="../${posts}" alt="Six posts from Everytown for Gun Safety">
          <p>The Everytown for Gun Safety Support Fund is the education, research, and litigation arm of Everytown for Gun Safety, the largest gun violence prevention organization in the country. We build awareness about the complexities of gun violence in America so that every person—policymakers, volunteers, cultural influencers, business leaders, and more—can learn about the issues and become part of the solutions.</p>
          <p>Source: <b>GuideStar</b></p>
        </div>
      </div>
      <div class="igf-header">
        <button class="igf-close" aria-label="Close fundraiser">${icon('close')}</button>
        <button class="igf-send" aria-label="Send fundraiser">${icon('share')}</button>
        <button class="igf-more" aria-label="More options">${icon('more')}</button>
      </div>
      <div class="igf-footer">
        <button class="igf-donate">Donate</button><button class="igf-share">Share</button>
      </div>`;
    return page;
  }

  function create({feed, igScreen, describe}) {
    let root, page, layer, sheet, browser, revealTimer, dismissMenu;
    let raised = 0;
    function progress() {
      const amount = page.querySelector('.igf-progress span');
      amount.textContent = '$' + (Number.isInteger(raised) ? raised : raised.toFixed(2));
      page.querySelector('.igf-progress i').style.width = Math.min(100,raised) + '%';
    }
    function removeLayer() {
      layer.remove();
      layer = sheet = browser = dismissMenu = null;
      page.inert = false;
      describe('fundraiser');
    }
    function addLayer() {
      page.inert = true;
      layer = node('igf-layer');
      root.append(layer);
      return layer;
    }

    function donate() {
      if (layer) return;
      const trigger = page.querySelector('.igf-donate');
      function close() {
        removeLayer();
        trigger.focus({preventScroll:true});
      }
      function checkout(amount,visibility,gift) {
        function present() {
          revealTimer = null;
          describe('profileCheckout');
          browser = storyCheckout.open({
            host:layer, underlay:page, amount, visibility, logo,
            close() {
              browser = null;
              sheet.resume();
            },
            done() {
              raised = Math.round((raised + gift) * 100) / 100;
              progress();
              close();
            }
          });
        }
        if (reduced.matches) present();
        else revealTimer = setTimeout(present,170);
      }
      sheet = storyDonation.open({host:addLayer(),close,checkout,describe});
    }

    function share(trigger) {
      const overlay = addLayer();
      overlay.classList.add('story-also','story-resend');
      dismissMenu = () => {
        removeLayer();
        trigger.focus({preventScroll:true});
      };
      overlay.append(storyPost.alsoShare('images/ig-fundraisers/story/profile.webp',dismissMenu,'Send to'));
      overlay.onclick = e => { if (e.target === overlay) dismissMenu(); };
      overlay.querySelector('button').focus({preventScroll:true});
    }

    function options(trigger) {
      const overlay = addLayer();
      overlay.classList.add('story-actions-overlay');
      overlay.innerHTML = '<div class="story-actions-menu"><div class="story-actions-title">Everytown for Gun Safety</div>' +
        '<button>Share fundraiser</button><button>About the organization</button>' +
        '<button class="story-actions-cancel">Cancel</button></div>';
      const [send,about,cancel] = overlay.querySelectorAll('button');
      dismissMenu = () => {
        removeLayer();
        trigger.focus({preventScroll:true});
      };
      send.onclick = () => { dismissMenu(); share(trigger); };
      about.onclick = () => {
        dismissMenu();
        page.querySelector('.igf-scroll').scrollTo({top:page.offsetHeight,behavior:reduced.matches?'instant':'smooth'});
      };
      cancel.onclick = dismissMenu;
      overlay.onclick = e => { if (e.target === overlay) dismissMenu(); };
      send.focus({preventScroll:true});
    }

    function transition(opening) {
      root.inert = true;
      const end = () => {
        if (opening) {
          root.inert = false;
          page.querySelector('.igf-close').focus({preventScroll:true});
        } else {
          root.remove();
          root = page = null;
          feed.inert = false;
          feed.querySelector('.igp-fundraiser').focus({preventScroll:true});
        }
      };
      if (reduced.matches) return end();
      const travel = edge.map(x => x / 402);
      const timing = {duration:opening ? 317 : 345};
      const positions = opening ? travel : travel.map(t => 1-t);
      const under = feed.animate(positions.map(t => ({
        transform:'translateX(' + (t-1)*12 + '%)',opacity:.9+t*.1
      })),timing);
      root.animate(positions.map(t => ({transform:'translateX(' + t*100 + '%)'})),timing).onfinish = () => {
        under.cancel();
        end();
      };
    }

    function closePage() {
      describe('profile');
      root.classList.add('igf-leaving');
      transition(false);
    }

    function open() {
      if (root) return;
      feed.inert = true;
      root = node('igf-stage');
      // Form fields bypass the deck's keyboard shortcuts. Keep Escape local
      // while the amount, a visibility choice or the share search has focus.
      root.onkeydown = event => {
        if (event.key === 'Escape' && !event.isComposing && event.target.matches('input')) {
          event.preventDefault();
          back();
        }
      };
      page = pageContent();
      root.append(page);
      igScreen.append(root);
      progress();
      describe('fundraiser');
      const scroller = page.querySelector('.igf-scroll');
      scroller.onscroll = () => {
        page.classList.toggle('igf-scrolled',scroller.scrollTop > page.clientWidth * .56);
      };
      scroller.onpointerdown = e => {
        if (e.button || e.pointerType !== 'mouse') return;
        const start = scroller.scrollTop + e.clientY;
        scroller.setPointerCapture(e.pointerId);
        scroller.onpointermove = move => { scroller.scrollTop = start - move.clientY; };
        scroller.onlostpointercapture = () => { scroller.onpointermove = null; };
      };
      page.querySelector('.igf-close').onclick = closePage;
      const donateButton = page.querySelector('.igf-donate');
      donateButton.onclick = donate;
      donateButton.onpointerdown = event => {
        if (event.button || !event.isPrimary) return;
        donateButton.setPointerCapture(event.pointerId);
        donateButton.onpointermove = move => {
          if (event.clientY - move.clientY > donateButton.offsetHeight) donate();
        };
        donateButton.onlostpointercapture = () => { donateButton.onpointermove = null; };
      };
      for (const button of page.querySelectorAll('.igf-share,.igf-send')) button.onclick = () => share(button);
      const more = page.querySelector('.igf-more');
      more.onclick = () => options(more);
      if (!reduced.matches) {
        // The recording shows a brief shimmer on the incoming page, then the cover fades in.
        const skeleton = node('igf-loading');
        skeleton.setAttribute('aria-hidden','true');
        skeleton.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i>';
        root.append(skeleton);
        skeleton.animate([{opacity:1},{opacity:0}],{delay:530,duration:235,easing:'ease-in'}).onfinish = () => skeleton.remove();
      }
      transition(true);
    }
    function back() {
      if (!root) return false;
      if (root.inert) return true;
      if (browser) browser.back();
      else if (revealTimer) {
        clearTimeout(revealTimer);
        revealTimer = null;
        sheet.resume();
      } else if (sheet) sheet.back();
      else if (dismissMenu) dismissMenu();
      else closePage();
      return true;
    }
    return {open,back};
  }
  return {create};
})();
