// The library stays in place under a black curtain. Only the current photo
// leaves its cell, so the return target follows any swipes in the viewer.
function storyPhotoViewer(library, detail, thumbs) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const track = detail.querySelector('.sp-track');
  const shade = detail.querySelector('.sp-shade');
  const frames = thumbs.map(button => button.querySelector('img').cloneNode());
  const pitch = 110; // one viewport plus the 10% gap between photos
  let items, current, drag, finish;
  const photo = () => frames[items[current]];
  const tile = () => thumbs[items[current]];

  // Set the resting state first. A new touch can finish any in-flight
  // transition synchronously, including a cancelled pull or rapid paging.
  function animate(target, from, to, duration, done, fade) {
    if (reduced.matches) return done?.();
    const motion = target.animate([from,to], {
      duration, easing: 'cubic-bezier(.21,.77,.2,1)', fill: 'both'
    });
    const backdrop = fade && shade.animate({opacity:fade}, {duration:160,fill:'both'});
    finish = motion.onfinish = () => {
      finish = motion.onfinish = null;
      motion.cancel();
      backdrop?.cancel();
      done?.();
    };
  }

  // A centered, uniformly scaled image behind a changing crop matches both
  // the square thumbnail and the uncropped portrait or landscape photograph.
  function thumbnail() {
    const dest = tile().getBoundingClientRect();
    const full = photo().getBoundingClientRect();
    const scale = Math.max(dest.width/full.width, dest.height/full.height);
    const dx = (dest.left+dest.width/2-full.left-full.width/2)/full.width;
    const dy = (dest.top+dest.height/2-full.top-full.height/2)/full.height;
    const cropX = 50*(1-dest.width/(full.width*scale));
    const cropY = 50*(1-dest.height/(full.height*scale));
    return {
      transform: `translate(${dx*100}%,${dy*100}%) scale(${scale})`,
      clipPath: `inset(${cropY}% ${cropX}% round 2%)`
    };
  }
  const fullSize = {transform:'translate(0%,0%) scale(1)',clipPath:'inset(0% 0% round 0%)'};
  const offset = (pull=0) => `translateX(${-current*pitch+pull}%)`;

  function select(pos) {
    current = pos;
    track.style.transform = offset();
    items.forEach((i,j) => {
      frames[i].setAttribute('aria-hidden', j !== pos);
      thumbs[i].style.opacity = j === pos ? '0' : '';
    });
    detail.setAttribute('aria-label', `${photo().alt}. Photo ${pos+1} of ${items.length}`);
  }

  function open(index) {
    finish?.();
    drag = null;
    if (!detail.hidden) tile().style.opacity = '';
    items = thumbs.map((_,i) => i).filter(i => !thumbs[i].hidden);
    track.replaceChildren(...items.map(i => frames[i]));
    library.inert = true;
    detail.hidden = false;
    select(items.indexOf(index));
    detail.focus({preventScroll:true});
    animate(photo(),thumbnail(),fullSize,355,null,[0,1]);
  }

  function page(step) {
    const from = track.style.transform;
    select(Math.max(0,Math.min(items.length-1,current+step)));
    const to = track.style.transform;
    if (from !== to) animate(track,{transform:from},{transform:to},340);
  }

  function release(close) {
    const image = photo();
    const start = {...fullSize,transform:image.style.transform || fullSize.transform};
    const opacity = Number(shade.style.opacity || 1);
    image.style.transform = shade.style.opacity = '';
    animate(image,start,close ? thumbnail() : fullSize,close ? 295 : 270,() => {
      if (!close) return;
      detail.hidden = true;
      library.inert = false;
      tile().style.opacity = '';
      tile().focus({preventScroll:true});
    },[opacity,close ? 0 : 1]);
  }

  detail.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    finish?.();
    if (detail.hidden) return;
    detail.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, time:e.timeStamp, width:detail.getBoundingClientRect().width};
  };
  detail.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const dx = (e.clientX-drag.x)/drag.width, dy = (e.clientY-drag.y)/drag.width;
    if (!drag.axis && Math.hypot(dx,dy) < .014) return;
    drag.axis ||= Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (drag.axis === 'x') {
      const edge = dx > 0 ? current === 0 : current === items.length-1;
      const pull = edge ? dx/(2+Math.abs(dx)*4) : Math.max(-1.1,Math.min(1.1,dx));
      track.style.transform = offset(pull*100);
    } else {
      const progress = Math.min(1,Math.max(0,dy));
      const scale = 1-.43*progress**1.6;
      const y = Math.max(0,dy)*drag.width;
      photo().style.transform = `translate(${dx*80}%,${y}px) scale(${scale})`;
      shade.style.opacity = 1-.94*progress**1.7;
    }
  };
  function end(e) {
    if (drag?.id !== e.pointerId) return;
    const {x,y,time,width,axis} = drag;
    drag = null;
    const dx = (e.clientX-x)/width, dy = (e.clientY-y)/width;
    const up = e.type === 'pointerup';
    const flick = distance => distance > .055 && distance/Math.max(1,e.timeStamp-time) > .0011;
    if (axis === 'x') {
      const change = up && (Math.abs(dx) > .22 || flick(Math.abs(dx)));
      page(change ? -Math.sign(dx) : 0);
    } else if (axis === 'y') {
      release(up && (dy > .19 || flick(dy)));
    } else if (up) {
      const bounds = photo().getBoundingClientRect();
      if (y < bounds.top || y > bounds.bottom) release(true);
    }
  }
  detail.onpointerup = detail.onpointercancel = detail.onlostpointercapture = end;

  function key(e) {
    if (detail.hidden || !['Escape','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key)) return false;
    finish?.();
    if (!detail.hidden && !drag) {
      if (e.key === 'Escape' || e.key === 'ArrowDown') release(true);
      else page(e.key === 'ArrowRight' ? 1 : -1);
    }
    return true;
  }
  return {open,key};
}
