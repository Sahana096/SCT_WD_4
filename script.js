// ══════════════════════════════════════════════
//  STATE & STORAGE
// ══════════════════════════════════════════════
let tasks       = loadTasks();
let currentFilter = 'all';
let searchQuery   = '';
let editingId     = null;

function loadTasks() {
  try { return JSON.parse(localStorage.getItem('todo_tasks')) || []; }
  catch { return []; }
}

function saveTasks() {
  localStorage.setItem('todo_tasks', JSON.stringify(tasks));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ══════════════════════════════════════════════
//  ELEMENTS
// ══════════════════════════════════════════════
const taskTitleEl    = document.getElementById('taskTitle');
const taskDescEl     = document.getElementById('taskDesc');
const taskDateEl     = document.getElementById('taskDate');
const taskTimeEl     = document.getElementById('taskTime');
const taskCategoryEl = document.getElementById('taskCategory');
const taskPriorityEl = document.getElementById('taskPriority');
const addBtn         = document.getElementById('addBtn');

const searchInput    = document.getElementById('searchInput');
const filterBtns     = document.querySelectorAll('.filter-btn');
const taskList       = document.getElementById('taskList');
const emptyState     = document.getElementById('emptyState');
const bulkActions    = document.getElementById('bulkActions');

const headerSub      = document.getElementById('headerSub');
const statTotal      = document.getElementById('statTotal');
const statDone       = document.getElementById('statDone');
const statPending    = document.getElementById('statPending');

const modalOverlay   = document.getElementById('modalOverlay');
const modalClose     = document.getElementById('modalClose');
const modalCancel    = document.getElementById('modalCancel');
const modalSave      = document.getElementById('modalSave');

const editTitleEl    = document.getElementById('editTitle');
const editDescEl     = document.getElementById('editDesc');
const editDateEl     = document.getElementById('editDate');
const editTimeEl     = document.getElementById('editTime');
const editCategoryEl = document.getElementById('editCategory');
const editPriorityEl = document.getElementById('editPriority');

const clearDoneBtn   = document.getElementById('clearDoneBtn');
const clearAllBtn    = document.getElementById('clearAllBtn');

// ══════════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════════
render();

// Set today as default date
taskDateEl.value = getTodayStr();

// ══════════════════════════════════════════════
//  ADD TASK
// ══════════════════════════════════════════════
addBtn.addEventListener('click', addTask);
taskTitleEl.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });

function addTask() {
  const title = taskTitleEl.value.trim();
  if (!title) {
    taskTitleEl.focus();
    taskTitleEl.style.borderColor = 'var(--red)';
    setTimeout(() => taskTitleEl.style.borderColor = '', 1200);
    return;
  }

  const task = {
    id:        generateId(),
    title,
    desc:      taskDescEl.value.trim(),
    date:      taskDateEl.value,
    time:      taskTimeEl.value,
    category:  taskCategoryEl.value,
    priority:  taskPriorityEl.value,
    completed: false,
    createdAt: Date.now()
  };

  tasks.unshift(task);
  saveTasks();

  // Reset form
  taskTitleEl.value    = '';
  taskDescEl.value     = '';
  taskDateEl.value     = getTodayStr();
  taskTimeEl.value     = '';
  taskCategoryEl.value = 'general';
  taskPriorityEl.value = 'medium';

  render();
  taskTitleEl.focus();
}

// ══════════════════════════════════════════════
//  TOGGLE COMPLETE
// ══════════════════════════════════════════════
function toggleComplete(id) {
  const task = tasks.find(t => t.id === id);
  if (task) { task.completed = !task.completed; saveTasks(); render(); }
}

// ══════════════════════════════════════════════
//  DELETE TASK
// ══════════════════════════════════════════════
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  render();
}

// ══════════════════════════════════════════════
//  EDIT TASK
// ══════════════════════════════════════════════
function openEdit(id) {
  const task   = tasks.find(t => t.id === id);
  if (!task) return;
  editingId = id;

  editTitleEl.value    = task.title;
  editDescEl.value     = task.desc;
  editDateEl.value     = task.date;
  editTimeEl.value     = task.time;
  editCategoryEl.value = task.category;
  editPriorityEl.value = task.priority;

  modalOverlay.classList.remove('hidden');
  editTitleEl.focus();
}

function closeModal() {
  modalOverlay.classList.add('hidden');
  editingId = null;
}

modalClose.addEventListener('click',  closeModal);
modalCancel.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });

modalSave.addEventListener('click', () => {
  const title = editTitleEl.value.trim();
  if (!title) { editTitleEl.focus(); return; }

  const task = tasks.find(t => t.id === editingId);
  if (task) {
    task.title    = title;
    task.desc     = editDescEl.value.trim();
    task.date     = editDateEl.value;
    task.time     = editTimeEl.value;
    task.category = editCategoryEl.value;
    task.priority = editPriorityEl.value;
    saveTasks();
    render();
  }
  closeModal();
});

// ══════════════════════════════════════════════
//  FILTERS & SEARCH
// ══════════════════════════════════════════════
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value.toLowerCase();
  render();
});

function getFilteredTasks() {
  const now = new Date();
  return tasks.filter(t => {
    // Search
    const matchSearch = !searchQuery ||
      t.title.toLowerCase().includes(searchQuery) ||
      t.desc.toLowerCase().includes(searchQuery) ||
      t.category.toLowerCase().includes(searchQuery);

    if (!matchSearch) return false;

    // Filter
    if (currentFilter === 'pending')   return !t.completed;
    if (currentFilter === 'completed') return t.completed;
    if (currentFilter === 'high')      return t.priority === 'high';
    if (currentFilter === 'overdue') {
      if (!t.date || t.completed) return false;
      const due = new Date(t.date + (t.time ? 'T' + t.time : 'T23:59'));
      return due < now;
    }
    return true; // 'all'
  });
}

// ══════════════════════════════════════════════
//  BULK ACTIONS
// ══════════════════════════════════════════════
clearDoneBtn.addEventListener('click', () => {
  if (tasks.some(t => t.completed)) {
    tasks = tasks.filter(t => !t.completed);
    saveTasks();
    render();
  }
});

clearAllBtn.addEventListener('click', () => {
  if (tasks.length && confirm('Clear ALL tasks? This cannot be undone.')) {
    tasks = [];
    saveTasks();
    render();
  }
});

// ══════════════════════════════════════════════
//  RENDER
// ══════════════════════════════════════════════
function render() {
  const filtered = getFilteredTasks();

  // Stats
  const total   = tasks.length;
  const done    = tasks.filter(t => t.completed).length;
  const pending = total - done;

  statTotal.textContent   = total;
  statDone.textContent    = done;
  statPending.textContent = pending;
  headerSub.textContent   = `${total} task${total !== 1 ? 's' : ''} · ${done} completed`;

  // Bulk actions visibility
  bulkActions.classList.toggle('hidden', total === 0);

  // Clear list
  taskList.innerHTML = '';

  if (filtered.length === 0) {
    const msg = searchQuery
      ? `No tasks match "${searchQuery}"`
      : currentFilter !== 'all'
        ? `No ${currentFilter} tasks`
        : 'No tasks yet. Add your first task above!';

    taskList.innerHTML = `
      <div class="empty-state">
        <span>📋</span>
        <p>${msg}</p>
      </div>`;
    return;
  }

  filtered.forEach(task => {
    const el = buildTaskEl(task);
    taskList.appendChild(el);
  });
}

// ══════════════════════════════════════════════
//  BUILD TASK ELEMENT
// ══════════════════════════════════════════════
function buildTaskEl(task) {
  const div = document.createElement('div');
  div.className = `task-item priority-${task.priority}${task.completed ? ' completed' : ''}`;

  // Date/time display
  let dateHTML = '';
  if (task.date) {
    const { label, cls } = getDateLabel(task.date, task.time);
    dateHTML = `<span class="task-datetime ${cls}">📅 ${label}</span>`;
  }

  // Description
  const descHTML = task.desc
    ? `<p class="task-desc">${escHtml(task.desc)}</p>`
    : '';

  div.innerHTML = `
    <div class="task-check" title="${task.completed ? 'Mark incomplete' : 'Mark complete'}">
      ${task.completed ? '✓' : ''}
    </div>
    <div class="task-body">
      <div class="task-top">
        <span class="task-title">${escHtml(task.title)}</span>
        <div class="task-badges">
          <span class="badge badge-${task.priority}">${task.priority}</span>
          <span class="badge-cat">${task.category}</span>
          ${task.completed ? '<span class="badge badge-done">Done</span>' : ''}
        </div>
      </div>
      ${descHTML}
      <div class="task-meta">
        ${dateHTML}
      </div>
    </div>
    <div class="task-actions">
      <button class="task-btn edit-btn"   title="Edit">✏️</button>
      <button class="task-btn delete-btn" title="Delete">🗑️</button>
    </div>
  `;

  // Events
  div.querySelector('.task-check').addEventListener('click',    () => toggleComplete(task.id));
  div.querySelector('.edit-btn').addEventListener('click',      () => openEdit(task.id));
  div.querySelector('.delete-btn').addEventListener('click',    () => deleteTask(task.id));

  return div;
}

// ══════════════════════════════════════════════
//  HELPERS
// ══════════════════════════════════════════════
function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

function getDateLabel(dateStr, timeStr) {
  const now   = new Date();
  const due   = new Date(dateStr + (timeStr ? 'T' + timeStr : 'T00:00'));
  const today = getTodayStr();
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const timeLabel = timeStr
    ? ' at ' + formatTime12(timeStr)
    : '';

  const isOverdue = !isNaN(due) && due < now && dateStr !== today;

  if (isOverdue) {
    return { label: `Overdue · ${formatDate(dateStr)}${timeLabel}`, cls: 'overdue' };
  }
  if (dateStr === today) {
    return { label: `Today${timeLabel}`, cls: 'today' };
  }
  if (dateStr === tomorrowStr) {
    return { label: `Tomorrow${timeLabel}`, cls: '' };
  }
  return { label: formatDate(dateStr) + timeLabel, cls: '' };
}

function formatDate(str) {
  const d = new Date(str + 'T00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime12(str) {
  const [h, m] = str.split(':').map(Number);
  const ampm   = h >= 12 ? 'PM' : 'AM';
  const hour   = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
