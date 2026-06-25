const DEFAULT_DURATION = 25 * 60;
const DNR_BASE_ID = 1000;

function buildDNRRulesForList(list) {
  const rules = [];
  (list || []).forEach((entry, i) => {
    if (!entry) return;
    const host = String(entry)
      .trim()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];
    if (!host) return;
    const id = DNR_BASE_ID + i;
    rules.push({
      id,
      priority: 1,
      action: { type: 'block' },
      condition: { urlFilter: `||${host}^`, resourceTypes: ['main_frame'] },
    });
  });
  return rules;
}

function applyDynamicRules(rules, cb) {
  chrome.declarativeNetRequest.getDynamicRules((existing) => {
    if (chrome.runtime.lastError) return;
    const removeIds = (existing || []).map((r) => r.id);
    chrome.declarativeNetRequest.updateDynamicRules(
      { removeRuleIds: removeIds, addRules: rules },
      () => {
        if (typeof cb === 'function') cb();
      }
    );
  });
}

function enableBlocking() {
  chrome.storage.local.get('blocklist', (res) => {
    if (chrome.runtime.lastError) return;
    const list = res.blocklist || [];
    const rules = buildDNRRulesForList(list);
    applyDynamicRules(rules);
  });
}

function disableBlocking() {
  chrome.declarativeNetRequest.getDynamicRules((existing) => {
    if (chrome.runtime.lastError) return;
    const removeIds = (existing || []).map((r) => r.id);
    if (removeIds.length) {
      chrome.declarativeNetRequest.updateDynamicRules(
        { removeRuleIds: removeIds, addRules: [] },
        () => {}
      );
    }
  });
}

function restoreTimerState() {
  chrome.storage.local.get('timerState', (res) => {
    if (chrome.runtime.lastError) return;
    const ts = res.timerState;
    if (ts && ts.running && ts.endTime) {
      if (ts.endTime > Date.now()) {
        chrome.alarms.create('focus_timer', { when: ts.endTime });
        enableBlocking();
      } else {
        finishTimer();
      }
    }
  });
}

restoreTimerState();

chrome.runtime.onInstalled.addListener(restoreTimerState);

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'TIMER_START') {
    const duration = Number(msg.duration) || DEFAULT_DURATION;
    const endTime = Date.now() + duration * 1000;
    const timerState = { running: true, duration, endTime, remaining: duration };
    chrome.storage.local.set({ timerState }, () => {
      chrome.alarms.create('focus_timer', { when: endTime });
      enableBlocking();
      if (typeof sendResponse === 'function') sendResponse({ ok: true });
    });
    return true;
  }

  if (msg && msg.type === 'TIMER_PAUSE') {
    chrome.storage.local.get('timerState', (res) => {
      if (chrome.runtime.lastError) return;
      const ts = res.timerState || {};
      let remaining = ts.remaining || ts.duration || DEFAULT_DURATION;
      if (ts.running && ts.endTime) {
        remaining = Math.max(0, Math.round((ts.endTime - Date.now()) / 1000));
      }
      chrome.alarms.clear('focus_timer', () => {
        const newState = {
          running: false,
          duration: ts.duration || DEFAULT_DURATION,
          endTime: null,
          remaining,
        };
        chrome.storage.local.set({ timerState: newState }, () => {
          disableBlocking();
          if (typeof sendResponse === 'function') sendResponse({ ok: true });
        });
      });
    });
    return true;
  }

  if (msg && msg.type === 'TIMER_RESET') {
    chrome.alarms.clear('focus_timer', () => {
      const newState = {
        running: false,
        duration: DEFAULT_DURATION,
        endTime: null,
        remaining: DEFAULT_DURATION,
      };
      chrome.storage.local.set({ timerState: newState }, () => {
        disableBlocking();
        if (typeof sendResponse === 'function') sendResponse({ ok: true });
      });
    });
    return true;
  }

  if (msg && msg.type === 'UPDATE_BLOCKLIST') {
    chrome.storage.local.set({ blocklist: msg.blocklist || [] }, () => {
      chrome.storage.local.get('timerState', (r) => {
        if (chrome.runtime.lastError) return;
        if (r.timerState && r.timerState.running) enableBlocking();
        if (typeof sendResponse === 'function') sendResponse({ ok: true });
      });
    });
    return true;
  }
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'focus_timer') {
    finishTimer();
  }
});

function finishTimer() {
  chrome.storage.local.get('timerState', (res) => {
    if (chrome.runtime.lastError) return;
    const ts = res.timerState || {};
    const newState = {
      running: false,
      duration: ts.duration || DEFAULT_DURATION,
      endTime: null,
      remaining: 0,
    };
    chrome.storage.local.set({ timerState: newState }, () => {
      disableBlocking();
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: 'Focus Block',
        message: 'Your focus session is complete!',
      });
    });
  });
}
