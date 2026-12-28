// Each Figma frame takes one advance. The transition belongs to the
// destination on the way in and to the departing frame on the way back.
const propel = (() => {
  const spec = 'images/propel/spec.webp';
  const projects = [
    {
      slug: 'propel-wallet', title: 'Propel', description: 'Food Stamp Wallet',
      // Slides 3–9 are intentionally title-only in the source deck.
      frames: [
        {label: 'Food Stamp Wallet', heading: 'Food Stamp\nWallet'},
        ...['Before & Goals', 'Opportunities', 'Explorations', 'Final vision', 'Small details', 'Results']
          .map(label => ({label, heading: label, inset: true}))
      ]
    },
    {
      slug: 'propel-shepherd', title: 'Propel', description: 'Shepherd',
      cover: 'images/propel/editor.webp',
      // Slides 30–40. Only the spec is reused at two different scales.
      frames: [
        {label: 'Shepherd', heading: 'Shepherd'},
        {label: 'First iteration', caption: 'First iteration', src: 'images/propel/editor.webp',
          alt: 'The original editor with a Markdown specification and a chat panel side by side'},
        {label: 'Initial update · New task', caption: 'Initial update', src: 'images/propel/welcome.webp',
          alt: 'A new task starts with a choice to brainstorm with AI or write a specification'},
        {label: 'Initial update · Specification', caption: 'Initial update', src: spec,
          alt: 'A conversation about floating navigation alongside a specification ready to build'},
        {label: 'Ready to build', src: spec, transition: 'zoom', zoomed: true,
          alt: 'The specification in detail, with Start build as the suggested next step'},
        {label: 'Address feedback', src: 'images/propel/review.webp', cropped: true,
          alt: 'Overview showing feedback to address and a history of changes'},
        {label: 'Artifacts', src: 'images/propel/artifacts.webp', cropped: true, transition: 'fade',
          alt: 'Artifacts grouped by experiment document, variable and experiment'},
        {label: 'Results', src: 'images/propel/results.webp', cropped: true, transition: 'fade',
          alt: 'Experiment results by metric, with the underlying values withheld'},
        {label: 'Analyze experiment', src: 'images/propel/analysis.webp', cropped: true, transition: 'fade',
          alt: 'A suggested next step to analyze the experiment appears above the results'},
        {label: 'Recommendation', src: 'images/propel/recommendation.webp', cropped: true,
          alt: 'A recommendation with two rollout options and a field for follow-up questions'},
        {label: 'Reflections', caption: 'Reflections', reflections: [
          'It’s fun to move fast, but it’s still helpful to ask simple questions',
          'It’s okay to not plan too far ahead',
          'Stay flexible'
        ]}
      ]
    }
  ];

  function element(className, text) {
    const node = document.createElement('div');
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function screen(frame, miniature) {
    const image = new Image();
    image.className = 'propel-screen';
    image.alt = frame.alt;
    image.draggable = false;
    if (miniature) image.loading = 'lazy';
    image.src = '../' + frame.src;
    return image;
  }

  function compose(frame, previous, miniature = false) {
    const canvas = element('propel-canvas');
    if (frame.heading) {
      const title = element('propel-title', frame.heading);
      if (frame.inset) title.classList.add('propel-inset');
      canvas.append(title);
    }
    if (frame.caption) canvas.append(element('propel-caption', frame.caption));
    if (frame.reflections) {
      const group = element('propel-reflections');
      for (const line of frame.reflections) group.append(element('propel-point', line));
      canvas.append(group);
    }
    if (frame.src) {
      const shot = element('propel-window');
      const image = screen(frame, miniature);
      if (frame.cropped) shot.classList.add('propel-crop');
      if (frame.zoomed) canvas.classList.add('propel-zoomed');
      if (previous) {
        const forward = frame.position > previous.position;
        const transition = forward ? frame.transition : previous.transition;
        if (transition === 'zoom') {
          canvas.classList.add('propel-zoom');
          if (forward) {
            const caption = element('propel-caption', previous.caption);
            caption.setAttribute('aria-hidden', 'true');
            canvas.append(caption);
          }
        }
        if (transition === 'fade') {
          // Leave the old screen in place until the next one has decoded.
          const old = screen(previous);
          old.alt = '';
          shot.append(old);
          image.classList.add('propel-pending');
          image.decode().then(() => {
            image.classList.replace('propel-pending', 'propel-fade');
          }, () => {
            old.remove();
            image.classList.remove('propel-pending');
          });
          image.addEventListener('animationend', () => old.remove(), {once: true});
        }
      }
      shot.append(image);
      canvas.append(shot);
    }
    return canvas;
  }

  function render(stage, slide, count, previous) {
    const animate = previous?.project === slide.project &&
      Math.abs(slide.position - previous.position) === 1 && !portfolioMotion.reducedMotion.matches;
    stage.append(compose(slide, animate ? previous : null));
    const next = slide.project.frames[slide.position + 1];
    if (next?.src && next.src !== slide.src) {
      const preload = new Image();
      preload.src = '../' + next.src;
    }
  }

  function preview(slug, position) {
    const project = projects.find(p => p.slug === slug);
    return compose(project.frames[position], null, true);
  }

  return {projects, render, preview};
})();
