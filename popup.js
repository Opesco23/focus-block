const DEFAULT_DURATION = 25 * 60;
let blocklist = [];
let timerState = {
  running: false,
  duration: DEFAULT_DURATION,
  endTime: null,
  remaining: DEFAULT_DURATION,
};
let intervalId = null;

const timerEl = document.getElementById('timer');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const addBtn = document.getElementById('addBtn');
const siteInput = document.getElementById('siteInput');
const sitesList = document.getElementById('sitesList');
const durationSelect = document.getElementById('durationSelect');
const blockStatus = document.getElementById('blockStatus');
const clearAllBtn = document.getElementById('clearAllBtn');

function formatTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, '0');
  const sec = Math.floor(s % 60).toString().padStart(2, '0');
  return `${m}:${sec}`;
}

function updateButtons() {
  startBtn.disabled = timerState.running;
  pauseBtn.disabled = !timerState.running;
  resetBtn.disabled = false;
  durationSelect.disabled = timerState.running;
}

function updateBlockStatus() {
  if (timerState.running) {
    const count = blocklist.length;
    blockStatus.textContent = `Blocking ${count} site${count !== 1 ? 's' : ''}`;
    blockStatus.className = 'status active';
  } else {
    blockStatus.textContent = 'Idle';
    blockStatus.className = 'status idle';
  }
}

function startLocalUpdater() {
  if (intervalId) clearInterval(intervalId);
  intervalId = setInterval(() => {
    if (timerState.running && timerState.endTime) {
      const remaining = Math.max(0, Math.round((timerState.endTime - Date.now()) / 1000));
      timerEl.textContent = formatTime(remaining);
      if (remaining <= 0) {
        timerState.running = false;
        chrome.storage.local.set({ timerState }, () => {});
        updateButtons();
        updateBlockStatus();
        clearInterval(intervalId);
      }
    } else {
      timerEl.textContent = formatTime(timerState.remaining || timerState.duration);
    }
  }, 500);
}

function renderBlocklist() {
  sitesList.innerHTML = '';
  blocklist.forEach((site, idx) => {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = site;
    const btn = document.createElement('button');
    btn.className = 'remove';
    btn.textContent = 'Remove';
    btn.addEventListener('click', () => {
      blocklist.splice(idx, 1);
      chrome.storage.local.set({ blocklist }, () => {});
      chrome.runtime.sendMessage({ type: 'UPDATE_BLOCKLIST', blocklist });
      renderBlocklist();
    });
    li.appendChild(span);
    li.appendChild(btn);
    sitesList.appendChild(li);
  });
  updateBlockStatus();
}

function normalizeInput(input) {
  input = input.trim();
  if (!input) return '';
  try {
    const url = new URL(input.includes('://') ? input : 'https://' + input);
    return url.hostname.replace(/^www\./, '');
  } catch (e) {
    return input.replace(/^https?:\/\//, '').split('/')[0].replace(/^www\./, '');
  }
}

durationSelect.addEventListener('change', () => {
  if (timerState.running) return;
  const mins = parseInt(durationSelect.value, 10);
  const secs = mins * 60;
  timerState.duration = secs;
  timerState.remaining = secs;
  timerEl.textContent = formatTime(secs);
  chrome.storage.local.set({ timerState }, () => {});
});

addBtn.addEventListener('click', () => {
  const val = normalizeInput(siteInput.value);
  if (!val) return;
  if (blocklist.includes(val)) {
    siteInput.value = '';
    return;
  }
  blocklist.push(val);
  chrome.storage.local.set({ blocklist }, () => {});
  chrome.runtime.sendMessage({ type: 'UPDATE_BLOCKLIST', blocklist });
  renderBlocklist();
  siteInput.value = '';
});

siteInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addBtn.click();
});

clearAllBtn.addEventListener('click', () => {
  if (blocklist.length === 0) return;
  blocklist = [];
  chrome.storage.local.set({ blocklist }, () => {});
  chrome.runtime.sendMessage({ type: 'UPDATE_BLOCKLIST', blocklist });
  renderBlocklist();
});

startBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage(
    { type: 'TIMER_START', duration: timerState.duration || DEFAULT_DURATION },
    () => {
      if (chrome.runtime.lastError) return;
      chrome.storage.local.get('timerState', (res) => {
        timerState = res.timerState || timerState;
        updateButtons();
        updateBlockStatus();
        startLocalUpdater();
      });
    }
  );
});

pauseBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'TIMER_PAUSE' }, () => {
    if (chrome.runtime.lastError) return;
    chrome.storage.local.get('timerState', (res) => {
      timerState = res.timerState || timerState;
      updateButtons();
      updateBlockStatus();
    });
  });
});

resetBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'TIMER_RESET' }, () => {
    if (chrome.runtime.lastError) return;
    chrome.storage.local.get('timerState', (res) => {
      timerState = res.timerState || {
        running: false,
        duration: DEFAULT_DURATION,
        endTime: null,
        remaining: DEFAULT_DURATION,
      };
      updateButtons();
      updateBlockStatus();
      timerEl.textContent = formatTime(timerState.remaining || timerState.duration);
      clearInterval(intervalId);
    });
  });
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.blocklist) {
    blocklist = changes.blocklist.newValue || [];
    renderBlocklist();
  }
  if (changes.timerState) {
    timerState = changes.timerState.newValue || timerState;
    updateButtons();
    updateBlockStatus();
    if (timerState.running && timerState.endTime) {
      startLocalUpdater();
    } else {
      clearInterval(intervalId);
      timerEl.textContent = formatTime(timerState.remaining || timerState.duration);
    }
  }
});

window.addEventListener('unload', () => {
  if (intervalId) clearInterval(intervalId);
});

function loadState() {
  chrome.storage.local.get(['blocklist', 'timerState'], (res) => {
    blocklist = res.blocklist || [];
    timerState = res.timerState || {
      running: false,
      duration: DEFAULT_DURATION,
      endTime: null,
      remaining: DEFAULT_DURATION,
    };
    renderBlocklist();
    updateButtons();
    updateBlockStatus();
    if (timerState.running && timerState.endTime) {
      startLocalUpdater();
    } else {
      clearInterval(intervalId);
      const display = timerState.remaining || timerState.duration;
      timerEl.textContent = formatTime(display);
      durationSelect.value = String(Math.floor(display / 60));
    }
  });
}

loadState();
