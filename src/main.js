import './styles/main.css';
import { getAllClocks, getClock, putClock, deleteClock, getSetting, setSetting } from './storage/database.js';
import {
  createClockRecord,
  formatCountdownStatus,
  getClockDisplayFormat,
  getDisplayFormatForTarget,
  getDisplayUnits,
  isDisplayFormat,
  isExpired,
} from './clock/engine.js';
import { dateTimeToTimestamp, timestampToDateTime } from './clock/date-time.js';
import { Countdown } from './clock/countdown.js';
import { Odometer } from './clock/odometer.js';
import { exportClock } from './sharing/export.js';
import { importClockFile } from './sharing/import.js';
import { validateImageFile } from './customization/background.js';
import { AudioEngine } from './audio/audio-engine.js';

const app = document.querySelector('#app');
app.innerHTML = `
  <main class="app-shell" id="appShell">
    <button class="corner-button menu-button" id="menuButton" aria-label="Open menu" title="Menu">☰</button>
    <button class="corner-button mute-button" id="muteButton" aria-label="Enable ticking sound" title="Enable ticking sound">🔇</button>
    <section class="clock-stage" id="clockStage" aria-live="polite">
      <h1 class="clock-title" id="clockTitle"></h1>
      <div class="odometer" id="odometer"></div>
    </section>
  </main>
  <div class="scrim" id="scrim"></div>
  <aside class="sidebar" id="sidebar" aria-hidden="true">
    <div class="sidebar-header"><h2>ReverseClock</h2><button class="icon-button" id="closeSidebar" aria-label="Close menu">×</button></div>
    <nav class="nav-grid" aria-label="Clock actions">
      <button class="text-button" data-panel="clocks">My Clocks</button>
      <button class="text-button" data-panel="create">Create New Clock</button>
      <button class="text-button" id="importButton">Import Clock</button>
      <button class="text-button" data-panel="settings">Settings</button>
    </nav>
    <input type="file" id="fileInput" accept=".rcclock,application/zip" hidden />
    <div id="sidebarContent"></div>
  </aside>
  <div class="toast" id="toast" role="status"></div>
`;

const elements = {
  shell: document.querySelector('#appShell'),
  stage: document.querySelector('#clockStage'),
  title: document.querySelector('#clockTitle'),
  odometer: document.querySelector('#odometer'),
  menu: document.querySelector('#menuButton'),
  mute: document.querySelector('#muteButton'),
  sidebar: document.querySelector('#sidebar'),
  scrim: document.querySelector('#scrim'),
  content: document.querySelector('#sidebarContent'),
  fileInput: document.querySelector('#fileInput'),
  toast: document.querySelector('#toast'),
};

let clocks = [];
let activeClock = null;
let soundEnabled = false;
let audioPlaybackWarningShown = false;
let sidebarStatusTimer = null;
const audioEngine = new AudioEngine();
const odometer = new Odometer(elements.odometer);
const countdown = new Countdown({
  onUpdate: (parts, _remaining, clock) => {
    const displayFormat = getClockDisplayFormat(clock);
    odometer.render(parts, displayFormat);
    elements.stage.dataset.unitCount = String(getDisplayUnits(displayFormat).length);
  },
  onSecondChange: (_parts, _remaining, _clock, now) => {
    startAudio().catch(reportAudioFailure);
    refreshClockStatuses(now);
  },
  onComplete: async (clock) => {
    audioEngine.stop();
    elements.shell.classList.add('completed');
    await putClock(clock);
    refreshClockStatuses();
  },
});

function toast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => elements.toast.classList.remove('show'), 3200);
}

function openSidebar() {
  elements.sidebar.classList.add('open');
  elements.sidebar.setAttribute('aria-hidden', 'false');
  elements.scrim.classList.add('open');
  renderClocks();
  if (sidebarStatusTimer !== null) clearInterval(sidebarStatusTimer);
  sidebarStatusTimer = setInterval(() => refreshClockStatuses(), 1000);
}

function closeSidebar() {
  elements.sidebar.classList.remove('open');
  elements.sidebar.setAttribute('aria-hidden', 'true');
  elements.scrim.classList.remove('open');
  if (sidebarStatusTimer !== null) clearInterval(sidebarStatusTimer);
  sidebarStatusTimer = null;
}

elements.menu.addEventListener('click', openSidebar);
elements.scrim.addEventListener('click', closeSidebar);
document.querySelector('#closeSidebar').addEventListener('click', closeSidebar);

function applyBackground(clock) {
  const desktop = clock?.desktopImage;
  const mobile = clock?.mobileImage;
  if (!desktop && !mobile) {
    elements.shell.style.backgroundImage = '';
    return;
  }
  const desktopUrl = desktop ? URL.createObjectURL(desktop) : null;
  const mobileUrl = mobile ? URL.createObjectURL(mobile) : desktopUrl;
  elements.shell.dataset.desktopUrl?.startsWith('blob:') && URL.revokeObjectURL(elements.shell.dataset.desktopUrl);
  elements.shell.dataset.mobileUrl?.startsWith('blob:') && URL.revokeObjectURL(elements.shell.dataset.mobileUrl);
  elements.shell.dataset.desktopUrl = desktopUrl;
  elements.shell.dataset.mobileUrl = mobileUrl;
  elements.shell.style.setProperty('--desktop-image', desktopUrl ? `url("${desktopUrl}")` : 'none');
  elements.shell.style.setProperty('--mobile-image', mobileUrl ? `url("${mobileUrl}")` : 'none');
  elements.shell.style.backgroundImage = window.matchMedia('(max-width: 620px)').matches
    ? `var(--mobile-image)`
    : `var(--desktop-image)`;
  elements.shell.style.backgroundSize = 'cover';
  elements.shell.style.backgroundPosition = 'center';
  elements.shell.style.backgroundRepeat = 'no-repeat';
}

window.matchMedia('(max-width: 620px)').addEventListener('change', () => {
  if (activeClock) applyBackground(activeClock);
});

function applyClockStyle(clock) {
  if (!clock) return;
  elements.stage.style.setProperty('--clock-x', `${(clock.position?.x ?? 0.5) * 100}%`);
  elements.stage.style.setProperty('--clock-y', `${(clock.position?.y ?? 0.5) * 100}%`);
  elements.stage.style.setProperty('--clock-size', String(clock.size ?? 1));
  elements.title.textContent = clock.title || '';
  const completed = clock.completedAt && clock.completedAt <= Date.now();
  elements.shell.classList.toggle('completed', Boolean(completed));
  applyBackground(clock);
  countdown.start(clock);
}

async function selectClock(clock) {
  activeClock = clock;
  await setSetting('activeClockId', clock.id);
  applyClockStyle(clock);
  closeSidebar();
}

function formatStatus(clock, now = Date.now()) {
  return formatCountdownStatus(clock, now);
}

function refreshClockStatuses(now = Date.now()) {
  for (const card of elements.content.querySelectorAll('[data-clock-id]')) {
    const clock = clocks.find((item) => item.id === card.dataset.clockId);
    const status = card.querySelector('[data-clock-status]');
    if (clock && status) status.textContent = formatStatus(clock, now);
  }
}

function renderClocks() {
  elements.content.innerHTML = `
    <div class="clock-list">
      ${clocks.map((clock) => `
        <article class="clock-card ${clock.id === activeClock?.id ? 'active' : ''}" data-clock-id="${escapeHtml(clock.id)}">
          <button class="text-button" style="width:100%;text-align:left" data-select="${clock.id}">
            <strong>${escapeHtml(clock.title || 'Untitled clock')}</strong>
            <small data-clock-status>${formatStatus(clock)}</small>
          </button>
          <div class="card-actions">
            <button class="text-button" data-edit="${clock.id}">Edit</button>
            <button class="text-button" data-export="${clock.id}">Export</button>
            <button class="text-button danger" data-delete="${clock.id}">Delete</button>
          </div>
        </article>
      `).join('')}
    </div>`;
  elements.content.querySelectorAll('[data-select]').forEach((button) => button.addEventListener('click', () => {
    const clock = clocks.find((item) => item.id === button.dataset.select);
    if (clock) selectClock(clock);
  }));
  elements.content.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => renderEditor(clocks.find((item) => item.id === button.dataset.edit))));
  elements.content.querySelectorAll('[data-export]').forEach((button) => button.addEventListener('click', async () => {
    const clock = clocks.find((item) => item.id === button.dataset.export);
    await exportClock(clock);
    toast('Clock exported.');
  }));
  elements.content.querySelectorAll('[data-delete]').forEach((button) => button.addEventListener('click', async () => {
    const id = button.dataset.delete;
    await deleteClock(id);
    clocks = clocks.filter((clock) => clock.id !== id);
    if (activeClock?.id === id) activeClock = clocks[0] ?? null;
    if (activeClock) await selectClock(activeClock);
    else {
      countdown.stop();
      elements.odometer.replaceChildren();
      elements.odometer.removeAttribute('data-unit-count');
      elements.stage.removeAttribute('data-unit-count');
      elements.title.textContent = '';
      elements.shell.classList.remove('completed');
      applyBackground(null);
      await setSetting('activeClockId', null);
    }
    renderClocks();
  }));
}

function escapeHtml(value) {
  const node = document.createElement('span');
  node.textContent = value;
  return node.innerHTML;
}

function renderCreate() {
  const now = new Date(Date.now() + 24 * 3600000);
  const pad = (value) => String(value).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  elements.content.innerHTML = `
    <form class="editor" id="createForm">
      <label>Event title<input name="title" maxlength="80" placeholder="Event name" /></label>
      <label>Description<textarea name="description" maxlength="300"></textarea></label>
      <label>Event date<input name="date" type="date" value="${date}" required /></label>
      <label>Event time<input name="time" type="time" value="${time}" required /></label>
      <div class="editor-actions"><button class="text-button" type="submit">Create clock</button></div>
    </form>`;
  document.querySelector('#createForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      const targetTimestamp = dateTimeToTimestamp(data.get('date'), data.get('time'));
      if (targetTimestamp <= Date.now()) throw new Error('The event time must be in the future.');
      const clock = createClockRecord({
        id: crypto.randomUUID(),
        title: data.get('title').trim() || 'Countdown',
        description: data.get('description').trim(),
        targetTimestamp,
      });
      await putClock(clock);
      clocks.push(clock);
      await selectClock(clock);
      toast('Clock created.');
    } catch (error) {
      toast(error.message);
    }
  });
}

function renderEditor(clock) {
  if (!clock) return;
  const dateTime = timestampToDateTime(clock.targetTimestamp);
  elements.content.innerHTML = `
    <form class="editor" id="editForm">
      <label>Event title<input name="title" maxlength="80" value="${escapeHtml(clock.title)}" /></label>
      <label>Description<textarea name="description" maxlength="300">${escapeHtml(clock.description || '')}</textarea></label>
      <label>Event date<input name="date" type="date" value="${dateTime.date}" required /></label>
      <label>Event time<input name="time" type="time" value="${dateTime.time}" required /></label>
      <label>Desktop background
        <div class="file-input"><input name="desktopImage" type="file" accept="image/jpeg,image/png,image/webp" /><span>${clock.desktopImage ? 'Replace desktop image' : 'Choose desktop image'}</span></div>
      </label>
      <label>Mobile background
        <div class="file-input"><input name="mobileImage" type="file" accept="image/jpeg,image/png,image/webp" /><span>${clock.mobileImage ? 'Replace mobile image' : 'Choose mobile image'}</span></div>
      </label>
      <label>Clock size<input name="size" type="range" min="0.65" max="1.25" step="0.05" value="${clock.size ?? 1}" /></label>
      <label>Horizontal position<input name="positionX" type="range" min="0.25" max="0.75" step="0.01" value="${clock.position?.x ?? 0.5}" /></label>
      <label>Vertical position<input name="positionY" type="range" min="0.2" max="0.8" step="0.01" value="${clock.position?.y ?? 0.5}" /></label>
      <div class="editor-actions"><button class="text-button" type="submit">Save</button><button class="text-button" type="button" id="backClocks">Cancel</button></div>
    </form>`;
  document.querySelector('#backClocks').addEventListener('click', renderClocks);
  document.querySelector('#editForm').onsubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      if (!clock.completedAt) {
        const targetTimestamp = dateTimeToTimestamp(data.get('date'), data.get('time'));
        if (targetTimestamp <= 0) throw new Error('Invalid event time.');
        clock.targetTimestamp = targetTimestamp;
        clock.completedAt = targetTimestamp <= Date.now() ? targetTimestamp : null;
        clock.expiresAt = clock.completedAt ? clock.completedAt + 72 * 3600000 : null;
      }
      clock.title = data.get('title').trim() || 'Countdown';
      clock.description = data.get('description').trim();
      clock.position = { x: Number(data.get('positionX')), y: Number(data.get('positionY')) };
      clock.size = Number(data.get('size'));
      clock.updatedAt = Date.now();

      const desktopImage = form.elements.desktopImage.files[0];
      const mobileImage = form.elements.mobileImage.files[0];
      if (desktopImage) clock.desktopImage = await validateImageFile(desktopImage);
      if (mobileImage) clock.mobileImage = await validateImageFile(mobileImage);
      await putClock(clock);
      await selectClock(clock);
      toast('Clock updated.');
      renderClocks();
    } catch (error) {
      toast(error.message);
    }
  };
}

async function startAudio() {
  if (!soundEnabled || !activeClock || activeClock.targetTimestamp <= Date.now()
    || document.visibilityState !== 'visible' || !document.hasFocus()) return;
  await audioEngine.play();
}

function reportAudioFailure() {
  if (audioPlaybackWarningShown) return;
  audioPlaybackWarningShown = true;
  toast('Browser blocked ticking sound. The countdown still works.');
}

async function setSound(enabled) {
  soundEnabled = enabled;
  await setSetting('soundEnabled', enabled);
  elements.mute.textContent = enabled ? '🔊' : '🔇';
  elements.mute.title = enabled ? 'Mute ticking sound' : 'Enable ticking sound';
  elements.mute.setAttribute('aria-label', elements.mute.title);
  if (enabled) {
    audioPlaybackWarningShown = false;
    await startAudio();
  }
  else audioEngine.stop();
}

elements.mute.addEventListener('click', async () => {
  if (soundEnabled) await setSound(false);
  else setSound(true).catch(reportAudioFailure);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) audioEngine.stop();
  else if (soundEnabled) startAudio().catch(reportAudioFailure);
});
window.addEventListener('blur', () => audioEngine.stop());
window.addEventListener('focus', () => {
  if (soundEnabled) startAudio().catch(reportAudioFailure);
});

document.querySelectorAll('[data-panel]').forEach((button) => button.addEventListener('click', () => {
  if (button.dataset.panel === 'clocks') renderClocks();
  if (button.dataset.panel === 'create') renderCreate();
  if (button.dataset.panel === 'settings') renderSettings();
}));

function renderSettings() {
  elements.content.innerHTML = `
    <div class="editor">
      <label>Persistent browser storage
        <button class="text-button" id="requestStorage">Request persistent storage</button>
      </label>
      <button class="text-button" id="removeImages">Remove all background images</button>
    </div>`;
  document.querySelector('#requestStorage').addEventListener('click', async () => {
    if (!navigator.storage?.persist) return toast('Persistent storage is not supported by this browser.');
    const granted = await navigator.storage.persist();
    toast(granted ? 'Persistent storage enabled.' : 'Persistent storage permission was not granted.');
  });
  document.querySelector('#removeImages').addEventListener('click', async () => {
    for (const clock of clocks) {
      clock.desktopImage = null;
      clock.mobileImage = null;
      await putClock(clock);
    }
    if (activeClock) applyBackground(activeClock);
    toast('Background images removed.');
  });
}

document.querySelector('#importButton').addEventListener('click', () => elements.fileInput.click());
elements.fileInput.addEventListener('change', () => importFiles(elements.fileInput.files));

async function importFiles(files) {
  for (const file of files) {
    try {
      const result = await importClockFile(file, clocks);
      if (result.duplicate) {
        const shouldImport = window.confirm('A matching clock already exists. Import an independent copy?');
        if (!shouldImport) continue;
        const copyResult = await importClockFile(file, clocks, true);
        clocks.push(copyResult.clock);
        await selectClock(copyResult.clock);
      } else {
        clocks.push(result.clock);
        await selectClock(result.clock);
      }
      toast('Clock imported.');
    } catch (error) {
      toast(error.message);
    }
  }
  elements.fileInput.value = '';
}

document.addEventListener('dragover', (event) => event.preventDefault());
document.addEventListener('drop', async (event) => {
  event.preventDefault();
  if (event.dataTransfer?.files?.length) await importFiles(event.dataTransfer.files);
});

async function initialize() {
  clocks = await getAllClocks();
  const now = Date.now();
  for (const clock of clocks) {
    if (isExpired(clock, now)) {
      await deleteClock(clock.id);
    } else if (!isDisplayFormat(clock.displayFormat)) {
      const createdAt = Number.isFinite(clock.createdAt) ? clock.createdAt : now;
      clock.displayFormat = getDisplayFormatForTarget(clock.targetTimestamp, createdAt);
      await putClock(clock);
    }
  }
  clocks = clocks.filter((clock) => !isExpired(clock, now));
  const activeId = await getSetting('activeClockId');
  activeClock = clocks.find((clock) => clock.id === activeId) ?? clocks[0] ?? null;
  soundEnabled = await getSetting('soundEnabled', false);
  elements.mute.textContent = soundEnabled ? '🔊' : '🔇';
  if (activeClock) applyClockStyle(activeClock);
  if (soundEnabled) startAudio().catch(reportAudioFailure);
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  renderClocks();
  if ('serviceWorker' in navigator) {
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      }, { once: true });
    }
    const serviceWorkerUrl = `${import.meta.env.BASE_URL}sw.js?build=${__BUILD_ID__}`;
    navigator.serviceWorker.register(serviceWorkerUrl, {
      scope: import.meta.env.BASE_URL,
      updateViaCache: 'none',
    })
      .catch(() => toast('Offline updates could not be enabled. Reload after reconnecting.'));
  }
}

window.addEventListener('focus', () => initializeExpiryCheck());
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) initializeExpiryCheck();
});
async function initializeExpiryCheck() {
  const now = Date.now();
  const expired = clocks.filter((clock) => isExpired(clock, now));
  for (const clock of expired) await deleteClock(clock.id);
  if (expired.length) {
    clocks = clocks.filter((clock) => !expired.includes(clock));
    if (expired.includes(activeClock)) activeClock = clocks[0] ?? null;
    if (activeClock) await selectClock(activeClock);
    else countdown.stop();
  }
}

initialize().catch((error) => toast(error.message));
