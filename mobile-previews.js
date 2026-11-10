/* Mobile uses a native scrolling gallery in the document, with one open row. */
window.createMobilePreviewGallery = function ({ entries, applyStyle, watchVideo, releaseVideo,
    animateCaption, finishCaption, framePoster, onChange, onClose }) {
    const breakpoint = matchMedia('(max-width: 600px)');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let active = null;
    const closingRows = new Set();

    function dispose(previous = active) {
        if (!previous || previous.disposed) return;
        previous.disposed = true;
        closingRows.delete(previous);
        if (active === previous) active = null;
        previous.finishExpansion?.();
        previous.cancelCollapse?.();
        finishCaption(previous.title);
        finishCaption(previous.description);
        cancelAnimationFrame(previous.frame);
        previous.observer.disconnect();
        releaseVideo(previous.gallery);
        previous.gallery.remove();
        previous.article.classList.remove('is-inline-expanded');
        previous.article.querySelectorAll('[aria-expanded]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    }

    function close(animate = true, state = active, switching = false) {
        if (!state || state.closing) return;
        const trigger = entries[state.index].trigger;
        const article = state.article;
        state.finishExpansion?.();
        state.closing = true;
        closingRows.add(state);
        const finish = () => {
            if (state.disposed) return;
            const top = article.getBoundingClientRect().top;
            dispose(state);
            if (!switching) {
                window.scrollBy({ top: article.getBoundingClientRect().top - top, behavior: 'instant' });
                trigger.focus({ preventScroll: true });
                onClose();
            }
        };
        if (!animate || reducedMotion.matches || !breakpoint.matches) return finish();

        const card = state.cards[state.localIndex];
        const from = card.getBoundingClientRect();
        const height = state.gallery.getBoundingClientRect().height;
        const shell = article.querySelector('.preview-strip-shell');
        // Measure the actual restored thumbnail before the browser paints.
        // Scroll it into the strip so even the last slide has a visible target.
        const minHeight = article.style.minHeight;
        article.style.minHeight = `${article.getBoundingClientRect().height}px`;
        state.gallery.style.display = 'none';
        article.classList.remove('is-inline-expanded');
        const strip = shell.querySelector('.preview-strip');
        strip.scrollTo({ left: trigger.offsetLeft - strip.firstElementChild.offsetLeft, behavior: 'instant' });
        const to = trigger.getBoundingClientRect();
        const shellStyle = getComputedStyle(shell);
        const collapsedHeight = shell.getBoundingClientRect().height + parseFloat(shellStyle.marginTop) + parseFloat(shellStyle.marginBottom);
        const radius = getComputedStyle(trigger).borderRadius;
        article.classList.add('is-inline-expanded');
        state.gallery.style.display = '';
        article.style.minHeight = minHeight;

        const video = card.querySelector('video');
        const ghost = document.createElement('div');
        ghost.className = 'preview-inline-morph';
        ghost.setAttribute('aria-hidden', 'true');
        ghost.style.background = getComputedStyle(card).backgroundColor;
        const image = document.createElement('img');
        image.src = framePoster(video, card.querySelector('img').src);
        image.alt = '';
        image.style.objectFit = getComputedStyle(card.querySelector('img')).objectFit;
        ghost.append(image);
        // Keep the shrinking card attached to its section as another row above
        // it grows. A fixed overlay would be left floating at the old position.
        ghost.style.position = 'absolute';
        article.append(ghost);
        video?.pause();
        card.style.visibility = 'hidden';
        state.gallery.style.overflow = 'hidden';
        state.gallery.inert = true;
        const options = { duration: 260, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' };
        const origin = article.getBoundingClientRect();
        const bounds = rect => ({ left: `${rect.left - origin.left}px`, top: `${rect.top - origin.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
        const animations = [
            ghost.animate([{ ...bounds(from), borderRadius: getComputedStyle(card).borderRadius },
                { ...bounds(to), borderRadius: radius }], options),
            state.gallery.animate([{ height: `${height}px` }, { height: `${collapsedHeight}px` }], options),
            ...[state.caption, state.actions, ...state.cards.filter(other => other !== card)].map(element =>
                element.animate([{ opacity: 1 }, { opacity: 0 }], { ...options, duration: 140 }))
        ];
        state.cancelCollapse = () => {
            animations.forEach(animation => animation.cancel());
            ghost.remove();
            window.removeEventListener('scroll', finish);
            window.removeEventListener('resize', finish);
        };
        window.addEventListener('scroll', finish, { once: true });
        window.addEventListener('resize', finish, { once: true });
        Promise.all(animations.map(animation => animation.finished)).then(finish).catch(() => {});
    }

    function updatePlayback() {
        const video = active?.gallery.querySelector('video');
        if (!video || active.closing) return;
        if (active.visible && !document.hidden && !reducedMotion.matches) video.play().catch(() => {});
        else video.pause();
    }

    function select(localIndex) {
        const state = active;
        if (!state || state.closing || state.localIndex === localIndex) return;
        releaseVideo(state.gallery);
        state.gallery.querySelector('video')?.remove();
        state.gallery.querySelector('.preview-inline-audio')?.remove();
        state.localIndex = localIndex;
        state.index = state.indices[localIndex];
        const { item, project } = entries[state.index];
        animateCaption(state.title, item.title, true);
        animateCaption(state.description, item.description.join('\n'), true);
        state.cards.forEach((card, index) => card.setAttribute('aria-current', String(index === localIndex)));
        if (item.type === 'video') {
            const media = state.cards[localIndex];
            const video = document.createElement('video');
            video.className = 'preview-media';
            video.controls = false;
            video.muted = video.defaultMuted = true;
            video.loop = video.playsInline = true;
            video.preload = 'auto';
            const thumbnailVideo = entries[state.index].trigger.querySelector('video');
            const startTime = thumbnailVideo?.currentTime || 0;
            video.poster = framePoster(thumbnailVideo, item.thumbnail);
            media.querySelector('img').src = video.poster;
            video.addEventListener('loadedmetadata', () => {
                if (startTime > 0) video.currentTime = Math.min(startTime, Math.max(0, video.duration - 0.05));
            }, { once: true });
            video.setAttribute('aria-label', item.alt || item.title);
            watchVideo(video);
            video.src = item.viewerSrc || item.src;
            media.append(video);
            if (project.slug === 'glance') {
                const audio = document.createElement('button');
                audio.type = 'button';
                audio.className = 'preview-inline-audio';
                audio.textContent = 'Unmute';
                audio.setAttribute('aria-label', 'Unmute Glance video');
                audio.addEventListener('click', () => {
                    video.muted = !video.muted;
                    audio.textContent = video.muted ? 'Unmute' : 'Mute';
                    audio.setAttribute('aria-label', `${audio.textContent} Glance video`);
                });
                state.actions.append(audio);
            }
            updatePlayback();
        }
        onChange(state.index);
    }

    function expandFromThumbnail(state, source) {
        if (reducedMotion.matches || !source || source.rect.width <= 0) return;
        const card = state.cards[state.localIndex];
        const target = card.getBoundingClientRect();
        const ghost = document.createElement('div');
        ghost.className = 'preview-inline-morph';
        ghost.setAttribute('aria-hidden', 'true');
        ghost.style.background = getComputedStyle(card).backgroundColor;
        const image = document.createElement('img');
        image.src = source.poster;
        image.alt = '';
        image.style.objectFit = getComputedStyle(card.querySelector('img')).objectFit;
        ghost.append(image);
        ghost.style.position = 'absolute';
        state.article.append(ghost);
        card.style.visibility = 'hidden';
        state.gallery.style.overflow = 'hidden';
        const options = { duration: 380, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' };
        const origin = state.article.getBoundingClientRect();
        const bounds = rect => ({ left: `${rect.left - origin.left}px`, top: `${rect.top - origin.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
        const animations = [
            ghost.animate([{ ...bounds(source.rect), borderRadius: source.radius },
                { ...bounds(target), borderRadius: getComputedStyle(card).borderRadius }], options),
            state.gallery.animate([{ height: `${source.height}px` },
                { height: `${state.gallery.getBoundingClientRect().height}px` }], options),
            ...[state.caption, state.actions, ...state.cards.filter(other => other !== card)].map(element =>
                element.animate([{ opacity: 0 }, { opacity: 1 }], { ...options, duration: 240, delay: 100 }))
        ];
        const finish = () => {
            animations.forEach(animation => animation.cancel());
            ghost.remove();
            card.style.visibility = '';
            state.gallery.style.overflow = '';
            window.removeEventListener('scroll', finish);
            window.removeEventListener('resize', finish);
            state.finishExpansion = null;
        };
        state.finishExpansion = finish;
        window.addEventListener('scroll', finish, { once: true });
        window.addEventListener('resize', finish, { once: true });
        Promise.all(animations.map(animation => animation.finished)).then(finish).catch(() => {});
    }

    function open(index, reveal = false) {
        const { project, trigger } = entries[index];
        const article = trigger.closest('.preview-project');
        let source;
        for (const row of closingRows) {
            if (row.article === article) dispose(row);
        }
        if (active?.closing) dispose();
        if (active?.article !== article) {
            if (!reveal && !reducedMotion.matches) {
                const shell = article.querySelector('.preview-strip-shell');
                const style = getComputedStyle(shell);
                source = { rect: trigger.getBoundingClientRect(), radius: getComputedStyle(trigger).borderRadius,
                    height: shell.getBoundingClientRect().height + parseFloat(style.marginTop) + parseFloat(style.marginBottom),
                    poster: framePoster(trigger.querySelector('video'), entries[index].item.thumbnail) };
            }
            const top = article.getBoundingClientRect().top;
            if (active) {
                close(true, active, true);
                active = null;
            }
            const indices = entries.flatMap((entry, i) => entry.project === project ? [i] : []);
            const gallery = document.createElement('div');
            gallery.className = 'preview-inline-gallery';
            gallery.setAttribute('role', 'region');
            gallery.setAttribute('aria-label', `${project.title} expanded previews`);
            const rail = document.createElement('div');
            rail.className = 'preview-inline-rail';
            rail.tabIndex = 0;
            rail.setAttribute('aria-label', `${project.title} media`);
            const cards = indices.map((entryIndex, localIndex) => {
                const { item } = entries[entryIndex];
                const card = document.createElement('div');
                card.className = 'preview-inline-media';
                card.tabIndex = 0;
                card.setAttribute('role', 'button');
                card.setAttribute('aria-label', `Collapse ${project.title} previews: ${item.alt || item.title}`);
                applyStyle(card, project, item);
                const image = document.createElement('img');
                image.className = 'preview-media';
                image.classList.toggle('is-book', item.type === 'book');
                image.alt = item.alt || item.title;
                image.loading = 'lazy';
                image.decoding = 'async';
                image.src = item.type === 'video' ? item.thumbnail : item.viewerSrc || item.src;
                card.append(image);
                card.addEventListener('keydown', event => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    close();
                });
                let pointer;
                card.addEventListener('pointerdown', event => {
                    active?.finishExpansion?.();
                    pointer = { x: event.clientX, y: event.clientY, scroll: rail.scrollLeft };
                });
                card.addEventListener('click', event => {
                    const dragged = pointer && (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 10 ||
                        Math.abs(rail.scrollLeft - pointer.scroll) > 10);
                    pointer = null;
                    if (!dragged) close();
                });
                return card;
            });
            rail.append(...cards);
            const caption = document.createElement('div');
            caption.className = 'preview-inline-caption';
            const title = document.createElement('h4');
            const description = document.createElement('p');
            caption.append(title, description);
            const actions = document.createElement('div');
            actions.className = 'preview-inline-actions';
            for (const link of project.links) {
                const a = document.createElement('a');
                a.href = link.href;
                a.textContent = link.label;
                if (link.href.startsWith('https:')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
                actions.append(a);
            }
            gallery.append(rail, caption, actions);
            article.classList.add('is-inline-expanded');
            article.append(gallery);
            const observer = new IntersectionObserver(([entry]) => {
                if (active?.gallery !== gallery) return;
                active.visible = entry.isIntersecting;
                updatePlayback();
            }, { threshold: 0.15 });
            active = { article, gallery, rail, cards, indices, title, description, caption, actions,
                observer, index, localIndex: -1, visible: false, frame: 0 };
            observer.observe(rail);
            article.querySelectorAll('[aria-expanded]').forEach(button => button.setAttribute('aria-expanded', 'true'));
            window.scrollBy({ top: article.getBoundingClientRect().top - top, behavior: 'instant' });
            const state = active;
            rail.addEventListener('scroll', () => {
                if (active !== state || state.frame) return;
                state.frame = requestAnimationFrame(() => {
                    state.frame = 0;
                    if (active !== state) return;
                    const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
                    select(Math.max(0, Math.min(cards.length - 1, Math.round(rail.scrollLeft / step))));
                });
            }, { passive: true });
            rail.addEventListener('keydown', event => {
                if (event.key === 'Escape') return close();
                if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
                event.preventDefault();
                const next = Math.max(0, Math.min(cards.length - 1, state.localIndex + (event.key === 'ArrowRight' ? 1 : -1)));
                rail.scrollTo({ left: cards[next].offsetLeft - cards[0].offsetLeft,
                    behavior: reducedMotion.matches ? 'instant' : 'smooth' });
            });
        }
        const localIndex = active.indices.indexOf(index);
        active.rail.scrollTo({ left: active.cards[localIndex].offsetLeft - active.cards[0].offsetLeft, behavior: 'instant' });
        select(localIndex);
        if (reveal) article.scrollIntoView({ block: 'start', behavior: 'instant' });
        else expandFromThumbnail(active, source);
    }

    function updateTriggers() {
        for (const trigger of document.querySelectorAll('.preview-thumbnail[aria-haspopup], .preview-project-title, .preview-thumbnail[aria-expanded]')) {
            if (breakpoint.matches) { trigger.removeAttribute('aria-haspopup'); trigger.setAttribute('aria-expanded', 'false'); }
            else { trigger.removeAttribute('aria-expanded'); trigger.setAttribute('aria-haspopup', 'dialog'); }
        }
    }
    breakpoint.addEventListener('change', () => {
        for (const row of closingRows) dispose(row);
        close(false);
        updateTriggers();
    });
    document.addEventListener('visibilitychange', updatePlayback);
    reducedMotion.addEventListener('change', updatePlayback);
    updateTriggers();
    return { matches: () => breakpoint.matches, isOpen: () => !!active,
        isClosing: () => !!active?.closing, current: () => active?.index, open, close };
};
