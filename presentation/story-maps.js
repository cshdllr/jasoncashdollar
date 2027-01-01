// Offline Web Mercator view. The two layers share a center at 40°N, 105°W
// and 5.12 display points per degree of longitude at the opening scale.
// NASA Earth Observatory, Blue Marble Next Generation (August, shaded relief)
// https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/
// Natural Earth 1:50m admin 0 and 1 boundary lines, simplified for this scale.
// https://www.naturalearthdata.com/
const storyMaps = (() => {
  const satellite = 'images/ig-fundraisers/home/americas.webp';
  const borders = 'images/ig-fundraisers/home/americas-borders.svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n,limit) => Math.min(limit,Math.max(-limit,n));
  const zoomLevel = z => Math.min(4,Math.max(.8,z));

  function create(icon) {
    const screen = document.createElement('div');
    screen.className = 'sm-screen';
    screen.innerHTML = `
      <div class="sm-map" role="group" tabindex="0" aria-label="Satellite map centered on Colorado"
           aria-description="Drag or use arrow keys to pan. Use plus and minus to zoom, or Home to return to Colorado.">
        <div class="sm-pan">
          <div class="sm-atlas" aria-hidden="true">
            <img src="../${satellite}" alt="" draggable="false">
            <img src="../${borders}" alt="" draggable="false">
            <span style="left:50%;top:39%">Canada</span>
            <span style="left:51.8%;top:58.7%">Mexico</span>
            <span style="left:68%;top:67.5%">Colombia</span>
            <span style="left:67.5%;top:74.5%">Peru</span>
            <span style="left:79%;top:74%">Brazil</span>
          </div>
          <div class="sm-position" role="img" aria-label="My location in Colorado"></div>
        </div>
      </div>
      <button class="sm-place" type="button">
        <img src="../${icon}" alt="" draggable="false">Colorado, USA
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7.25"/>
          <path d="m15.4 15.4 5.4 5.4M6.9 10h6.2"/><path class="sm-plus" d="M10 6.9v6.2"/>
        </svg>
      </button>
      <span class="sm-credit">NASA · Natural Earth</span>
      <button class="sm-recenter" type="button" aria-label="Recenter on Colorado and restore the original zoom">
        <svg aria-hidden="true" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16"/><circle cx="16" cy="16" r="5.5"/></svg>
      </button>`;
    const map = screen.querySelector('.sm-map');
    const pan = screen.querySelector('.sm-pan');
    const place = screen.querySelector('.sm-place');
    const pointers = new Map();
    let x, y, zoom, flight;

    function draw(left,top,z) {
      // Keep the 880 × 1120 map covering the entire 402 × 874 display.
      x = clamp(left,440*z-201);
      y = clamp(top,560*z-437);
      pan.style.transform = 'translate(' + x/4.02 + '%,' + y/8.74 + '%)';
      if (zoom === z) return;
      zoom = z;
      pan.style.setProperty('--sm-zoom',z);
      const closer = z >= 2;
      place.classList.toggle('sm-close',closer);
      place.setAttribute('aria-label', closer ? 'Colorado, USA. Zoom out' : 'Colorado, USA. Zoom in');
    }

    function fly(left,top,z) {
      cancelAnimationFrame(flight);
      if (reduced.matches) return draw(left,top,z);
      const start = performance.now(), x0 = x, y0 = y, z0 = zoom;
      function frame(time) {
        const t = Math.min(1,Math.max(0,(time-start)/420));
        const f = 1-(1-t)**4;
        draw(x0+(left-x0)*f, y0+(top-y0)*f, z0+(z-z0)*f);
        if (t < 1) flight = requestAnimationFrame(frame);
      }
      flight = requestAnimationFrame(frame);
    }

    function point(e) {
      const rect = map.getBoundingClientRect();
      return {x:(e.clientX-rect.left)*402/rect.width-201, y:(e.clientY-rect.top)*874/rect.height-437};
    }
    function gesture() {
      const [a,b=a] = pointers.values();
      return {x:(a.x+b.x)/2, y:(a.y+b.y)/2, distance:Math.hypot(a.x-b.x,a.y-b.y)};
    }
    function zoomAt(anchor,level,animate,center=anchor) {
      const z = zoomLevel(level);
      const update = animate ? fly : draw;
      update(center.x+(x-anchor.x)*z/zoom,center.y+(y-anchor.y)*z/zoom,z);
    }

    map.onpointerdown = e => {
      if (e.button !== 0 || pointers.size >= 2) return;
      cancelAnimationFrame(flight);
      map.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,point(e));
    };
    map.onpointermove = e => {
      if (!pointers.has(e.pointerId)) return;
      const before = gesture();
      pointers.set(e.pointerId,point(e));
      const after = gesture();
      zoomAt(before, before.distance ? zoom*after.distance/before.distance : zoom, false, after);
    };
    map.onlostpointercapture = e => pointers.delete(e.pointerId);
    map.ondblclick = e => zoomAt(point(e),zoom*2,true);
    map.onwheel = e => {
      e.preventDefault();
      cancelAnimationFrame(flight);
      zoomAt(point(e),zoom*Math.exp(-e.deltaY*(e.ctrlKey ? .01 : .002)),false);
    };
    map.onkeydown = e => {
      const move = {ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]};
      const key = e.key;
      if (move[key]) fly(x+move[key][0],y+move[key][1],zoom);
      else if (key === 'Home' || key === '0') fly(0,0,1);
      else if (['+','=','-'].includes(key)) zoomAt({x:0,y:0},zoom*(key === '-' ? .67 : 1.5),true);
      else return;
      e.preventDefault();
    };
    place.onclick = () => fly(0,0,zoom >= 2 ? 1 : 3.25);
    screen.querySelector('.sm-recenter').onclick = () => fly(0,0,1);
    return {
      screen,
      show() { draw(0,0,1); },
      hide() { cancelAnimationFrame(flight); pointers.clear(); }
    };
  }
  return {create};
})();
