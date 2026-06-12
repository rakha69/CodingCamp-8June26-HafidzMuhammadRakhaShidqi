/* ============================================================
   PERSONAL DASHBOARD - app.js
   Vanilla JS | Local Storage | No frameworks
   ============================================================ */

// ── STORAGE HELPERS ──────────────────────────────────────────

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function load(key, fallback = null) {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : fallback;
}

// ── DOM REFERENCES ────────────────────────────────────────────

const datetimeEl   = document.getElementById('datetime');
const greetingEl   = document.getElementById('greeting');
const nameInput    = document.getElementById('nameInput');
const saveNameBtn  = document.getElementById('saveName');

const timerDisplay = document.getElementById('timerDisplay');
const progressFill = document.getElementById('progressFill');
const timerStatus  = document.getElementById('timerStatus');
const startBtn     = document.getElementById('startTimer');
const stopBtn      = document.getElementById('stopTimer');
const resetBtn     = document.getElementById('resetTimer');

const taskInput    = document.getElementById('taskInput');
const addTaskBtn   = document.getElementById('addTask');
const taskList     = document.getElementById('taskList');
const emptyTasks   = document.getElementById('emptyTasks');
const duplicateMsg = document.getElementById('duplicateMsg');

const linkName     = document.getElementById('linkName');
const linkUrl      = document.getElementById('linkUrl');
const addLinkBtn   = document.getElementById('addLink');
const linksList    = document.getElementById('linksList');
const emptyLinks   = document.getElementById('emptyLinks');

const themeToggle  = document.getElementById('themeToggle');

const editModal    = document.getElementById('editModal');
const modalOverlay = document.getElementById('modalOverlay');
const editInput    = document.getElementById('editInput');
const saveEditBtn  = document.getElementById('saveEdit');
const cancelEditBtn= document.getElementById('cancelEdit');

// ── GREETING & DATETIME ───────────────────────────────────────

const POMODORO_SECONDS = 25 * 60; // default 25 minutes

function getGreetingPhrase(hour) {
  if (hour >= 5  && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 21) return 'Good evening';
  return 'Good night';
}

function updateDatetime() {
  const now  = new Date();
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  const dayName = days[now.getDay()];
  const date    = now.getDate();
  const month   = months[now.getMonth()];
  const year    = now.getFullYear();
  const hours   = String(now.getHours()).padStart(2,'0');
  const minutes = String(now.getMinutes()).padStart(2,'0');
  const seconds = String(now.getSeconds()).padStart(2,'0');

  datetimeEl.textContent = `${dayName}, ${date} ${month} ${year} · ${hours}:${minutes}:${seconds}`;

  // Update greeting phrase based on time
  const name    = load('userName', '');
  const phrase  = getGreetingPhrase(now.getHours());
  const nameTag = name ? `, <span>${name}</span>` : '';
  greetingEl.innerHTML = `${phrase}${nameTag} 👋`;
}

updateDatetime();
setInterval(updateDatetime, 1000);

// ── CUSTOM NAME (Challenge) ────────────────────────────────────

function initName() {
  const saved = load('userName', '');
  if (saved) nameInput.value = saved;
}

saveNameBtn.addEventListener('click', () => {
  const name = nameInput.value.trim();
  save('userName', name);
  updateDatetime(); // refresh greeting immediately
});

nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveNameBtn.click();
});

initName();

// ── LIGHT / DARK MODE (Challenge) ─────────────────────────────

function initTheme() {
  const theme = load('theme', 'light');
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next    = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  themeToggle.textContent = next === 'dark' ? '☀️' : '🌙';
  save('theme', next);
});

initTheme();

// ── FOCUS TIMER ────────────────────────────────────────────────

let timerInterval  = null;
let timeLeft       = POMODORO_SECONDS;
let totalTime      = POMODORO_SECONDS;
let timerRunning   = false;

function formatTime(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateTimerUI() {
  timerDisplay.textContent = formatTime(timeLeft);
  const pct = ((totalTime - timeLeft) / totalTime) * 100;
  progressFill.style.width = `${100 - pct}%`;
}

function setTimerStatus(text) {
  timerStatus.textContent = text;
}

startBtn.addEventListener('click', () => {
  if (timerRunning) return;
  timerRunning = true;
  setTimerStatus('Focusing…');

  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimerUI();

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      timerRunning = false;
      setTimerStatus('✅ Session complete! Take a break.');
      timerDisplay.textContent = '00:00';
      progressFill.style.width = '0%';
    }
  }, 1000);
});

stopBtn.addEventListener('click', () => {
  if (!timerRunning) return;
  clearInterval(timerInterval);
  timerRunning = false;
  setTimerStatus('Paused');
});

resetBtn.addEventListener('click', () => {
  clearInterval(timerInterval);
  timerRunning = false;
  timeLeft  = totalTime;
  updateTimerUI();
  setTimerStatus('Ready');
});

updateTimerUI();

// ── TO-DO LIST ─────────────────────────────────────────────────

let tasks        = load('tasks', []);
let editingIndex = null;

function saveTasks() {
  save('tasks', tasks);
}

function renderTasks() {
  taskList.innerHTML = '';

  if (tasks.length === 0) {
    emptyTasks.classList.remove('hidden');
    return;
  }

  emptyTasks.classList.add('hidden');

  tasks.forEach((task, i) => {
    const li = document.createElement('li');
    li.className = `task-item${task.done ? ' done' : ''}`;

    li.innerHTML = `
      <input type="checkbox" class="task-checkbox" ${task.done ? 'checked' : ''} data-index="${i}" />
      <span class="task-text">${escapeHTML(task.text)}</span>
      <div class="task-actions">
        <button class="task-btn edit" data-index="${i}" title="Edit">✏️</button>
        <button class="task-btn delete" data-index="${i}" title="Delete">🗑️</button>
      </div>
    `;

    taskList.appendChild(li);
  });
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// Add task
function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  // Challenge: Prevent duplicate tasks (case-insensitive)
  const isDuplicate = tasks.some(t => t.text.toLowerCase() === text.toLowerCase());
  if (isDuplicate) {
    duplicateMsg.classList.remove('hidden');
    setTimeout(() => duplicateMsg.classList.add('hidden'), 2500);
    return;
  }

  duplicateMsg.classList.add('hidden');
  tasks.push({ text, done: false });
  saveTasks();
  renderTasks();
  taskInput.value = '';
  taskInput.focus();
}

addTaskBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTask();
});

// Delegate clicks inside task list
taskList.addEventListener('click', (e) => {
  const index = parseInt(e.target.dataset.index);

  if (e.target.classList.contains('task-checkbox')) {
    tasks[index].done = e.target.checked;
    saveTasks();
    renderTasks();
    return;
  }

  if (e.target.classList.contains('edit')) {
    openEditModal(index);
    return;
  }

  if (e.target.classList.contains('delete')) {
    tasks.splice(index, 1);
    saveTasks();
    renderTasks();
    return;
  }
});

// Edit modal
function openEditModal(index) {
  editingIndex = index;
  editInput.value = tasks[index].text;
  editModal.classList.remove('hidden');
  modalOverlay.classList.remove('hidden');
  editInput.focus();
}

function closeEditModal() {
  editModal.classList.add('hidden');
  modalOverlay.classList.add('hidden');
  editingIndex = null;
}

saveEditBtn.addEventListener('click', () => {
  const newText = editInput.value.trim();
  if (!newText || editingIndex === null) return;

  // Check duplicate excluding current item
  const isDuplicate = tasks.some((t, i) =>
    i !== editingIndex && t.text.toLowerCase() === newText.toLowerCase()
  );

  if (isDuplicate) {
    editInput.style.borderColor = 'var(--danger)';
    setTimeout(() => editInput.style.borderColor = '', 1500);
    return;
  }

  tasks[editingIndex].text = newText;
  saveTasks();
  renderTasks();
  closeEditModal();
});

cancelEditBtn.addEventListener('click', closeEditModal);
modalOverlay.addEventListener('click', closeEditModal);
editInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveEditBtn.click();
  if (e.key === 'Escape') closeEditModal();
});

renderTasks();

// ── QUICK LINKS ────────────────────────────────────────────────

let links = load('quickLinks', []);

function saveLinks() {
  save('quickLinks', links);
}

function getFavicon(url) {
  try {
    const domain = new URL(url).origin;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  } catch {
    return '';
  }
}

function renderLinks() {
  linksList.innerHTML = '';

  if (links.length === 0) {
    emptyLinks.classList.remove('hidden');
    return;
  }

  emptyLinks.classList.add('hidden');

  links.forEach((link, i) => {
    const favicon = getFavicon(link.url);

    const a = document.createElement('a');
    a.href   = link.url;
    a.target = '_blank';
    a.rel    = 'noopener noreferrer';
    a.className = 'link-item';

    a.innerHTML = `
      ${favicon ? `<img src="${favicon}" width="16" height="16" alt="" onerror="this.remove()" />` : '🔗'}
      ${escapeHTML(link.name)}
      <button class="link-delete" data-index="${i}" title="Remove">✕</button>
    `;

    linksList.appendChild(a);
  });
}

function addLink() {
  const name = linkName.value.trim();
  let   url  = linkUrl.value.trim();

  if (!name || !url) return;

  // Auto-add https if missing
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

  links.push({ name, url });
  saveLinks();
  renderLinks();
  linkName.value = '';
  linkUrl.value  = '';
  linkName.focus();
}

addLinkBtn.addEventListener('click', addLink);
linkUrl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addLink();
});

// Delete link via delegated click
linksList.addEventListener('click', (e) => {
  const btn = e.target.closest('.link-delete');
  if (!btn) return;
  e.preventDefault(); // prevent anchor navigation
  const index = parseInt(btn.dataset.index);
  links.splice(index, 1);
  saveLinks();
  renderLinks();
});

renderLinks();
