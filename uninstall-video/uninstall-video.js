/**
 * Localizes the simulated browser from `?locale=`, then drives the uninstall demonstration
 * and keeps it paused until requested.
 */

const scenes = [
  { name: 'new-tab', target: 'extensions' },
  { name: 'extensions', target: 'extension-name' },
  { name: 'settings', target: 'uninstall' },
  { name: 'confirm', target: 'confirm' },
  { name: 'complete' },
];
const cursorSpeed = 0.17; // CSS pixels per millisecond.
const openingCursorSpeed = 0.185;
const openingPause = 1300;
const coverFadeDuration = 350;
const beforeClick = 200;
const extensionRowPause = 850;
const clickDuration = 340;
const afterClick = 1400;
const completionHold = 2000;
const completionFadeDuration = 400;

localize();

const browser = document.querySelector('.browser');
const demo = browser.parentElement;
const parts = [...browser.querySelectorAll('[data-scenes]')].map((element) => ({
  element,
  scenes: element.dataset.scenes.split(' '),
}));
const targets = Object.fromEntries(
  [...browser.querySelectorAll('[data-target]')].map((element) => [element.dataset.target, element])
);
const cursor = browser.querySelector('.cursor');
const pulse = browser.querySelector('.click-pulse');
const announcement = document.querySelector('.status');
const toggle = document.querySelector('.html-demo-toggle');
const playhead = document.querySelector('.timeline');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let timeline = [];
let scene;
let duration;
let elapsed = 0;
let lastTick;
let frame;
let inspecting = false;

updateTimeline();
new ResizeObserver(updateTimeline).observe(browser);
toggle.addEventListener('click', togglePlayback);
playhead.addEventListener('pointerdown', seek);
playhead.addEventListener('input', seek);

function togglePlayback() {
  if (frame !== undefined) {
    cancelAnimationFrame(frame);
    frame = undefined;
    setPlaybackState('play');
    updateProgress();
    return;
  }

  if (elapsed === duration) elapsed = 0;
  inspecting = false;
  lastTick = performance.now();
  setPlaybackState('pause');
  updateProgress();
  frame = requestAnimationFrame(tick);
}

function seek() {
  cancelAnimationFrame(frame);
  frame = undefined;
  inspecting = true;
  browser.classList.add('inspecting');
  elapsed = (playhead.valueAsNumber / 100) * duration;
  setPlaybackState(elapsed === duration ? 'replay' : 'play');
  updateProgress();
}

function tick() {
  const now = performance.now();
  elapsed = Math.min(duration, elapsed + now - lastTick);
  lastTick = now;
  updateProgress();

  if (elapsed === duration) {
    frame = undefined;
    setPlaybackState('replay');
    return;
  }
  frame = requestAnimationFrame(tick);
}

function updateTimeline() {
  const previous = timeline.findLast(({ start }) => start <= elapsed);
  const fraction = previous ? (elapsed - previous.start) / (previous.end - previous.start) : 0;

  // Measure each destination in its settled layout before restoring the active scene.
  browser.classList.add('measuring');
  timeline = measureScenes();
  duration = timeline.at(-1).end;

  const current = timeline.find(({ name }) => name === previous?.name) ?? timeline[0];
  elapsed = current.start + fraction * (current.end - current.start);
  updateProgress();
  browser.classList.remove('measuring');
}

function measureScenes() {
  const frameBounds = browser.getBoundingClientRect();
  let from = measureCoverCursor(frameBounds);
  let start = 0;

  return scenes.map(({ name, target }, index) => {
    if (!target) {
      // The completion message fades out, then the cover fades back in to mirror the opening.
      const coverAt = start + completionHold;
      return {
        name,
        start,
        fadeOutAt: coverAt - completionFadeDuration,
        coverAt,
        end: coverAt + coverFadeDuration,
      };
    }

    displayScene(name);
    const bounds = targets[target].getBoundingClientRect();
    const to = {
      x: bounds.left - frameBounds.left + bounds.width / 2,
      y: bounds.top - frameBounds.top + bounds.height / 2,
    };
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const isOpening = index === 0;
    const moveAt = start + (isOpening ? openingPause : afterClick);
    const speed = isOpening ? openingCursorSpeed : cursorSpeed;
    const arriveAt = moveAt + distance / speed;
    const clickAt = arriveAt + (name === 'extensions' ? extensionRowPause : beforeClick);
    const end = clickAt + clickDuration;
    const segment = { name, target, from, to, start, moveAt, arriveAt, clickAt, end };
    from = to;
    start = end;
    return segment;
  });
}

// The video starts from the cursor position shown on the cover, so playback begins without a jump.
function measureCoverCursor(frameBounds) {
  displayScene('extensions');
  const bounds = targets['extension-name'].getBoundingClientRect();
  // Keep the cover cursor in the padding below the name, including when it wraps.
  cursor.style.setProperty('--cover-cursor-offset', `${bounds.height / 2 - 3}px`);
  return {
    x: bounds.left - frameBounds.left + bounds.width / 2,
    y: bounds.bottom - frameBounds.top - 2,
  };
}

function updateProgress() {
  const percent = (elapsed / duration) * 100;
  playhead.valueAsNumber = percent;
  playhead.style.setProperty('--played', `${percent}%`);

  const atCover =
    !inspecting && (elapsed === duration || (elapsed === 0 && toggle.dataset.state === 'play'));
  const closingCoverOpacity = getClosingCoverOpacity();
  const coverOpacity = atCover ? 1 : Math.max(getOpeningCoverOpacity(), closingCoverOpacity);
  const showPreview = coverOpacity > 0;
  demo.style.setProperty('--cover-opacity', coverOpacity);
  demo.style.setProperty('--complete-opacity', getCompleteOpacity());
  browser.classList.toggle('preview', showPreview);
  browser.classList.toggle('closing', closingCoverOpacity > 0);
  const time = showPreview ? timeline.find(({ name }) => name === 'extensions').arriveAt : elapsed;
  render(time);
}

function getOpeningCoverOpacity() {
  if (inspecting || reducedMotion.matches) return 0;
  return Math.max(0, 1 - elapsed / coverFadeDuration);
}

function getClosingCoverOpacity() {
  if (inspecting || reducedMotion.matches) return 0;
  const { coverAt, end } = timeline.at(-1);
  return clamp((elapsed - coverAt) / (end - coverAt));
}

function getCompleteOpacity() {
  if (inspecting || reducedMotion.matches) return 1;
  const { fadeOutAt, coverAt } = timeline.at(-1);
  return clamp(1 - (elapsed - fadeOutAt) / (coverAt - fadeOutAt));
}

function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

function render(time) {
  const nextScene = timeline.findLast(({ start }) => start <= time);
  if (nextScene !== scene) showScene(nextScene);

  if (scene.target) moveCursor(time);
}

function showScene(nextScene) {
  if (!inspecting && scene?.name !== nextScene.name) browser.classList.remove('inspecting');
  targets[scene?.target]?.classList.remove('pointed');
  scene = nextScene;
  displayScene(scene.name);
  pulse.hidden = true;
  cursor.hidden = true;
  announcement.textContent =
    targets[scene.target]?.dataset.label ??
    browser.querySelector('[data-status]:not([hidden])')?.dataset.status ??
    '';
}

function displayScene(name) {
  browser.dataset.scene = name;
  for (const { element, scenes } of parts) {
    element.hidden = !scenes.includes(name);
  }
}

function moveCursor(time) {
  const { from, to, moveAt, arriveAt, clickAt, target } = scene;
  const arrived = time >= arriveAt;
  const progress =
    arrived || (reducedMotion.matches && time >= moveAt)
      ? 1
      : Math.max(0, (time - moveAt) / (arriveAt - moveAt));
  // Ease out: the cursor starts quickly and settles slowly onto the target.
  const position = Math.sin((progress * Math.PI) / 2);
  const x = from.x + (to.x - from.x) * position;
  const y = from.y + (to.y - from.y) * position;
  const click = (time - clickAt) / clickDuration;
  const pressing = !reducedMotion.matches && click >= 0 && click < 1;
  const scale = pressing ? 1 - 0.07 * Math.sin(Math.PI * click) ** 2 : 1;

  cursor.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  cursor.hidden = time === 0;
  targets[target].classList.toggle('pointed', position === 1);
  pulse.hidden = !pressing;
  if (pressing) {
    const expansion = click ** 2 * (3 - 2 * click);
    pulse.style.transform = `translate(${to.x}px, ${to.y}px) scale(${0.35 + expansion * 0.95})`;
    pulse.style.opacity = String(Math.sin(Math.PI * click) ** 1.25);
  }
}

function setPlaybackState(state) {
  toggle.dataset.state = state;
  toggle.setAttribute('aria-label', toggle.dataset[state]);
}

function localize() {
  const { defaultLocale, locales } = JSON.parse(
    document.querySelector('#uninstall-video-locales').textContent
  );
  const requestedLocale = new URLSearchParams(location.search).get('locale')?.toLowerCase();
  const ui = locales[Object.hasOwn(locales, requestedLocale) ? requestedLocale : defaultLocale];

  document.documentElement.lang = ui.languageTag;
  document.title = ui.title;
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = ui[element.dataset.i18n];
  }
  for (const element of document.querySelectorAll('[data-i18n-label]')) {
    element.dataset.label = ui[element.dataset.i18nLabel];
  }
  document.querySelector('.complete').dataset.status =
    `${ui.completeTitle} ${ui.bookmarksRestored}`;
  document.querySelector('.timeline').setAttribute('aria-label', ui.progress);
  const toggle = document.querySelector('.html-demo-toggle');
  for (const state of ['play', 'pause', 'replay']) toggle.dataset[state] = ui[state];
  toggle.setAttribute('aria-label', ui.play);
}
