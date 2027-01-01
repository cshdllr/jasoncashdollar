// Samples from both transitions in the 60 Hz capture. Each row describes
// time (ms), left, top, width, height, corner radius and top-edge taper.
// The center leads the resize, so animating a single scale would cut the arc.
const storyLaunch = (() => {
  const enter = [
    [0,22,91,75,75,20], [17,18,103,94,104,27,.035], [33,12,124,134,167,40,.09],
    [50,8,136,184,265,52,.13], [65,6,137,206,307,59,.14], [80,3,132,252,410,66,.14],
    [97,1,118,291,507,72,.12], [114,0,101,322,590,72,.11], [133,0,68,361,713,70,.08],
    [158,0,53,373,755,67,.06], [175,0,46,378,773,65,.05], [207,0,28,390,820,63,.03],
    [225,0,21,394,835,62,.02], [258,0,12,398,854,61,.012], [290,0,7,400,863,60,.006],
    [350,0,3,402,870,59], [420,0,1,402,873,59], [480,0,0,402,874,58]
  ];
  const exit = [
    [0,0,0,402,874,58], [17,11,10,387,841,56], [50,25,30,359,775,53],
    [67,37,52,324,702,48,.01], [83,38,62,314,674,48,.026], [100,38,92,286,583,49,.045],
    [117,34,119,255,483,50,.067], [133,29,134,225,393,50,.088],
    [150,24,139,196,318,49,.104], [167,20,136,171,260,47,.121], [183,17,129,149,215,44,.14],
    [200,14,117,124,166,40,.146], [233,12,105,108,134,34,.15], [250,12,99,98,119,30,.15],
    [267,13,95,91,106,27,.135], [300,14,90,82,90,23,.115], [333,16,88,76,82,21,.08],
    [367,18,88,74,77,20,.055], [400,20,88,72,76,20,.034], [450,20,90,74,74,20,.015],
    [517,22,90,74,75,20,.005], [680,22,91,75,75,20]
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // A small perspective projection makes the trailing edge fan out while
  // leaving the left edge anchored. Correct the radii after nonuniform scale.
  function shape([,x,y,w,h,r,taper=0], height) {
    const k = 1 - taper;
    const radius = (100*r/w) + '% / ' + (100*r/h) + '%';
    return {
      transform: 'translate(' + x / 4.02 + '%,' + y / 8.74 + '%) scale(' + w / 402 + ',' + h / 874 +
        ') matrix3d(' + k + ',0,0,0,0,' + k + ',0,' + (-taper/height) + ',0,0,1,0,0,0,0,1)',
      // Explicitly clip composited descendants such as the frosted tab bar.
      clipPath: 'inset(0 round ' + radius + ')'
    };
  }

  // Preserve the measured Instagram arc relative to its position in the grid.
  // A widget can also be wider than it is tall.
  function path(open, origin) {
    const rows = open ? enter : exit;
    const {x,y,width,height} = origin;
    return rows.map(([t,left,top,w,h,r,taper]) => {
      const u = (402-w)/327, v = (874-h)/799;
      if (origin.main) return [t,left+(x-22)*u,top+(y-91)*v,w,h,r,taper];
      return [t, x*u, y*v, 402-u*(402-width), 874-v*(874-height), r+(origin.widget ? 12*v : 0)];
    });
  }

  // Instagram stays mounted behind a separate browser window, including
  // its amount sheet. The island and home indicator belong to the device.
  function browser({content, panel, appStatus, igScreen, describe}) {
    let safari, settle, returnToApp;

    function switchApps(open, complete) {
      settle?.();
      if (reduced.matches) return complete();
      const status = appStatus.cloneNode(true);
      status.hidden = false;
      igScreen.append(status);
      appStatus.hidden = true;
      safari.inert = igScreen.inert = true;
      // The incoming window covers most of the distance in the first 150ms.
      const curve = [[0,0],[.12,.08],[.24,.32],[.37,.60],[.50,.82],[.66,.95],[.83,.994],[1,1]];
      const options = {duration:open ? 348 : 310,fill:'both'};
      const move = (screen, position) => screen.animate(curve.map(([offset,progress]) => ({
        offset, transform:'translateX(' + position(open ? progress : 1-progress) + '%)'
      })),options);
      const behind = move(igScreen, x => -30*x);
      const front = move(safari, x => 100*(1-x));
      settle = () => {
        settle = front.onfinish = null;
        behind.cancel();
        front.cancel();
        status.remove();
        safari.inert = false;
        complete();
      };
      front.onfinish = settle;
    }

    function open({org, amount, back, done}) {
      if (safari) return;
      safari = document.createElement('div');
      safari.className = 'ios-safari';
      safari.tabIndex = -1;
      safari.setAttribute('role','group');
      safari.setAttribute('aria-label','Safari · Demo checkout');
      const status = appStatus.cloneNode(true);
      const screen = storyGiving.checkout({
        org, amount, back:() => leave(back), done:() => leave(done)
      });
      function leave(callback, immediate = false) {
        if (!returnToApp) return;
        returnToApp = null;
        settle?.();
        igScreen.hidden = false;
        function finish() {
          safari.remove();
          safari = null;
          appStatus.hidden = igScreen.inert = false;
          panel.setAttribute('aria-label','Instagram');
          callback();
          if (!immediate) igScreen.querySelector('.sg-primary, .story-playback:not([inert])')?.focus({preventScroll:true});
        }
        if (immediate) finish();
        else switchApps(false,finish);
      }
      returnToApp = immediate => leave(screen.querySelector('.sg-confirmation') ? done : back,immediate);
      safari.append(screen,status);
      content.append(safari);
      panel.setAttribute('aria-label','Safari');
      describe('checkout');
      switchApps(true, () => {
        igScreen.hidden = appStatus.hidden = igScreen.inert = true;
        safari.focus({preventScroll:true});
      });
    }

    return {
      open,
      active:() => !!safari,
      reset() { settle?.(); returnToApp?.(true); },
      back() {
        if (!safari) return false;
        returnToApp?.(false);
        return true;
      }
    };
  }

  function create({root, board, paper, status, panel, glyph, handle, browser, onHome}) {
    let origin, source, drag, swiped, flight = [];
    function stop() {
      for (const a of flight) a.cancel();
      flight = [];
    }
    function animate(el, frames, duration) {
      const a = el.animate(frames, {duration, fill: 'both'});
      flight.push(a);
      return a;
    }
    function finish(open) {
      stop();
      panel.hidden = !open;
      panel.inert = !open;
      panel.style.cssText = '';
      glyph.hidden = true;
      root.classList.toggle('ios-running', open);
      if (open) {
        if (!panel.contains(document.activeElement)) panel.focus({preventScroll: true});
      } else {
        glyph.replaceChildren();
        source.style.opacity = '';
        source.focus({preventScroll: true});
        source = null;
      }
    }
    function transition(open, start) {
      stop();
      root.classList.toggle('ios-running', open);
      panel.inert = !open;
      if (!open) onHome();
      if (reduced.matches) return finish(open);
      const height = root.offsetHeight;
      // Safari has no icon on this home page. Minimize it toward the lower
      // edge instead of morphing it into the Instagram icon.
      const external = !open && browser.active();
      const rows = external ? exit.map(([t,,,w,h,r]) => [t, (402-w)/2, 874-h, w,h,r]) : path(open, origin);
      // A genuine swipe has already performed the first part of the close.
      const skip = start ? Math.min(117, (402-start[3])*.83) : 0;
      const duration = rows.at(-1)[0] - skip;
      const frames = rows.filter(row => row[0] > skip);
      frames.unshift(start || rows[0]);
      const motion = animate(panel, frames.map((row, i) => ({
        ...shape(row, height), offset: i ? (row[0]-skip)/duration : 0
      })), duration);
      const track = (el, steps, format) => animate(el, steps.map(([ms,...values]) => ({
        ...format(...values), offset: Math.max(0, ms-skip)/duration
      })),duration);
      glyph.hidden = external;
      if (external) {
        source.style.opacity = '';
        track(panel, [[0,1],[117,1],[250,0],[680,0]], opacity => ({opacity}));
      }
      // Keep the camera mark square while the color field elongates below it.
      if (origin.main) animate(glyph.firstElementChild,frames.map(([time,,,w,h,,q=0],i) => ({
        transform: 'scaleY(' + Math.min(1,w/h*(1-q*.5)) + ')',
        offset: i ? (time-skip)/duration : 0
      })),duration);
      track(glyph, open ? [[0,1],[41,1],[60,0],[480,0]] : [[0,0],[181,0],[201,1],[680,1]],
        opacity => ({opacity}));
      track(paper, open ? [[0,1],[65,.82],[100,.7],[158,.56],[220,.47],[480,.47]]
        : [[0,.47],[83,.53],[133,.69],[167,.79],[200,.88],[250,.93],[300,.97],[400,1],[680,1]],
        opacity => ({opacity}));
      track(board, open ? [[0,1,0],[65,.985,1],[117,.95,6],[190,.90,14],[320,.86,20],[480,.86,20]]
        : [[0,.86,20],[150,.9,16],[200,.925,11],[250,.945,7],[300,.96,4],[400,.98,.5],[550,.996,0],[680,1,0]],
        (s,b) => ({transform:'scale('+s+')', filter:'blur('+b*height/874+'px)'}));
      track(status, open ? [[0,1],[65,.97],[150,.58],[280,0],[480,0]]
        : [[0,0],[120,.03],[240,.44],[380,.96],[470,1],[680,1]], opacity => ({opacity}));
      motion.onfinish = () => { if (flight.includes(motion)) finish(open); };
    }

    function launch(icon) {
      if (source) finish(false);
      const target = icon.getBoundingClientRect(), screen = root.getBoundingClientRect();
      const u = screen.width / 402;
      origin = {x:(target.left-screen.left)/u, y:(target.top-screen.top)/u,
                width:target.width/u, height:target.height/u,
                main:icon.classList.contains('ios-instagram'),widget:icon.matches('.ios-home-widget, .ios-recent')};
      source = icon;
      glyph.classList.toggle('ios-camera',origin.main);
      if (origin.widget) {
        const snapshot = icon.cloneNode(true);
        snapshot.inert = true;
        Object.assign(snapshot.style, {
          width: origin.width / 4.02 + '%', height: origin.height / 8.74 + '%',
          transformOrigin: '0 0', transform: 'scale(' + 402/origin.width + ',' + 874/origin.height + ')'
        });
        glyph.replaceChildren(snapshot);
      } else glyph.replaceChildren(icon.firstElementChild.cloneNode(true));
      source.style.opacity = '0';
      panel.hidden = false;
      transition(true);
    }

    function minimize() {
      if (!source || !root.classList.contains('ios-running')) return;
      // Preserve the apparent window size when the user interrupts launch.
      const b = panel.getBoundingClientRect(), screen = root.getBoundingClientRect();
      const u = screen.width/402;
      transition(false, b.width < screen.width*.98 ?
        [0,(b.left-screen.left)/u,(b.top-screen.top)/u,b.width/u,b.height/u,52] : null);
    }

    handle.onpointerdown = e => {
      if (e.button !== 0 || !e.isPrimary) return;
      swiped = false;
      handle.setPointerCapture(e.pointerId);
      drag = {x:e.clientX,y:e.clientY,unit:root.getBoundingClientRect().width/402, time:e.timeStamp,dy:0};
    };
    handle.onpointermove = e => {
      if (!drag || !handle.hasPointerCapture(e.pointerId)) return;
      const dy = drag.dy = Math.max(0,(drag.y-e.clientY)/drag.unit);
      if (dy < 4 && !drag.frame) return;
      if (flight.length) finish(true);
      const shrink = .42*(1-Math.exp(-dy/220));
      const dx = Math.min(115,Math.max(-115,(e.clientX-drag.x)/drag.unit));
      drag.frame = [0,201*shrink+dx*.5,255*shrink,402*(1-shrink),874*(1-shrink),58*(1-shrink)];
      if (!reduced.matches) Object.assign(panel.style,shape(drag.frame,root.offsetHeight));
    };
    function release(e) {
      if (!drag) return;
      const {frame, dy, time} = drag;
      const right = (e.clientX-drag.x)/drag.unit;
      drag = null;
      if (e.type === 'pointerup' && right > 54 && dy < 28 && browser.active()) {
        swiped = true;
        if (frame) finish(true);
        browser.back();
        return;
      }
      if (!frame) return;
      swiped = true;
      if (e.type === 'pointerup' && (dy > 72 || (dy > 12 && dy/(e.timeStamp-time) > .45))) {
        minimize();
      } else if (!reduced.matches) {
        const settle = animate(panel,[shape(frame,root.offsetHeight),shape(exit[0],root.offsetHeight)],240);
        settle.effect.updateTiming({easing:'cubic-bezier(.17,.85,.29,1.06)'});
        settle.onfinish = () => { if (flight.includes(settle)) finish(true); };
      }
    }
    handle.onlostpointercapture = handle.onpointerup = handle.onpointercancel = release;
    handle.onclick = e => { if (!swiped || !e.detail) minimize(); };
    return {launch, minimize};
  }
  return {create,browser};
})();
