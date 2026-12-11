const cursorSpeed = 170 / 1000; // Scene pixels per millisecond.
const initialCursorSpeed = 240 / 1000;
const tabCursorSpeed = 320 / 1000;
const pressDuration = 380;
const pressInDuration = 110;
const rippleDuration = 750;
const clickHold = 550;
const tabClickHold = 300;
const cursorFadeDuration = 320;
const cursorRevealHold = 650;
const cursorScale = 1.5;
const baseTitleHold = 1600;
const coverRecognitionHold = 600;
const browserOpeningHold = 900;
const captionRevealDuration = 1400;
const captionFadeDuration = 550;
const captionArrowDelay = 180;
const captionArrowDrawDuration = 550;
const extensionIconRiseDuration = 150;
const extensionIconReturnDuration = 300;
const captionMillisecondsPerCharacter = 60;
const minimumCaptionHold = 1000;
const wipeOpenDuration = 1250;
const wipeHeadingFadeOut = 350;
const restoredSceneHold = 700;
const closingMessageDelay = 2200;
const closingMessageFadeDuration = 550;
const closingMessageHold = 2000;
const soundtrackVolume = 0.3;
const soundtrackFadeDuration = 1500;
const coverFadeDuration = 350;
const cursorTip = { x: 10, y: 1 }; // Hotspot in the 22 × 29 hand SVG.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const { defaultLocale, locales } = JSON.parse(document.querySelector('#demo-locales').textContent);
const params = new URLSearchParams(location.search);
// Interactive playback holds the title longer so the viewer can take in the frame once the play badge is gone.
const titleHold = baseTitleHold + (params.has('render') ? 0 : coverRecognitionHold);
const showTitleIntro = params.has('render') || params.get('intro') !== 'browser';
// Previews the YouTube framing (`?youtube`) without switching to frame-by-frame rendering.
const youtubeLayout = params.has('youtube') || params.get('render') === 'youtube';
const requestedLocale = params.get('locale')?.toLowerCase();
const locale = Object.hasOwn(locales, requestedLocale) ? requestedLocale : defaultLocale;
const ui = locales[locale];
const { sites } = ui;
const listFormat = new Intl.ListFormat(ui.languageTag);

const openingEnd = titleHold + wipeOpenDuration;
let sceneStart = showTitleIntro ? openingEnd : browserOpeningHold;
const scenes = [
  { length: 2450, caption: 'bookmarkClick' },
  { length: 2200, caption: 'replacesPage' },
  {
    length: 3850,
    click: { offset: 2700, target: 'chat', from: 'start', tabs: ['chat'], active: 0 },
  },
  {
    length: 2250,
    click: {
      offset: 1350,
      target: 'wiki',
      from: 'chat',
      speed: 205 / 1000,
      tabs: ['wiki'],
      active: 0,
    },
  },
  {
    length: 3000,
    click: {
      offset: 1300,
      target: 'shop',
      from: 'wiki',
      speed: 280 / 1000,
      tabs: ['shop'],
      active: 0,
    },
  },
  { length: 5050, caption: 'unsavedWork' },
  { length: 2700, phase: 'interlude' },
  { length: wipeOpenDuration + restoredSceneHold, phase: 'restore' },
  { length: 4900, caption: 'installed', phase: 'installation' },
  { length: 3000, caption: 'opensInNewTab' },
  { length: 2100, caption: 'leftClick' },
  {
    length: 3700,
    click: {
      offset: 2700,
      target: 'chat',
      from: 'start',
      tabs: ['google', 'chat'],
      active: 1,
    },
  },
  {
    length: 2300,
    click: {
      offset: 1350,
      target: 'wiki',
      from: 'chat',
      tabs: ['google', 'chat', 'wiki'],
      active: 2,
    },
  },
  {
    length: 2700,
    click: {
      offset: 1400,
      target: 'shop',
      from: 'wiki',
      tabs: ['google', 'chat', 'wiki', 'shop'],
      active: 3,
    },
  },
  { length: 2200, caption: 'pagesStaySafe' },
  {
    length: 1700,
    click: {
      offset: 1050,
      target: 'original',
      speed: tabCursorSpeed,
      hold: tabClickHold,
      from: 'shop',
      tabs: ['google', 'chat', 'wiki', 'shop'],
      active: 0,
    },
  },
  {
    length: 1550,
    click: {
      offset: 950,
      target: 'chatTab',
      speed: tabCursorSpeed,
      hold: tabClickHold,
      from: 'original',
      tabs: ['google', 'chat', 'wiki', 'shop'],
      active: 1,
    },
  },
  {
    length: 1550,
    click: {
      offset: 950,
      target: 'wikiTab',
      speed: tabCursorSpeed,
      hold: tabClickHold,
      from: 'chatTab',
      tabs: ['google', 'chat', 'wiki', 'shop'],
      active: 2,
    },
  },
  {
    length: 2250,
    click: {
      offset: 950,
      target: 'shopTab',
      speed: tabCursorSpeed,
      hold: tabClickHold,
      from: 'wikiTab',
      tabs: ['google', 'chat', 'wiki', 'shop'],
      active: 3,
    },
  },
  {
    length:
      closingMessageDelay +
      closingMessageFadeDuration +
      closingMessageHold +
      soundtrackFadeDuration,
    caption: 'closingMessage',
  },
].map(({ length, caption = '', click, phase }) => {
  const start = sceneStart;
  if (caption) {
    // Use the English reading time to keep the scenes in sync across locales.
    const readingTime = Math.max(
      minimumCaptionHold,
      Math.ceil((locales[defaultLocale][caption].length * captionMillisecondsPerCharacter) / 50) *
        50
    );
    length = Math.max(length, captionRevealDuration + readingTime + captionFadeDuration);
  }
  sceneStart += length;
  return { start, end: sceneStart, caption: ui[caption] ?? '', click, phase };
});
const duration = scenes.at(-1).end;
const clicks = scenes
  .filter(({ click }) => click)
  .map(({ start, click: { offset, ...click } }) => ({
    ...click,
    time: start + offset,
  }));
const interludeStart = scenes.find(({ phase }) => phase === 'interlude').start;
const restore = scenes.find(({ phase }) => phase === 'restore');
const beforeExtension = clicks.filter(({ time }) => time < restore.start);
const afterExtension = clicks.filter(({ time }) => time >= restore.start);

const player = document.querySelector('.player');
const viewport = player.querySelector('.viewport');
const scene = player.querySelector('.scene');
const tabs = [...scene.querySelectorAll('.tab')];
const pages = [...scene.querySelectorAll('.webpage')];
const address = scene.querySelector('.url');
const backArrow = scene.querySelector('.toolbar > svg');
const openingCard = scene.querySelector('.opening-card');
const openingBrand = openingCard.querySelector('.opening-brand');
const closingCard = scene.querySelector('.closing-card');
const closingMessage = closingCard.querySelector('.closing-message');
const installedExtension = scene.querySelector('.installed-extension');
const extensionIcon = installedExtension.querySelector('img');
const caption = scene.querySelector('.caption');
const captionArrow = scene.querySelector('.caption-arrow');
const arrowLine = captionArrow.querySelector('.caption-arrow-line');
const arrowTip = captionArrow.querySelector('.caption-arrow-tip');
const interlude = scene.querySelector('.interlude');
const interludeHeading = interlude.querySelector('span');
const cursor = scene.querySelector('.cursor');
const ripple = scene.querySelector('.ripple');
cursor.style.transformOrigin = `${cursorTip.x}px ${cursorTip.y}px`;
const overlay = player.querySelector('.overlay-button');
const soundButton = player.querySelector('.sound-button');
const timeline = player.querySelector('.timeline');
const soundtrack = player.querySelector('.soundtrack');
soundtrack.volume = 0;
soundtrack.addEventListener('loadedmetadata', syncSoundtrack);
soundtrack.addEventListener('playing', syncSoundtrack);

let time = 0;
let startedAt = 0;
let frame;
let inspecting = false;
let visibleTabs = '';
let points;
let measuredArrow;
let controlsTimer;

localizePlayer();
document.body.toggleAttribute('data-youtube', youtubeLayout);
timeline.max = duration;
overlay.addEventListener('click', togglePlayback);
soundButton.addEventListener('click', toggleSound);
viewport.addEventListener('pointerenter', showControls);
viewport.addEventListener('pointermove', showControls);
viewport.addEventListener('pointerdown', showControls);
viewport.addEventListener('pointerleave', (event) => {
  if (event.pointerType !== 'touch') hideControls();
});
timeline.addEventListener('input', seek);
reducedMotion.addEventListener('change', draw);
new ResizeObserver(measureScene).observe(viewport);
measureScene();

if (params.has('render')) {
  overlay.hidden = true;
  player.querySelector('.controls').hidden = true;
  window.demoVideo = {
    locale,
    duration,
    soundtrack: soundtrack.src,
    volume: soundtrackVolume,
    ready: prepareRender(),
    render: renderAt,
  };
}

async function prepareRender() {
  const icons = Object.values(sites).map(({ icon }) => {
    const image = new Image();
    image.src = icon;
    return image;
  });
  await Promise.all([
    document.fonts.ready,
    ...[...document.images, ...icons].map((image) => image.decode()),
  ]);
  measureScene();
}

function localizePlayer() {
  document.documentElement.lang = ui.languageTag;
  document.title = ui.playerTitle;
  player.setAttribute('aria-label', ui.playerTitle);
  timeline.setAttribute('aria-label', ui.seek);
  soundButton.setAttribute('aria-label', ui.mute);
  for (const element of scene.querySelectorAll('[data-text]')) {
    element.textContent = ui[element.dataset.text];
  }
  for (const element of scene.querySelectorAll('[data-tooltip]')) {
    element.setAttribute('title', ui[element.dataset.tooltip]);
  }
  for (const element of scene.querySelectorAll('[data-site-title]')) {
    element.textContent = sites[element.dataset.siteTitle].title;
  }
  for (const favicon of scene.querySelectorAll('.favicon[data-site]')) {
    setFavicon(favicon, favicon.dataset.site);
  }
  scene.querySelector('.chat-logo').src = sites.chat.icon;
}

function setFavicon(element, site) {
  element.style.setProperty('--site-icon', `url("${sites[site].icon}")`);
}

function showControls() {
  clearTimeout(controlsTimer);
  viewport.dataset.showControls = 'true';
  controlsTimer = setTimeout(hideControls, 1800);
}

function hideControls() {
  clearTimeout(controlsTimer);
  delete viewport.dataset.showControls;
}

function toggleSound() {
  soundtrack.muted = !soundtrack.muted;
  soundButton.toggleAttribute('data-muted', soundtrack.muted);
  soundButton.setAttribute('aria-label', soundtrack.muted ? ui.unmute : ui.mute);
}

function measureScene() {
  const scale = viewport.clientWidth / scene.offsetWidth;
  if (!scale) return;
  scene.style.setProperty('--scene-scale', scale);
  const bounds = scene.getBoundingClientRect();
  const page = document.documentElement;
  // Lets the wipe cards cover the padding around the YouTube browser frame, with 1px of
  // overscan so subpixel rounding does not leave a seam at the window edge.
  const bleeds = {
    top: bounds.top,
    right: page.clientWidth - bounds.right,
    bottom: page.clientHeight - bounds.bottom,
    left: bounds.left,
  };
  for (const [side, bleed] of Object.entries(bleeds)) {
    scene.style.setProperty(`--bleed-${side}`, `${(Math.max(0, bleed) + 1) / scale}px`);
  }
  measuredArrow = undefined;
  const wiki = targetPoint(scene.querySelector('[data-target="wiki"] .bookmark-label'));
  const chat = targetPoint(scene.querySelector('[data-target="chat"] .bookmark-label'));
  const hiddenTabs = tabs.filter((tab) => tab.hidden);
  for (const tab of hiddenTabs) tab.hidden = false;
  const [original, chatTab, wikiTab, shopTab] = tabs.map((tab) => {
    const progress = tab.style.getPropertyValue('--tab-enter');
    tab.style.setProperty('--tab-enter', '1');
    const point = targetPoint(tab);
    tab.style.setProperty('--tab-enter', progress);
    return point;
  });
  for (const tab of hiddenTabs) tab.hidden = true;
  points = {
    start: {
      x: (scene.offsetWidth / 2 + chat.x) / 2,
      y: (scene.offsetHeight / 2 + chat.y) / 2,
    },
    wiki,
    chat,
    shop: targetPoint(scene.querySelector('[data-target="shop"] .bookmark-label')),
    original,
    chatTab,
    wikiTab,
    shopTab,
  };
  draw();

  function targetPoint(element) {
    const rect = element.getBoundingClientRect();
    return {
      x: (rect.left + rect.width / 2 - bounds.left) / scale,
      y: (rect.top + rect.height / 2 - bounds.top) / scale,
    };
  }
}

function togglePlayback() {
  if (frame !== undefined) {
    stopAnimation();
    inspecting = true;
  } else {
    if (time === duration) {
      time = 0;
      // Reset the media resource so replay also works when the soundtrack cannot seek.
      soundtrack.load();
    }
    inspecting = false;
    startedAt = performance.now() - time;
    frame = requestAnimationFrame(tick);
    syncSoundtrack();
    soundtrack.play().catch(() => {
      // The walkthrough remains usable if media playback is unavailable.
    });
  }
  draw();
}

function stopAnimation() {
  if (frame !== undefined) cancelAnimationFrame(frame);
  frame = undefined;
  soundtrack.pause();
}

function seek() {
  time = timeline.valueAsNumber;
  if (frame !== undefined) startedAt = performance.now() - time;
  syncSoundtrack();
  inspecting = true;
  draw();
}

function tick(now) {
  time = Math.min(duration, Math.max(0, now - startedAt));
  updateSoundtrackVolume();
  if (time === duration) {
    stopAnimation();
  } else {
    frame = requestAnimationFrame(tick);
  }
  draw();
}

function syncSoundtrack() {
  updateSoundtrackVolume();
  if (Number.isFinite(soundtrack.duration) && soundtrack.duration > 0) {
    const position = (time / 1000) % soundtrack.duration;
    if (Math.abs(soundtrack.currentTime - position) > 0.02) {
      soundtrack.currentTime = position;
    }
  }
}

function updateSoundtrackVolume() {
  const fadeIn = smoothStep(time / soundtrackFadeDuration);
  const fadeOut = smoothStep((duration - time) / soundtrackFadeDuration);
  soundtrack.volume = soundtrackVolume * fadeIn * fadeOut;
}

function draw() {
  if (!points) return;
  const playing = frame !== undefined;
  const showPreview = !playing && !inspecting && time === 0;
  const action = playing ? 'pause' : time === duration ? 'replay' : 'play';
  overlay.dataset.action = action;
  overlay.setAttribute('aria-label', ui[action]);
  // The start frame's play badge fades away once playback begins; seeking skips the fade.
  const fadesCover = action === 'pause' && !inspecting && !reducedMotion.matches;
  const coverOpacity = fadesCover ? Math.max(0, 1 - time / coverFadeDuration) : 0;
  viewport.style.setProperty(
    '--cover-opacity',
    overlay.hidden ? 0 : action === 'pause' ? coverOpacity : 1
  );

  timeline.valueAsNumber = time;
  timeline.style.setProperty('--played', `${(time / duration) * 100}%`);
  const elapsed = formatTime(time);

  const description = renderAt(time);
  if (action === 'replay') {
    const messageBottom = closingMessage.getBoundingClientRect().bottom;
    overlay.style.setProperty(
      '--replay-top',
      `${messageBottom - viewport.getBoundingClientRect().top}px`
    );
  }
  const position = ui.timelinePosition
    .replace('{elapsed}', elapsed)
    .replace('{total}', formatTime(duration));
  const valueText = showPreview ? position : `${position} — ${description}`;
  if (timeline.getAttribute('aria-valuetext') !== valueText) {
    timeline.setAttribute('aria-valuetext', valueText);
  }
}

function renderAt(timestamp) {
  const hasExtension = timestamp >= restore.start;
  installedExtension.hidden = !hasExtension;
  const currentClicks = hasExtension ? afterExtension : beforeExtension;
  const latest = currentClicks.findLast(({ time }) => time <= timestamp);
  const next = currentClicks.find(({ time }) => time > timestamp);
  const openTabs = latest?.tabs ?? ['google'];
  const active = latest?.active ?? 0;
  renderBrowser(openTabs, active, !hasExtension && Boolean(latest));
  const clickedBookmark = latest && ['chat', 'wiki', 'shop'].includes(latest.target);
  const opensTab = hasExtension && clickedBookmark;
  const age = latest ? timestamp - latest.time : Infinity;
  const navigationProgress = reducedMotion.matches ? 1 : smoothStep(age / 420);
  const previous = currentClicks[currentClicks.indexOf(latest) - 1];
  const outgoingPage =
    !reducedMotion.matches && clickedBookmark && age < 640
      ? (previous?.tabs[previous.active] ?? 'google')
      : null;
  renderPages(openTabs[active], outgoingPage, 1 - smoothStep(age / 640));
  scene.style.setProperty(
    '--page-enter',
    hasExtension && !clickedBookmark ? navigationProgress : 1
  );
  tabs[active].style.setProperty('--tab-enter', opensTab ? navigationProgress : 1);
  for (const [index, tab] of tabs.entries()) {
    if (index !== active) tab.style.removeProperty('--tab-enter');
  }
  renderCursor(timestamp, latest, next);
  renderClosingCard(timestamp);

  const text = renderCaption(timestamp);
  const description = renderInterlude(timestamp) || text;
  const openingTitle = renderOpeningCard(timestamp);
  if (openingTitle) return openingTitle;

  const tabNames = listFormat.format(openTabs.map((site) => sites[site].title));
  const activeTab = ui.activeTab.replace('{site}', sites[openTabs[active]].title);
  return `${tabNames} — ${activeTab} ${description}`.trim();
}

function renderOpeningCard(timestamp) {
  const timeUntilOpen = titleHold - timestamp;
  const reduced = reducedMotion.matches;
  openingCard.hidden = !showTitleIntro || (reduced ? timeUntilOpen <= 0 : timestamp >= openingEnd);
  if (openingCard.hidden) return '';

  setWipe(openingCard, reduced ? 1 : smoothStep(1 + timeUntilOpen / wipeOpenDuration));
  openingBrand.style.opacity = String(reduced ? 1 : smoothStep(timeUntilOpen / wipeHeadingFadeOut));
  return timeUntilOpen > 0 ? ui.closingTitle : '';
}

function renderClosingCard(timestamp) {
  const age = timestamp - scenes.at(-1).start;
  closingCard.hidden = age < 0;
  scene.toggleAttribute('data-outro', age >= 0);
  if (age < 0) return;

  const cover = reducedMotion.matches ? 1 : smoothStep(age / 850);
  const title = reducedMotion.matches ? 1 : smoothStep((age - 850) / 550);
  const message = reducedMotion.matches
    ? Number(age >= closingMessageDelay)
    : smoothStep((age - closingMessageDelay) / closingMessageFadeDuration);
  setWipe(closingCard, cover);
  closingCard.style.setProperty('--title', title);
  closingCard.style.setProperty('--message', message);
}

function renderInterlude(timestamp) {
  const active = timestamp >= interludeStart && timestamp < restore.start + wipeOpenDuration;
  interlude.hidden = !active;
  if (!active) return '';

  const closeDuration = 850;
  const headingFadeIn = 300;
  const timeSinceClose = timestamp - interludeStart - closeDuration;
  const timeUntilOpen = restore.start - timestamp;
  const reduced = reducedMotion.matches;
  const cover = reduced
    ? Number(timeUntilOpen > 0)
    : smoothStep(1 + timeSinceClose / closeDuration) *
      smoothStep(1 + timeUntilOpen / wipeOpenDuration);

  setWipe(interlude, cover);
  interludeHeading.style.opacity = String(
    reduced
      ? cover
      : smoothStep(timeSinceClose / headingFadeIn) * smoothStep(timeUntilOpen / wipeHeadingFadeOut)
  );

  return timeUntilOpen > 0 ? interludeHeading.textContent : '';
}

function setWipe(element, cover) {
  element.toggleAttribute('data-covered', cover === 1);
  element.style.setProperty('--wipe-offset', `${100 * (1 - cover)}%`);
  element.style.setProperty('--wipe-edge', cover > 0 && cover < 1 ? '0.55' : '0');
}

function renderCaption(timestamp) {
  const cue = scenes.findLast(({ start }) => start <= timestamp);
  const text = cue?.caption ?? '';
  caption.hidden = !text;
  const installedCallout = cue?.phase === 'installation';
  const showArrow = cue === scenes[0] || installedCallout;
  captionArrow.toggleAttribute('hidden', !showArrow);
  if (!installedCallout) extensionIcon.style.transform = '';
  if (caption.textContent !== text) caption.textContent = text;

  if (text) {
    const { start, end } = cue;
    const reveal = reducedMotion.matches
      ? 1
      : smoothStep((timestamp - start) / captionRevealDuration);
    const opacity = reducedMotion.matches ? 1 : smoothStep((end - timestamp) / captionFadeDuration);
    caption.style.setProperty('--unrevealed', `${100 * (1 - reveal)}%`);
    caption.style.opacity = String(opacity);
    if (showArrow) renderCaptionArrow(timestamp - start, opacity, installedCallout);
  }

  return text;
}

function renderCaptionArrow(elapsed, opacity, installedCallout) {
  const arrow = installedCallout ? 'extension' : 'bookmark';
  if (measuredArrow !== arrow) {
    const direction = installedCallout ? 1 : -1;
    const startX = caption.offsetLeft + direction * (caption.offsetWidth / 2 + 12);
    const startY = caption.offsetTop;
    const icon = installedExtension.getBoundingClientRect();
    const sceneBounds = scene.getBoundingClientRect();
    const scale = sceneBounds.width / scene.offsetWidth;
    const endX = installedCallout
      ? (icon.left + icon.width / 2 - sceneBounds.left) / scale
      : points.chat.x;
    const endY = installedCallout
      ? (icon.bottom - sceneBounds.top) / scale + 9
      : points.chat.y + 22;
    const handle = Math.max(28, Math.abs(startX - endX) * 0.6);
    arrowLine.setAttribute(
      'd',
      `M ${startX} ${startY} C ${startX + direction * handle} ${startY}, ${endX} ${startY}, ${endX} ${endY}`
    );
    arrowTip.setAttribute(
      'd',
      `M ${endX - 7} ${endY + 9} L ${endX} ${endY} L ${endX + 7} ${endY + 9}`
    );
    measuredArrow = arrow;
  }

  const drawElapsed = elapsed - captionRevealDuration - captionArrowDelay;
  const progress = reducedMotion.matches ? 1 : smoothStep(drawElapsed / captionArrowDrawDuration);
  arrowLine.style.strokeDashoffset = String(1 - progress);
  arrowTip.style.opacity = String(smoothStep((progress - 0.9) / 0.1));
  captionArrow.style.opacity = String(progress > 0 ? opacity : 0);
  if (installedCallout) renderExtensionIconScale(drawElapsed - captionArrowDrawDuration);
}

function renderExtensionIconScale(elapsed) {
  const returnProgress = (elapsed - extensionIconRiseDuration) / extensionIconReturnDuration;
  if (reducedMotion.matches || elapsed <= 0 || returnProgress >= 1) {
    extensionIcon.style.transform = '';
    return;
  }

  const amount =
    elapsed < extensionIconRiseDuration
      ? 1 - (1 - elapsed / extensionIconRiseDuration) ** 3
      : 1 - smoothStep(returnProgress);
  extensionIcon.style.transform = `scale(${1 + 0.5 * amount})`;
}

function renderBrowser(openTabs, active, canGoBack) {
  const key = `${openTabs.join(',')}:${active}:${canGoBack}`;
  if (visibleTabs === key) return;
  visibleTabs = key;

  tabs.forEach((tab, index) => {
    const site = openTabs[index];
    tab.hidden = !site;
    tab.classList.toggle('active', index === active);
    // Dividers mark the boundary between two inactive tabs.
    tab.classList.toggle(
      'divider',
      index + 1 < openTabs.length && index !== active && index + 1 !== active
    );
    if (!site) return;

    const favicon = tab.querySelector('.favicon');
    setFavicon(favicon, site);
    const label = tab.querySelector('.tab-label');
    label.textContent = sites[site].title;
  });

  const page = openTabs[active];
  address.textContent = sites[page].url;
  backArrow.classList.toggle('muted', !canGoBack);
}

function renderPages(active, outgoing, outgoingOpacity) {
  for (const page of pages) {
    const fading = page.dataset.page === outgoing;
    page.hidden = page.dataset.page !== active && !fading;
    page.toggleAttribute('data-fading', fading);
    page.style.opacity = fading ? String(outgoingOpacity) : '';
  }
}

function renderCursor(timestamp, latest, next) {
  let position = points[latest?.target ?? 'start'];
  let opacity = 1;

  if (next) {
    const origin = points[next.from];
    const target = points[next.target];
    const speed = next.speed ?? (next.from === 'start' ? initialCursorSpeed : cursorSpeed);
    const arrival = next.time - (next.hold ?? clickHold);
    const travel = Math.hypot(target.x - origin.x, target.y - origin.y) / speed;
    const moveStart = arrival - travel;
    if (!latest) {
      const fadeEnd = moveStart - cursorRevealHold;
      opacity = reducedMotion.matches
        ? Number(timestamp >= fadeEnd)
        : smoothStep(1 + (timestamp - fadeEnd) / cursorFadeDuration);
    }
    const progress = (timestamp - moveStart) / travel;
    const fraction = reducedMotion.matches
      ? Number(progress >= 1)
      : Math.min(Math.max(progress, 0), 1);
    position = {
      x: origin.x + (target.x - origin.x) * fraction,
      y: origin.y + (target.y - origin.y) * fraction,
    };
  }

  const sinceClick = latest ? timestamp - latest.time : Infinity;
  const pressed = !reducedMotion.matches && sinceClick < pressDuration;
  const pressDepth = pressed
    ? smoothStep(sinceClick / pressInDuration) *
      smoothStep((pressDuration - sinceClick) / (pressDuration - pressInDuration))
    : 0;
  const pressScale = 1 - 0.1 * pressDepth;
  cursor.style.opacity = String(opacity);
  cursor.style.transform = `translate(${position.x - cursorTip.x}px, ${position.y - cursorTip.y}px) scale(${cursorScale * pressScale})`;

  const rippling = sinceClick < rippleDuration && !reducedMotion.matches;
  ripple.hidden = !rippling;
  if (rippling) {
    const point = points[latest.target];
    const progress = sinceClick / rippleDuration;
    const expansion = 1 - (1 - progress) ** 2;
    ripple.style.transform = `translate(${point.x}px, ${point.y}px) translate(-50%, -50%) scale(${0.35 + 0.9 * expansion})`;
    ripple.style.opacity = String(smoothStep(sinceClick / 90) * (1 - smoothStep(progress)));
  }
}

function smoothStep(value) {
  const progress = Math.min(Math.max(value, 0), 1);
  return progress * progress * (3 - 2 * progress);
}

function formatTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
