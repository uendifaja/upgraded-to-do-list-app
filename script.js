// Polished To-Do app with custom categories, due dates, filtering and drag/drop
document.addEventListener("DOMContentLoaded", () => {
  // DOM references
  const taskInput = document.getElementById("taskInput");
  const addBtn = document.getElementById("addBtn");
  const dateInput = document.getElementById("dateInput");
  const categorySelect = document.getElementById("categorySelect");
  const newCategoryInput = document.getElementById("newCategoryInput");
  const addCategoryBtn = document.getElementById("addCategoryBtn");
  const taskList = document.getElementById("taskList");
  const filterSelect = document.getElementById("filterSelect");
  const showAllBtn = document.getElementById("showAllBtn");
  const showActiveBtn = document.getElementById("showActiveBtn");
  const showCompletedBtn = document.getElementById("showCompletedBtn");

  // Storage keys
  const TASKS_KEY = "todo_tasks_v1";
  const CATS_KEY = "todo_categories_v1";

  // App state
  let tasks = [];
  let categories = [];
  let filterState = "all";

  // --- Initialization ---
  loadCategories();
  loadTasks();
  renderCategoryOptions();
  renderFilterOptions();
  renderTasks();

  // --- Event listeners ---
  addBtn.addEventListener("click", handleAddTask);
  taskInput.addEventListener("keypress", (e) => { if (e.key === "Enter") handleAddTask(); });
  addCategoryBtn.addEventListener("click", handleAddCategory);
  newCategoryInput.addEventListener("keypress", (e) => { if (e.key === "Enter") handleAddCategory(); });

  filterSelect.addEventListener("change", renderTasks);
  showAllBtn.addEventListener("click", () => { filterState = "all"; applyQuickFilter("all"); });
  showActiveBtn.addEventListener("click", () => { applyQuickFilter("active"); });
  showCompletedBtn.addEventListener("click", () => { applyQuickFilter("completed"); });

  // drag state
  let draggedId = null;

  // --- Functions: Categories ---
  function loadCategories(){
    categories = JSON.parse(localStorage.getItem(CATS_KEY)) || [];
    // ensure there is at least a default category
    if (categories.length === 0) {
      categories = ["General", "Work", "Personal"];
      saveCategories();
    }
  }

  function saveCategories(){
    localStorage.setItem(CATS_KEY, JSON.stringify(categories));
    renderCategoryOptions();
    renderFilterOptions();
  }

  function handleAddCategory(){
    const name = newCategoryInput.value.trim();
    if (!name) return;
    if (!categories.includes(name)) categories.push(name);
    newCategoryInput.value = "";
    saveCategories();
  }

  function renderCategoryOptions(){
    // category select for input
    categorySelect.innerHTML = "";
    categories.forEach(cat => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      categorySelect.appendChild(opt);
    });
  }

  function renderFilterOptions(){
    filterSelect.innerHTML = '<option value="all">All categories</option>';
    categories.forEach(cat => {
      const o = document.createElement("option"); o.value = cat; o.textContent = cat; filterSelect.appendChild(o);
    });
  }

  // --- Functions: Tasks ---
  function loadTasks(){
    tasks = JSON.parse(localStorage.getItem(TASKS_KEY)) || [];
  }

  function saveTasks(){
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  }

  function createTaskObject(text, category, due){
    return {
      id: Date.now().toString(),
      text,
      category,
      due: due || null,
      completed: false
    };
  }

  function handleAddTask(){
    const text = taskInput.value.trim();
    const category = categorySelect.value || categories[0];
    const due = dateInput.value || null;
    if (!text) return;

    const task = createTaskObject(text, category, due);
    tasks.push(task);
    saveTasks();
    appendTaskToDOM(task);
    taskInput.value = "";
    dateInput.value = "";
  }

  function renderTasks(){
    // get filter values
    const categoryFilter = filterSelect.value; // 'all' or category
    const viewFilter = filterState || "all"; // 'all' | 'active' | 'completed'

    taskList.innerHTML = "";

    const visible = tasks.filter(t => {
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
      if (viewFilter === "active" && t.completed) return false;
      if (viewFilter === "completed" && !t.completed) return false;
      return true;
    });

    if (visible.length === 0){
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "No tasks yet. Add your first task!";
      taskList.appendChild(empty);
      return;
    }

    visible.forEach(task => appendTaskToDOM(task));
  }

  // quick filter state
  function applyQuickFilter(state){
    filterState = state;
    // update button appearance (optional)
    renderTasks();
  }

  // DOM append + wiring for a single task
  function appendTaskToDOM(task){
    // container
    const li = document.createElement("li");
    li.className = "task-item";
    li.draggable = true;
    li.dataset.id = task.id;

    // left
    const left = document.createElement("div");
    left.className = "task-left";

    const checkbox = document.createElement("div");
    checkbox.className = "checkbox";
    if (task.completed) checkbox.classList.add("checked");
    checkbox.innerHTML = task.completed ? "✓" : "";

    const content = document.createElement("div");
    content.style.display = "flex";
    content.style.flexDirection = "column";

    const title = document.createElement("div");
    title.className = "task-text";
    title.textContent = task.text;

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const catLabel = document.createElement("span");
    catLabel.className = "category-label";
    catLabel.textContent = task.category;

    const dueLabel = document.createElement("span");
    dueLabel.className = "due-label";
    if (task.due) {
      const localeDate = new Date(task.due).toLocaleDateString();
      dueLabel.textContent = `Due: ${localeDate}`;
      // overdue?
      const today = new Date();
      const dueDate = new Date(task.due);
      if (dueDate.setHours(0,0,0,0) < today.setHours(0,0,0,0)) {
        li.classList.add("overdue");
      }
    }

    meta.appendChild(catLabel);
    if (task.due) meta.appendChild(dueLabel);

    content.appendChild(title);
    content.appendChild(meta);

    left.appendChild(checkbox);
    left.appendChild(content);

    // actions
    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "action-btn edit";
    editBtn.textContent = "Edit";

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "action-btn delete";
    deleteBtn.textContent = "Delete";

    const handle = document.createElement("span");
    handle.className = "handle";
    handle.textContent = "⋮⋮";

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    actions.appendChild(handle);

    li.appendChild(left);
    li.appendChild(actions);

    // append
    taskList.appendChild(li);

    // wire events
    // checkbox toggle
    checkbox.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleComplete(task.id, checkbox, title, li);
    });

    // click title to toggle complete (excluding buttons)
    title.addEventListener("click", () => {
      toggleComplete(task.id, checkbox, title, li);
    });

    // delete
    deleteBtn.addEventListener("click", () => {
      deleteTask(task.id);
      li.remove();
    });

    // edit
    editBtn.addEventListener("click", () => {
      openEditDialog(task);
    });

    // drag events
    li.addEventListener("dragstart", (e) => {
      draggedId = task.id;
      li.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
    });
    li.addEventListener("dragend", () => {
      draggedId = null;
      li.classList.remove("dragging");
      reorderTasksFromDOM();
    });
    li.addEventListener("dragover", (e) => {
      e.preventDefault();
      const dragging = document.querySelector(".dragging");
      if (!dragging || dragging === li) return;
      const rect = li.getBoundingClientRect();
      const offset = e.clientY - rect.top;
      const after = offset > rect.height / 2;
      if (after) li.parentNode.insertBefore(dragging, li.nextSibling);
      else li.parentNode.insertBefore(dragging, li);
    });

    // reflect UI for completed
    if (task.completed) {
      title.style.textDecoration = "line-through";
      title.style.color = "#6b7280";
    }
  }

  // --- Toggle complete
  function toggleComplete(id, checkboxEl, titleEl, li){
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    checkboxEl.classList.toggle("checked", task.completed);
    checkboxEl.innerHTML = task.completed ? "✓" : "";
    titleEl.style.textDecoration = task.completed ? "line-through" : "none";
    titleEl.style.color = task.completed ? "#6b7280" : "#111827";
    saveTasks();
    renderTasks(); // to respect current filters
  }

  // --- Delete
  function deleteTask(id){
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
  }

  // --- Edit dialog (simple prompt)
  function openEditDialog(task){
    const newText = prompt("Edit task text:", task.text);
    if (newText === null) return; // cancelled
    const newDate = prompt("Enter new due date (YYYY-MM-DD) or leave blank:", task.due || "");
    const newCategory = prompt("Category:", task.category || "");
    // apply changes
    task.text = newText.trim() || task.text;
    task.due = newDate && newDate.trim() !== "" ? newDate : null;
    if (newCategory && !categories.includes(newCategory)) {
      categories.push(newCategory);
      saveCategories();
    }
    task.category = newCategory || task.category;
    saveTasks();
    renderCategoryOptions();
    renderFilterOptions();
    renderTasks();
  }

  // --- Reorder tasks based on DOM order after drag/drop
  function reorderTasksFromDOM(){
    const ids = Array.from(taskList.querySelectorAll(".task-item")).map(li => li.dataset.id);
    if (ids.length === 0) {
      // maybe empty
      saveTasks();
      return;
    }
    const newOrder = [];
    ids.forEach(id => {
      const t = tasks.find(x => x.id === id);
      if (t) newOrder.push(t);
    });
    // include any tasks not currently visible (shouldn't happen) + preserve
    const remaining = tasks.filter(t => !newOrder.includes(t));
    tasks = [...newOrder, ...remaining];
    saveTasks();
    renderTasks();
  }

  // --- Edit helpers
  function updateTaskText(id, text){
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    t.text = text;
    saveTasks();
  }

  // --- Save & load helper wrappers already defined (saveTasks, loadTasks)

  // --- Helper: open edit with nicer UI (optional)
  function openQuickEdit(task, li){
    // Not used; we use prompt for simplicity
  }

  // --- Re-render from scratch helpers
  function clearAndRenderAll(){
    // used sometimes
    taskList.innerHTML = "";
    tasks.forEach(appendTaskToDOM);
  }

  // when user reorders or edits, ensure correct render
  function appendAllTasks() {
    taskList.innerHTML = "";
    tasks.forEach(appendTaskToDOM);
  }

  // --- Reorder on initial render
  function renderTasksInitial(){
    taskList.innerHTML = "";
    tasks.forEach(appendTaskToDOM);
  }

  // initial render
  renderTasks();

  // --- Utility for editing from DOM (not used here but kept)
  function findTaskIndex(id){ return tasks.findIndex(t => t.id === id); }

});
