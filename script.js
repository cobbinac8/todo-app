/* =============================================
   TASKFLOW — script.js
   Interactive To-Do List App

   Topics covered (great for beginners!):
   ✔ DOM selection & manipulation
   ✔ Event listeners (click, keydown, change)
   ✔ localStorage (save/load data)
   ✔ Array methods (map, filter, find)
   ✔ Dynamic HTML creation
   ✔ CSS class toggling for UI states
============================================= */


/* ─────────────────────────────────────────────
   1. DOM SELECTION
   We grab references to HTML elements once
   and reuse them throughout the script.
   document.getElementById() is the fastest
   way to find a single element by its id.
───────────────────────────────────────────── */
const taskInput       = document.getElementById('taskInput');       // <input> text field
const addBtn          = document.getElementById('addBtn');          // "Add" button
const taskList        = document.getElementById('taskList');        // <ul> that holds tasks
const emptyState      = document.getElementById('emptyState');      // "No tasks" message
const taskCounter     = document.getElementById('taskCounter');     // task count pill
const inputError      = document.getElementById('inputError');      // validation message
const appFooter       = document.getElementById('appFooter');       // footer bar
const clearCompletedBtn = document.getElementById('clearCompletedBtn'); // "Clear completed"
const filterBtns      = document.querySelectorAll('.filter-btn');   // all 3 filter tabs


/* ─────────────────────────────────────────────
   2. APP STATE
   tasks    — the master array of task objects.
   filter   — which tab is active: 'all' | 'pending' | 'completed'

   Each task object looks like:
   {
     id:        1234567890,   // unique number (Date.now())
     text:      "Buy milk",   // the task label
     completed: false         // toggled when checkbox is clicked
   }
───────────────────────────────────────────── */
let tasks  = [];          // will be filled from localStorage on init
let filter = 'all';       // start on the "All" tab


/* ─────────────────────────────────────────────
   3. LOCALSTORAGE HELPERS
   localStorage stores data as strings, so we:
   • JSON.stringify(tasks) to SAVE  → converts array → string
   • JSON.parse(saved)     to LOAD  → converts string → array
───────────────────────────────────────────── */

/** Save the current tasks array to the browser's localStorage. */
function saveTasks() {
  localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
}

/**
 * Load tasks from localStorage when the page first opens.
 * If nothing is saved yet, fall back to an empty array.
 */
function loadTasks() {
  const saved = localStorage.getItem('taskflow_tasks');
  // If saved exists (not null), parse it; otherwise use []
  tasks = saved ? JSON.parse(saved) : [];
}


/* ─────────────────────────────────────────────
   4. ADDING A TASK
   Called when the user clicks Add or presses Enter.
───────────────────────────────────────────── */

/** Create a new task object and prepend it to the list. */
function addTask() {
  // .trim() removes leading/trailing whitespace
  const text = taskInput.value.trim();

  // Validate: don't allow empty tasks
  if (!text) {
    showError();
    return;   // stop the function early
  }

  // Build the task object
  const newTask = {
    id:        Date.now(),   // unique timestamp as ID
    text:      text,
    completed: false
  };

  // Add to the beginning of our array (newest tasks on top)
  tasks.unshift(newTask);

  // Persist to localStorage
  saveTasks();

  // Clear the input field and re-render the list
  taskInput.value = '';
  hideError();
  renderTasks();
}


/* ─────────────────────────────────────────────
   5. DELETING A TASK
───────────────────────────────────────────── */

/**
 * Remove a task from the array by its id.
 * Array.filter() returns a NEW array that only contains
 * items where the condition is true.
 *
 * @param {number} id - The task's unique id
 */
function deleteTask(id) {
  // Keep every task whose id is NOT the deleted one
  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  renderTasks();
}


/* ─────────────────────────────────────────────
   6. TOGGLING COMPLETION
───────────────────────────────────────────── */

/**
 * Flip a task's completed status between true and false.
 * Array.find() returns the first item that matches.
 *
 * @param {number} id - The task's unique id
 */
function toggleTask(id) {
  // Find the task object in the array
  const task = tasks.find(task => task.id === id);

  // If found, flip its completed property
  if (task) {
    task.completed = !task.completed;
  }

  saveTasks();
  renderTasks();
}


/* ─────────────────────────────────────────────
   7. CLEARING COMPLETED TASKS
───────────────────────────────────────────── */

/** Remove ALL completed tasks at once. */
function clearCompleted() {
  // Keep only tasks that are NOT completed
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  renderTasks();
}


/* ─────────────────────────────────────────────
   8. RENDERING / DISPLAYING TASKS
   This is the heart of the app.
   Every time data changes we call renderTasks()
   which rebuilds the visible list from scratch.
───────────────────────────────────────────── */

/**
 * Filter the tasks array based on the active tab,
 * then build HTML for each task and inject it into the DOM.
 */
function renderTasks() {

  // ── 8a. Filter tasks based on active tab ──
  let visibleTasks;

  if (filter === 'pending') {
    visibleTasks = tasks.filter(task => !task.completed);
  } else if (filter === 'completed') {
    visibleTasks = tasks.filter(task => task.completed);
  } else {
    visibleTasks = tasks;   // 'all' — show everything
  }

  // ── 8b. Build HTML for each visible task ──
  // Array.map() transforms each task object into an HTML string.
  // We join() the array into one big string.
  taskList.innerHTML = visibleTasks
    .map(task => createTaskHTML(task))
    .join('');

  // ── 8c. Show/hide the "No tasks" empty state ──
  emptyState.classList.toggle('visible', visibleTasks.length === 0);

  // ── 8d. Update the task counter pill ──
  const total = tasks.length;
  taskCounter.textContent = `${total} task${total !== 1 ? 's' : ''}`;

  // ── 8e. Show "Clear completed" footer only when relevant ──
  const hasCompleted = tasks.some(task => task.completed);
  appFooter.classList.toggle('visible', hasCompleted);

  // ── 8f. Attach event listeners to the newly created buttons ──
  // Because we just rebuilt the HTML, the old listeners are gone.
  // We re-attach them using event delegation below,
  // but for clarity we also attach directly here.
  attachTaskListeners();
}


/**
 * Build and return an HTML string for one task item.
 * Template literals (backtick strings) let us embed
 * JavaScript expressions directly inside HTML.
 *
 * @param  {Object} task - A task object
 * @returns {string} HTML string for a <li> element
 */
function createTaskHTML(task) {
  return `
    <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">

      <!-- Custom checkbox — checked state matches task.completed -->
      <input
        type="checkbox"
        class="task-checkbox"
        ${task.completed ? 'checked' : ''}
        aria-label="Mark task complete"
      />

      <!-- Task label text -->
      <span class="task-text">${escapeHTML(task.text)}</span>

      <!-- Delete button with an SVG trash icon -->
      <button class="delete-btn" aria-label="Delete task">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
          <path d="M10 11v6M14 11v6"/>
          <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
        </svg>
      </button>

    </li>
  `;
}


/* ─────────────────────────────────────────────
   9. EVENT LISTENERS ON TASK ITEMS
   Because task HTML is rebuilt on every render,
   we use EVENT DELEGATION:
   — Attach ONE listener to the parent <ul>
   — Check which child element was actually clicked
   This is more efficient than attaching to each item.
───────────────────────────────────────────── */

/**
 * Walk up the DOM from a clicked element to find
 * the parent .task-item and read its data-id attribute.
 */
function attachTaskListeners() {
  // Remove existing listener (prevent duplicates) by cloning
  // Instead we use event delegation on taskList set up once at the bottom.
  // This function intentionally left for clarity — see initEventListeners().
}


/* ─────────────────────────────────────────────
   10. VALIDATION HELPERS
───────────────────────────────────────────── */

function showError() {
  inputError.classList.add('visible');
  taskInput.classList.add('error-shake');
  // Remove the shake class after animation ends
  setTimeout(() => taskInput.classList.remove('error-shake'), 400);
}

function hideError() {
  inputError.classList.remove('visible');
}


/* ─────────────────────────────────────────────
   11. SECURITY HELPER
   escapeHTML prevents XSS attacks by converting
   special characters so they display as text,
   not as executable HTML.
   e.g. "<script>" becomes "&lt;script&gt;"
───────────────────────────────────────────── */
function escapeHTML(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}


/* ─────────────────────────────────────────────
   12. SET UP ALL EVENT LISTENERS
   We call this once when the page loads.
───────────────────────────────────────────── */
function initEventListeners() {

  // ── Add button click ──
  addBtn.addEventListener('click', addTask);

  // ── Press Enter inside the input field ──
  // event.key tells us which key was pressed
  taskInput.addEventListener('keydown', function(event) {
    if (event.key === 'Enter') addTask();
  });

  // ── Hide error when user starts typing again ──
  taskInput.addEventListener('input', hideError);

  // ── Filter tabs ──
  // forEach loops over every filter button and attaches a listener
  filterBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      // Remove 'active' class from ALL buttons
      filterBtns.forEach(b => b.classList.remove('active'));
      // Add 'active' to the one that was clicked
      btn.classList.add('active');
      // Update the active filter and re-render
      filter = btn.dataset.filter;   // reads data-filter attribute
      renderTasks();
    });
  });

  // ── EVENT DELEGATION for checkboxes and delete buttons ──
  // One listener on the <ul> handles all task interactions.
  taskList.addEventListener('click', function(event) {
    // event.target is the exact element clicked
    const target = event.target;

    // Walk up the DOM tree to find the parent <li>
    const li = target.closest('.task-item');
    if (!li) return;   // click was outside a task item

    // Read the task id from the data-id attribute (it's a string, so parse it)
    const id = parseInt(li.dataset.id, 10);

    // Was a checkbox clicked?
    if (target.classList.contains('task-checkbox')) {
      toggleTask(id);
    }

    // Was the delete button (or its child SVG) clicked?
    if (target.closest('.delete-btn')) {
      // Animate out before removing
      li.style.transition = 'opacity 0.2s, transform 0.2s';
      li.style.opacity    = '0';
      li.style.transform  = 'translateX(20px)';
      setTimeout(() => deleteTask(id), 200);
    }
  });

  // ── Clear completed ──
  clearCompletedBtn.addEventListener('click', clearCompleted);
}


/* ─────────────────────────────────────────────
   13. INITIALISE THE APP
   This runs when the page first loads.
   Order matters: load data → set up listeners → render.
───────────────────────────────────────────── */
function init() {
  loadTasks();           // 1. Pull saved tasks from localStorage
  initEventListeners();  // 2. Wire up all event handlers
  renderTasks();         // 3. Display tasks for the first time
}

// Kick everything off!
init();