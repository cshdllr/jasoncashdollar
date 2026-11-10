// Exercise the gallery lifecycle without depending on a browser's media decoder.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
class Element {
    constructor(tag = 'div') {
        this.tag = tag; this.children = []; this.attrs = {}; this.events = {};
        this.className = ''; this.scrollLeft = 0; this.paused = true; this.style = {};
        this.classList = {
            contains: name => this.className.split(' ').includes(name),
            add: name => { if (!this.classList.contains(name)) this.className += ` ${name}`; },
            remove: name => { this.className = this.className.split(' ').filter(c => c !== name).join(' '); },
            toggle: (name, value) => value ? this.classList.add(name) : this.classList.remove(name)
        };
    }
    append(...elements) { elements.forEach(e => { e.parent = this; this.children.push(e); }); }
    remove() { this.parent.children = this.parent.children.filter(e => e !== this); }
    setAttribute(name, value) { this.attrs[name] = value; }
    removeAttribute(name) { delete this.attrs[name]; }
    addEventListener(name, callback) { this.events[name] = callback; }
    querySelectorAll(selector) {
        return this.children.flatMap(e => [
            ...((selector.startsWith('.') ? e.classList.contains(selector.slice(1)) :
                selector === '[aria-expanded]' ? 'aria-expanded' in e.attrs : e.tag === selector) ? [e] : []),
            ...e.querySelectorAll(selector)
        ]);
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0]; }
    closest() { return this.parent?.classList.contains('preview-project') ? this.parent : this.parent?.closest(); }
    getBoundingClientRect() { return { top: 100, left: 24, width: 132, height: 82 }; }
    animate() { animations++; return { cancel() {}, finished: Promise.resolve() }; }
    get offsetLeft() { return 24 + (this.parent?.children.indexOf(this) || 0) * 354; }
    get firstElementChild() { return this.children[0]; }
    scrollTo({ left }) { this.scrollLeft = left; }
    focus() { this.focused = true; }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
}
const root = new Element();
const entries = [];
for (const [slug, types] of [['instagram', ['video', 'video', 'image']], ['facebook', ['image', 'image']]]) {
    const article = new Element(); article.className = 'preview-project'; root.append(article);
    const shell = new Element(); shell.className = 'preview-strip-shell'; article.append(shell);
    const strip = new Element(); strip.className = 'preview-strip'; shell.append(strip);
    const project = { slug, title: slug, links: [] };
    types.forEach((type, i) => {
        const trigger = new Element('button'); trigger.setAttribute('aria-expanded', 'false'); strip.append(trigger);
        entries.push({ project, trigger, item: { type, title: `${slug} ${i}`, description: ['Description'],
            thumbnail: `${slug}-${i}.jpg`, src: `${slug}-${i}.${type === 'video' ? 'mp4' : 'png'}` } });
    });
}
const queries = new Map();
let frame, changes = [], closes = 0, released = 0, animations = 0, captions = [];
const observers = [];
const window = { scrollBy() {}, addEventListener() {}, removeEventListener() {} };
vm.runInNewContext(readFileSync(join(__dirname, '../mobile-previews.js'), 'utf8'), {
    window,
    document: { body: root, createElement: tag => new Element(tag), querySelectorAll: () => entries.map(e => e.trigger), addEventListener() {}, hidden: false },
    getComputedStyle: () => ({ marginTop: '0', marginBottom: '0', borderRadius: '8px', objectFit: 'contain', backgroundColor: '#eee' }),
    matchMedia(query) {
        if (!queries.has(query)) queries.set(query, { matches: query.includes('max-width'), addEventListener(name, callback) { this.change = callback; } });
        return queries.get(query);
    },
    IntersectionObserver: class {
        constructor(callback) { this.callback = callback; observers.push(this); }
        observe() {} disconnect() { this.disconnected = true; }
    },
    requestAnimationFrame(callback) { frame = callback; return 1; }, cancelAnimationFrame() { frame = null; }
});
(async () => {
const gallery = window.createMobilePreviewGallery({ entries, applyStyle() {}, watchVideo() {},
    animateCaption(element, text, animate) { element.textContent = text; captions.push({ text, animate }); },
    finishCaption() {}, framePoster: (video, fallback) => fallback,
    releaseVideo(container) { if (container.querySelector('video')) { released++; container.querySelector('video').pause(); } },
    onChange: index => changes.push(index), onClose: () => closes++ });
gallery.open(1);
assert.equal(gallery.current(), 1, 'tapped media opens, not always the first item');
assert.equal(root.querySelectorAll('.preview-inline-gallery').length, 1);
assert.equal(root.querySelector('.preview-inline-rail').scrollLeft, 354);
assert.equal(root.querySelectorAll('video').length, 1);
assert.ok(animations > 0, 'expanding animates the card and row height');
assert.equal(root.querySelectorAll('.preview-inline-count').length, 0);
observers[0].callback([{ isIntersecting: true }]);
assert.equal(root.querySelector('video').paused, false);
observers[0].callback([{ isIntersecting: false }]);
assert.equal(root.querySelector('video').paused, true, 'offscreen media pauses');
const rail = root.querySelector('.preview-inline-rail');
rail.scrollLeft = 708; rail.events.scroll(); frame();
assert.equal(gallery.current(), 2);
assert.ok(captions.some(caption => caption.text === 'instagram 2' && caption.animate), 'swiping uses animated captions');
assert.equal(root.querySelectorAll('video').length, 0, 'swiping to a photo releases video');
gallery.open(3);
assert.equal(root.querySelectorAll('.preview-inline-gallery').length, 2, 'outgoing row remains mounted while it shrinks');
assert.equal(root.querySelectorAll('.preview-inline-gallery').filter(row => row.inert).length, 1, 'only the incoming row is interactive');
await new Promise(setImmediate);
assert.equal(root.querySelectorAll('.preview-inline-gallery').length, 1, 'only one project expands');
assert.equal(closes, 0, 'switching projects must not close the new permalink');
assert.equal(entries[0].trigger.closest().classList.contains('is-inline-expanded'), false);
assert.equal(observers[0].disconnected, true);
assert.equal(gallery.current(), 3);
const photo = root.querySelector('.preview-inline-media');
photo.events.pointerdown({ clientX: 50, clientY: 150 });
photo.events.click({ clientX: 10, clientY: 150 });
assert.equal(gallery.isOpen(), true, 'a swipe must not collapse the row');
photo.events.pointerdown({ clientX: 50, clientY: 150 });
photo.events.click({ clientX: 50, clientY: 150 });
assert.equal(gallery.isClosing(), true, 'tap starts the reverse animation');
assert.equal(gallery.isOpen(), true, 'the gallery stays mounted until the animation finishes');
await new Promise(setImmediate);
assert.equal(gallery.isOpen(), false);
assert.equal(entries[3].trigger.focused, true);
assert.equal(closes, 1);
gallery.open(0);
root.querySelector('.preview-inline-media').events.click({ clientX: 50, clientY: 150 });
await new Promise(setImmediate);
assert.equal(gallery.isOpen(), false, 'tapping a video also collapses');
gallery.open(0);
gallery.close();
gallery.open(3);
await new Promise(setImmediate);
assert.equal(gallery.current(), 3, 'opening another project interrupts collapse safely');
assert.equal(root.querySelectorAll('.preview-inline-morph').length, 0);
queries.get('(prefers-reduced-motion: reduce)').matches = true;
gallery.close();
assert.equal(gallery.isOpen(), false, 'reduced motion closes immediately');
queries.get('(prefers-reduced-motion: reduce)').matches = false;
gallery.open(0);
gallery.open(3);
await new Promise(setImmediate);
const closesBeforeSwitch = closes;
gallery.open(0);
assert.equal(root.querySelectorAll('.preview-inline-gallery').length, 2, 'Facebook animates closed when opening Instagram above it');
await new Promise(setImmediate);
assert.equal(gallery.current(), 0);
assert.equal(root.querySelectorAll('.preview-inline-gallery').length, 1);
assert.equal(closes, closesBeforeSwitch);
queries.get('(max-width: 600px)').matches = false;
queries.get('(max-width: 600px)').change();
assert.equal(gallery.isOpen(), false, 'desktop breakpoint cleans up inline media');
assert.equal(entries[0].trigger.attrs['aria-haspopup'], 'dialog');
assert.ok(released >= 2);
assert.deepEqual(changes, [1, 2, 3, 0, 0, 3, 0, 3, 0]);
console.log('PASS: expansion/collapse animation, animated captions, photo/video tap collapse, swipe protection, one expanded project, playback, cleanup, desktop breakpoint');
})().catch(error => { console.error(error); process.exitCode = 1; });
