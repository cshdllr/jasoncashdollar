// The deck uses the shared caption animation with its own presentation defaults.
const deckMotion = (() => {
  const {motionEasings, reducedMotion, animateCaptionText} = portfolioMotion;
  const panel = byId('motion-panel');
  const toggle = byId('toggle-motion');
  const fields = byId('motion-fields');
  const tabs = byId('motion-groups').querySelectorAll('button');
  const replay = byId('motion-replay');
  const storageKey = 'presentation-motion-v1';
  const easings = {
    glide: ['Glide', 'cubic-bezier(.22, .65, .3, 1)'],
    out: ['Ease out', 'ease-out'],
    smooth: ['Smooth', motionEasings.smooth],
    gentle: ['Ease in-out', motionEasings.gentle],
    pop: ['Pop', 'cubic-bezier(.22, .85, .32, 1.08)'],
    even: ['Linear', motionEasings.even]
  };
  const range = (label, initial, min, max, step, unit = 'ms') => ({label, initial, min, max, step, unit});
  const groups = {
    phones: {
      duration: range('Duration', 1220, 100, 1600, 10),
      stagger: range('Stagger', 480, 0, 1000, 10),
      lift: range('Rise', 90, 0, 300, 5, '%'),
      easing: {label: 'Easing', initial: 'glide'}
    },
    timeline: {
      lineDuration: range('Line duration', 550, 100, 1600, 10),
      lineEasing: {label: 'Line easing', initial: 'out'},
      nameDelay: {...range('Name delay', 400, 0, 2000, 10), help: 'Time from the start of the line to the start of the name'},
      nameDuration: range('Name duration', 600, 100, 1600, 10),
      nameEasing: {label: 'Name easing', initial: 'pop'}
    },
    captions: {
      duration: range('Duration', 700, 100, 1200, 10),
      stagger: range('Letter stagger', 12, 0, 32, 1),
      lift: range('Rise', 8, 0, 24, 1, 'px'),
      blur: range('Blur', 4, 0, 8, .5, 'px'),
      easing: {label: 'Easing', initial: 'smooth'}
    }
  };
  let saved = {};
  let persistent = true;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); }
  catch { persistent = false; }
  const settings = {};
  for (const [group, controls] of Object.entries(groups)) {
    settings[group] = {};
    for (const [key, field] of Object.entries(controls)) {
      const value = saved?.[group]?.[key];
      const valid = field.unit ? Number.isFinite(value) && value >= field.min && value <= field.max
        : typeof value === 'string' && Object.hasOwn(easings, value);
      settings[group][key] = valid ? value : field.initial;
    }
  }

  const captions = {};
  function apply() {
    const {phones, timeline, captions: text} = settings;
    const style = document.documentElement.style;
    style.setProperty('--phone-time', phones.duration + 'ms');
    style.setProperty('--phone-stagger', phones.stagger + 'ms');
    style.setProperty('--phone-lift', phones.lift / 100);
    style.setProperty('--phone-ease', easings[phones.easing][1]);
    style.setProperty('--line-time', timeline.lineDuration + 'ms');
    style.setProperty('--line-ease', easings[timeline.lineEasing][1]);
    style.setProperty('--name-time', timeline.nameDuration + 'ms');
    style.setProperty('--name-delay', timeline.nameDelay + 'ms');
    style.setProperty('--name-ease', easings[timeline.nameEasing][1]);
    Object.assign(captions, {
      captionDuration: text.duration, captionStagger: text.stagger,
      captionLift: text.lift, captionBlur: text.blur, captionEasing: easings[text.easing][1],
      // Scale the lightbox's 120ms limit with the stagger for long lines.
      captionWave: 15 * text.stagger
    });
  }
  apply();

  let group = 'phones';
  let replayTimer;
  let statusTimer;
  function status(message) {
    clearTimeout(statusTimer);
    byId('motion-status').textContent = message || (reducedMotion.matches ? 'Animations paused by Reduce Motion'
      : persistent ? 'Saved in this browser' : 'Changes last until you reload');
    if (message) statusTimer = setTimeout(() => status(), 2200);
    replay.disabled = reducedMotion.matches;
  }

  // Each sample uses the same animation as its full-size counterpart.
  const samplePhones = byId('sample-phones');
  const sampleTimeline = byId('sample-timeline');
  const sampleCaptions = byId('sample-captions');
  sampleTimeline.firstElementChild.textContent = builds[0].name;
  sampleTimeline.lastElementChild.textContent = builds[0].year;
  const examples = ['Creating a fundraiser', 'Viewing a fundraiser'];
  function preview(onSlide) {
    clearTimeout(replayTimer);
    if (panel.hidden) return;
    const slide = slides[current];
    const live = onSlide && !reducedMotion.matches;
    if (group === 'phones') {
      if (!samplePhones.children.length) {
        for (const src of [
          'images/ig-fundraisers/ig-creating.png',
          'images/ig-fundraisers/ig-donating.png',
          'images/ig-fundraisers/ig-creation-flow.png'
        ]) {
          const image = new Image();
          image.alt = '';
          image.src = asset(src);
          samplePhones.append(image);
        }
      }
      playEntrance(samplePhones.children, 'phone-enter');
      if (live && hasPhones(slide)) playPhones(slide);
    } else if (group === 'timeline') {
      const rows = [sampleTimeline];
      if (live && slide.id === 'timeline') rows.push(builds[revealed - 1].row);
      playEntrance(rows, 'revealing');
    } else {
      const title = sampleCaptions.firstElementChild;
      const subtitle = sampleCaptions.lastElementChild;
      const text = subtitle.dataset.captionText === examples[0] ? examples[1] : examples[0];
      animateCaptionText(title, 'Instagram', true, captions);
      animateCaptionText(subtitle, text, true, captions);
      if (live && !byId('caption').hidden) {
        const {title, caption} = projectCaption(slide);
        renderCaption();
        renderCaption(title, caption);
      }
    }
  }

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(settings)); persistent = true; }
    catch { persistent = false; }
    apply();
    status();
    clearTimeout(replayTimer);
    replayTimer = setTimeout(() => preview(true), 140);
  }

  function makeField(key, field) {
    const label = document.createElement('label');
    label.textContent = field.label;
    const input = document.createElement(field.unit ? 'input' : 'select');
    input.id = 'motion-' + group + '-' + key;
    label.htmlFor = input.id;
    if (field.help) label.title = input.title = field.help;
    fields.append(label, input);
    const value = document.createElement('span');
    if (field.unit) {
      Object.assign(input, {type: 'range', min: field.min, max: field.max, step: field.step});
      value.className = 'motion-value';
      value.setAttribute('aria-hidden', 'true');
      fields.append(value);
    } else {
      for (const [id, [name]] of Object.entries(easings)) input.add(new Option(name, id));
    }
    input.value = settings[group][key];
    function refresh() {
      if (!field.unit) return;
      value.textContent = input.value + (field.unit === '%' ? '%' : ' ' + field.unit);
      input.setAttribute('aria-valuetext', value.textContent);
      input.style.setProperty('--filled', (input.valueAsNumber - field.min) / (field.max - field.min) * 100 + '%');
    }
    refresh();
    input.oninput = () => {
      settings[group][key] = field.unit ? input.valueAsNumber : input.value;
      refresh();
      save();
    };
  }

  function renderFields() {
    fields.replaceChildren();
    for (const [key, field] of Object.entries(groups[group])) makeField(key, field);
  }

  function selectGroup(next) {
    group = next;
    for (const tab of tabs) {
      const selected = tab.dataset.group === group;
      tab.setAttribute('aria-pressed', selected);
      byId('sample-' + tab.dataset.group).hidden = !selected;
    }
    renderFields();
    byId('motion-reset').textContent = 'Reset ' + group;
    status();
    preview(false);
  }

  function setOpen(open) {
    if (!open && panel.contains(document.activeElement)) toggle.focus({preventScroll: true});
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', open);
    clearTimeout(replayTimer);
    if (open) {
      const slide = slides[current];
      selectGroup(slide.id === 'timeline' ? 'timeline' : hasPhones(slide) ? 'phones'
        : !byId('caption').hidden ? 'captions' : group);
      panel.scrollTop = 0;
      panel.querySelector('[aria-pressed="true"]').focus({preventScroll: true});
    }
  }
  for (const tab of tabs) tab.onclick = () => selectGroup(tab.dataset.group);
  toggle.onclick = () => setOpen(panel.hidden);
  byId('close-motion').onclick = () => setOpen(false);
  replay.onclick = () => preview(true);
  byId('motion-reset').onclick = () => {
    for (const [key, field] of Object.entries(groups[group])) settings[group][key] = field.initial;
    renderFields();
    save();
  };
  byId('motion-copy').onclick = async () => {
    const json = JSON.stringify(settings, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      status('All motion settings copied');
    } catch {
      window.prompt('Copy motion settings', json);
    }
  };
  reducedMotion.addEventListener('change', () => status());
  window.addEventListener('slidechange', () => clearTimeout(replayTimer));
  return {panel, setOpen, captions};
})();
