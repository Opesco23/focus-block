const DEFAULT_DURATION = 25 * 60;
let blocklist = [];
let timerState = { running: false, duration: DEFAULT_DURATION, endTime: null, remaining: DEFAULT_DURATION };
let intervalId = null;

const timerEl = document.getElementById('timer');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const addBtn = document.getElementById('addBtn');
const siteInput = document.getElementById('siteInput');
const sitesList = document.getElementById('sitesList');

function formatTime(s){ const m = Math.floor(s/60).toString().padStart(2,'0'); const sec = Math.floor(s%60).toString().padStart(2,'0'); return `${m}:${sec}`; }

function updateButtons(){ if(timerState.running){ startBtn.disabled = true; pauseBtn.disabled = false; resetBtn.disabled = false; } else { startBtn.disabled = false; pauseBtn.disabled = true; resetBtn.disabled = false; } }

function startLocalUpdater(){ if(intervalId) clearInterval(intervalId); intervalId = setInterval(()=>{ if(timerState.running && timerState.endTime){ const remaining = Math.max(0, Math.round((timerState.endTime - Date.now())/1000)); timerEl.textContent = formatTime(remaining); if(remaining <= 0){ timerState.running = false; chrome.storage.local.set({timerState}); updateButtons(); clearInterval(intervalId); } } else { timerEl.textContent = formatTime(timerState.remaining || timerState.duration || DEFAULT_DURATION); } }, 500); }

function renderBlocklist(){ sitesList.innerHTML = ''; blocklist.forEach((site, idx) => { const li = document.createElement('li'); const span = document.createElement('span'); span.textContent = site; const btn = document.createElement('button'); btn.className = 'remove'; btn.textContent = 'Remove'; btn.addEventListener('click', () => { blocklist.splice(idx, 1); chrome.storage.local.set({blocklist}); chrome.runtime.sendMessage({type: 'UPDATE_BLOCKLIST', blocklist}); renderBlocklist(); }); li.appendChild(span); li.appendChild(btn); sitesList.appendChild(li); }); }

function normalizeInput(input){ input = input.trim(); if(!input) return ''; try{ const url = new URL(input.includes('://') ? input : 'https://' + input); return url.hostname.replace(/^www\./,''); } catch(e){ return input.replace(/^https?:\/\//,'').split('/')[0].replace(/^www\./,''); } }

addBtn.addEventListener('click', () => { const val = normalizeInput(siteInput.value); if(!val) return; if(blocklist.includes(val)) { siteInput.value = ''; return; } blocklist.push(val); chrome.storage.local.set({blocklist}); chrome.runtime.sendMessage({type: 'UPDATE_BLOCKLIST', blocklist}); renderBlocklist(); siteInput.value = ''; });

siteInput.addEventListener('keypress', (e) => { if(e.key === 'Enter') addBtn.click(); });

startBtn.addEventListener('click', () => { chrome.runtime.sendMessage({type: 'TIMER_START', duration: timerState.duration || DEFAULT_DURATION}, () => { chrome.storage.local.get('timerState', (res) => { timerState = res.timerState || timerState; updateButtons(); startLocalUpdater(); }); }); });

pauseBtn.addEventListener('click', () => { chrome.runtime.sendMessage({type: 'TIMER_PAUSE'}, () => { chrome.storage.local.get('timerState', (res) => { timerState = res.timerState || timerState; updateButtons(); }); }); });

resetBtn.addEventListener('click', () => { chrome.runtime.sendMessage({type: 'TIMER_RESET'}, () => { chrome.storage.local.get('timerState', (res) => { timerState = res.timerState || { running:false, duration:DEFAULT_DURATION, endTime:null, remaining:DEFAULT_DURATION }; updateButtons(); timerEl.textContent = formatTime(timerState.remaining || timerState.duration); clearInterval(intervalId); }); }); });

chrome.storage.onChanged.addListener((changes, area) => { if(changes.blocklist){ blocklist = changes.blocklist.newValue || []; renderBlocklist(); } if(changes.timerState){ timerState = changes.timerState.newValue || timerState; updateButtons(); if(timerState.running && timerState.endTime){ startLocalUpdater(); } else { clearInterval(intervalId); timerEl.textContent = formatTime(timerState.remaining || timerState.duration); } } });

window.addEventListener('unload', () => { if(intervalId) clearInterval(intervalId); });

function loadState(){ chrome.storage.local.get(['blocklist','timerState'], (res) => { blocklist = res.blocklist || []; timerState = res.timerState || { running:false, duration:DEFAULT_DURATION, endTime:null, remaining:DEFAULT_DURATION }; renderBlocklist(); updateButtons(); if(timerState.running && timerState.endTime){ startLocalUpdater(); } else { timerEl.textContent = formatTime(timerState.remaining || timerState.duration); } }); }

loadState();
