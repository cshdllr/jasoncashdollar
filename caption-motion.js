// The lightbox, inline galleries and portfolio slides share one caption style.
// Keep the settings object live so edits in the lightbox tuner apply immediately.
const portfolioMotion = (() => {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const motionDefaults = { duration: 420, easing: 'smooth', scale: 0.9, captionDuration: 320, captionLift: 6, captionStagger: 8, captionBlur: 2 };
    const motionEasings = {
        smooth: 'cubic-bezier(.22, 1, .36, 1)',
        gentle: 'cubic-bezier(.4, 0, .2, 1)',
        even: 'linear'
    };
    const motionSettings = { ...motionDefaults };
    try {
        const saved = JSON.parse(localStorage.getItem('portfolio-viewer-motion'));
        if (saved && Number.isFinite(saved.duration) && saved.duration >= 200 && saved.duration <= 1000
            && Number.isFinite(saved.scale) && saved.scale >= 0.8 && saved.scale <= 1
            && Object.hasOwn(motionEasings, saved.easing)) {
            Object.assign(motionSettings, { duration: saved.duration, scale: saved.scale, easing: saved.easing });
        }
        for (const [key, min, max] of [['captionDuration', 160, 700], ['captionLift', 0, 16], ['captionStagger', 0, 20], ['captionBlur', 0, 6]]) {
            if (Number.isFinite(saved?.[key]) && saved[key] >= min && saved[key] <= max) motionSettings[key] = saved[key];
        }
    } catch { /* Storage may be unavailable in a local file preview. */ }

    const captionTransitions = new Map();
    const captionSegmenter = typeof Intl.Segmenter === 'function'
        ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

    function captionLayer(text) {
        const layer = document.createElement('span');
        layer.className = 'preview-text-layer';
        layer.setAttribute('aria-hidden', 'true');
        // Keep words intact for natural wrapping, but animate complete graphemes
        // so accents and emoji never get split into separate moving pieces.
        for (const token of text.split(/(\s+)/u)) {
            if (/^\s+$/u.test(token)) { layer.append(token); continue; }
            const word = document.createElement('span');
            word.className = 'preview-text-word';
            const characters = captionSegmenter
                ? Array.from(captionSegmenter.segment(token), part => part.segment) : Array.from(token);
            for (const character of characters) {
                const letter = document.createElement('span');
                letter.className = 'preview-text-letter';
                letter.textContent = character;
                word.append(letter);
            }
            layer.append(word);
        }
        return layer;
    }

    function settleCaptions() {
        for (const finish of captionTransitions.values()) finish();
    }

    function animateCaptionText(element, text, animate, settings = motionSettings) {
        const previous = element.dataset.captionText || '';
        if (animate && previous === text) return;
        captionTransitions.get(element)?.();
        element.dataset.captionText = text;
        if (!animate || reducedMotion.matches || !text) {
            element.textContent = text;
            return;
        }
        const oldWidth = element.getBoundingClientRect().width;
        const accessible = document.createElement('span');
        accessible.className = 'preview-text-accessible';
        accessible.textContent = text;
        const outgoing = captionLayer(previous);
        outgoing.classList.add('is-exiting');
        outgoing.style.width = `${oldWidth}px`;
        const incoming = captionLayer(text);
        element.replaceChildren(accessible, incoming, outgoing);
        const { captionDuration: duration, captionLift: lift, captionStagger: stagger, captionBlur: blur } = settings;
        const animations = [];
        for (const [layer, entering] of [[outgoing, false], [incoming, true]]) {
            const letters = [...layer.querySelectorAll('.preview-text-letter')];
            // Bound the wave so longer captions never take seconds to finish.
            const step = Math.min(stagger, (settings.captionWave ?? 120) / Math.max(1, letters.length - 1));
            letters.forEach((letter, index) => {
                const clear = { transform: 'translateY(0)', opacity: 1, filter: 'blur(0px)' };
                const shifted = { transform: `translateY(${entering ? lift : -lift}px)`, opacity: 0, filter: `blur(${blur}px)` };
                animations.push(letter.animate(entering ? [shifted, clear] : [clear, shifted], {
                    duration: entering ? duration : duration * 0.55,
                    delay: (entering ? 45 : 0) + index * step * (entering ? 1 : 0.5),
                    easing: settings.captionEasing ?? motionEasings[settings.easing],
                    fill: 'both'
                }));
            });
        }
        const finish = () => {
            if (captionTransitions.get(element) !== finish) return;
            captionTransitions.delete(element);
            outgoing.remove();
            animations.forEach(animation => animation.cancel());
        };
        captionTransitions.set(element, finish);
        Promise.all(animations.map(animation => animation.finished)).then(finish).catch(() => {});
    }

    return {
        reducedMotion, motionDefaults, motionEasings, motionSettings,
        captionTransitions, captionSegmenter, animateCaptionText, settleCaptions
    };
})();
