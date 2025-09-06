
// helpers & selectors
const qs = (s, el = document) => el.querySelector(s);
const qsa = (s, el = document) => [...el.querySelectorAll(s)];

const tabs = qsa('.tab');
const taskListEl = qs('#taskList');
const openAddBtn = qs('#openAdd');
const backdrop = qs('#backdrop');
const taskInput = qs('#taskInput');
const dueInput = qs('#dueInput');
const prioritySelect = qs('#prioritySelect');
const notesInput = qs('#notes');
const saveBtn = qs('#saveBtn');
const cancelBtn = qs('#cancelBtn');
const modalTitle = qs('#modalTitle');

function uid() { return Math.random().toString(36).slice(2,9); }
function todayStr(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().split('T')[0];
}
function parseLocalDate(s) { return new Date(s + 'T00:00:00'); }
function isTodayDate(s) {
  if (!s) return false;
  const d = parseLocalDate(s);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}
function isOverdueDate(s) {
  if (!s) return false;
  const d = parseLocalDate(s);
  const n = new Date(); const todayStart = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return d < todayStart;
}
function formatReadable(s) {
  if (!s) return '';
  try {
    const d = parseLocalDate(s);
    return d.toLocaleDateString(undefined, { weekday:'short', month:'short', day:'numeric' });
  } catch { return s; }
}

// tasks state (persisted)
let tasks = JSON.parse(localStorage.getItem('todo.tasks') || 'null') || [
  // sample tasks only created if localStorage empty
  { id: uid(), title: 'Draft Project Proposal', due: todayStr(), priority: 'high', notes: '', completed: false },
  { id: uid(), title: 'Get Groceries', due: todayStr(1), priority: 'medium', notes: '', completed: false },
  { id: uid(), title: 'Send Mail', due: todayStr(-1), priority: 'medium', notes: '', completed: false },
];

function persist() { localStorage.setItem('todo.tasks', JSON.stringify(tasks)); }

// UI state
let currentFilter = 'today';
let editingId = null;

// Rendering
function render() {
  taskListEl.innerHTML = '';
  const filtered = tasks.filter(t => {
    if (t.completed) return false; // do not show completed in main lists
    if (currentFilter === 'today') return isTodayDate(t.due) || (!t.due);
    if (currentFilter === 'pending') return !isOverdueDate(t.due);
    if (currentFilter === 'overdue') return isOverdueDate(t.due);
    return true;
  });

  filtered.forEach(task => {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.dataset.id = task.id;

    // left: checkbox + title
    const left = document.createElement('div'); left.className = 'task-left';
    const cb = document.createElement('div'); cb.className = 'task-checkbox';
    if (task.completed) cb.style.background = 'linear-gradient(180deg,#3aa66a,#2f7b3f)';
    cb.addEventListener('click', () => toggleComplete(task.id));
    left.appendChild(cb);

    const txt = document.createElement('div'); txt.className = 'task-text'; txt.textContent = task.title;
    if (task.completed) txt.style.textDecoration = 'line-through';
    left.appendChild(txt);

    // meta: due
    const meta = document.createElement('div'); meta.className = 'task-meta';
    const due = document.createElement('div'); due.className = 'due';
    due.textContent = task.due ? formatReadable(task.due) : '';
    meta.appendChild(due);

    // actions
    const actions = document.createElement('div'); actions.className = 'task-actions';
    const editBtn = document.createElement('button'); editBtn.className = 'icon-btn'; editBtn.title = 'Edit'; editBtn.innerText = '✎';
    editBtn.addEventListener('click', () => openEdit(task.id));
    actions.appendChild(editBtn);

    const delBtn = document.createElement('button'); delBtn.className = 'icon-btn'; delBtn.title = 'Delete'; delBtn.innerText = '🗑';
    delBtn.addEventListener('click', () => deleteTask(task.id));
    actions.appendChild(delBtn);

    const pill = document.createElement('div'); pill.className = 'priority-pill';
    if (task.priority === 'high') pill.style.background = 'var(--danger)';
    else if (task.priority === 'medium') pill.style.background = 'var(--warning)';
    else pill.style.background = '#c8e6c9';
    actions.appendChild(pill);

    card.appendChild(left);
    card.appendChild(meta);
    card.appendChild(actions);
    taskListEl.appendChild(card);
  });

  persist();
}

// actions
function toggleComplete(id) {
  const idx = tasks.findIndex(t => t.id === id);
  if (idx === -1) return;
  tasks[idx].completed = !tasks[idx].completed;
  render();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  render();
}

function openEdit(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  editingId = id;
  modalTitle.textContent = 'Edit Task';
  taskInput.value = t.title;
  dueInput.value = t.due || '';
  prioritySelect.value = t.priority || 'low';
  notesInput.value = t.notes || '';
  showModal();
}

function openAdd() {
  editingId = null;
  modalTitle.textContent = 'Add Task';
  taskInput.value = '';
  dueInput.value = '';
  prioritySelect.value = 'low';
  notesInput.value = '';
  showModal();
}

// modal control
function showModal() { backdrop.style.display = 'flex'; backdrop.setAttribute('aria-hidden','false'); }
function closeModal() { backdrop.style.display = 'none'; backdrop.setAttribute('aria-hidden','true'); }

function saveFromModal() {
  const title = taskInput.value.trim();
  if (!title) { alert('Please enter task title'); return; }
  const due = dueInput.value || null;
  const priority = prioritySelect.value || 'low';
  const notes = notesInput.value || '';

  if (editingId) {
    const t = tasks.find(x => x.id === editingId);
    if (t) {
      t.title = title;
      t.due = due;
      t.priority = priority;
      t.notes = notes;
    }
  } else {
    tasks.unshift({
      id: uid(),
      title,
      due,
      priority,
      notes,
      completed: false
    });
  }

  closeModal();
  render();
}

// tab handling
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('tab--active'));
    tab.classList.add('tab--active');
    currentFilter = tab.dataset.filter;
    render();
  });
});

// modal events
openAddBtn.addEventListener('click', openAdd);
cancelBtn.addEventListener('click', closeModal);
saveBtn.addEventListener('click', saveFromModal);
backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });

// init
render();
