/**
 * Smart To-Do App Pro - Enterprise Vanilla JS Strategy Engine
 * Built with architectural considerations for state Management & Performance.
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Application State Store ---
    let tasks = JSON.parse(localStorage.getItem('smart_todo_tasks')) || [];
    let currentFilter = 'all';
    let searchQuery = '';
    let deleteTargetId = null;

    // --- DOM Elements Cache ---
    const preloader = document.getElementById('preloader');
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    const taskForm = document.getElementById('task-form');
    const taskIdInput = document.getElementById('task-id');
    const taskTitleInput = document.getElementById('task-title');
    const taskDescInput = document.getElementById('task-desc');
    const submitBtn = document.getElementById('submit-btn');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const formTitle = document.getElementById('form-title');
    const searchBar = document.getElementById('search-bar');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const taskListContainer = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const toastContainer = document.getElementById('toast-container');
    
    // Modal Components
    const confirmModal = document.getElementById('confirm-modal');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');
    const modalConfirmBtn = document.getElementById('modal-confirm-btn');

    // Stats Selectors
    const statTotal = document.getElementById('stat-total');
    const statCompleted = document.getElementById('stat-completed');
    const statPending = document.getElementById('stat-pending');
    const statProgress = document.getElementById('stat-progress');

    // --- Core Operations & App Initializer ---
    function init() {
        // Hydrate Core System Theme Options
        initTheme();
        
        // Render Initial UI State
        renderApp();

        // Dismiss Web App Loading Screen Smoothly
        setTimeout(() => {
            preloader.classList.add('opacity-0');
            setTimeout(() => preloader.remove(), 500);
        }, 600);

        // Bind Application Event Listeners
        registerEventListeners();
    }

    // --- Theme / Dark Mode Strategy ---
    function initTheme() {
        const savedTheme = localStorage.getItem('smart_todo_theme');
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        
        if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
            document.documentElement.classList.add('dark');
            themeIcon.className = 'fa-solid fa-sun text-lg';
        } else {
            document.documentElement.classList.remove('dark');
            themeIcon.className = 'fa-solid fa-moon text-lg';
        }
    }

    function toggleTheme() {
        const isDark = document.documentElement.classList.toggle('dark');
        localStorage.setItem('smart_todo_theme', isDark ? 'dark' : 'dark' ? 'dark' : 'light');
        themeIcon.className = isDark ? 'fa-solid fa-sun text-lg' : 'fa-solid fa-moon text-lg';
        showToast('Theme setting successfully prioritized.', 'info');
    }

    // --- Global State Syncer ---
    function saveState() {
        localStorage.setItem('smart_todo_tasks', JSON.stringify(tasks));
        calculateStatistics();
    }

    // --- Core Visual Rendering & UI Generation ---
    function renderApp() {
        // Clear Active Node List Elements
        taskListContainer.innerHTML = '';

        // Filter and Search Evaluation pipelines
        const operationalTasks = tasks.filter(task => {
            const matchesFilter = 
                currentFilter === 'all' || 
                (currentFilter === 'completed' && task.completed) || 
                (currentFilter === 'pending' && !task.completed);

            const matchesSearch = 
                task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                task.description.toLowerCase().includes(searchQuery.toLowerCase());

            return matchesFilter && matchesSearch;
        });

        // Toggle Visibility for Empty Component States
        if (operationalTasks.length === 0) {
            emptyState.classList.remove('hidden');
            taskListContainer.classList.add('hidden');
        } else {
            emptyState.classList.add('hidden');
            taskListContainer.classList.remove('hidden');

            // Render Operational Dataset Array Mapping
            operationalTasks.forEach(task => {
                const taskCard = createTaskCardElement(task);
                taskListContainer.appendChild(taskCard);
            });
        }

        calculateStatistics();
    }

    function createTaskCardElement(task) {
        const div = document.createElement('div');
        div.className = `glass-card p-5 rounded-2xl border transition-all duration-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 task-card-added group hover:shadow-lg ${
            task.completed 
                ? 'border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/10' 
                : 'border-slate-200/60 dark:border-slate-800/60 hover:border-indigo-500/40'
        }`;
        div.dataset.id = task.id;

        const formattedDate = new Date(task.createdAt).toLocaleString(undefined, {
            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        div.innerHTML = `
            <div class="space-y-1.5 flex-1 pr-2">
                <div class="flex items-center gap-2 flex-wrap">
                    <h4 class="text-base font-semibold tracking-tight transition-all text-slate-900 dark:text-slate-50 ${task.completed ? 'line-through text-slate-400 dark:text-slate-500' : ''}">
                        ${escapeHTML(task.title)}
                    </h4>
                    <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        task.completed 
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400' 
                            : 'bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400'
                    }">
                        ${task.completed ? 'Completed' : 'Pending'}
                    </span>
                </div>
                ${task.description ? `<p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-light leading-relaxed max-w-xl ${task.completed ? 'line-through opacity-60' : ''}">${escapeHTML(task.description)}</p>` : ''}
                <div class="flex items-center space-x-1.5 text-[11px] text-slate-400 font-medium pt-1">
                    <i class="fa-regular fa-calendar-plus"></i>
                    <span>Created ${formattedDate}</span>
                </div>
            </div>
            
            <div class="flex items-center gap-2 w-full md:w-auto justify-end border-t border-slate-100 dark:border-slate-800/50 pt-3 md:pt-0 md:border-t-0">
                <button onclick="window.SmartTodo.toggleComplete('${task.id}')" class="p-2 rounded-xl text-xs font-medium cursor-pointer transition-all active:scale-90 ${
                    task.completed 
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20' 
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
                }" title="${task.completed ? 'Undo Task Execution' : 'Complete Task Target'}">
                    <i class="fa-solid ${task.completed ? 'fa-rotate-left' : 'fa-check'} text-sm"></i>
                </button>
                
                <button onclick="window.SmartTodo.initiateEdit('${task.id}')" class="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 transition-all active:scale-90 cursor-pointer ${task.completed ? 'opacity-40 pointer-events-none' : ''}" title="Edit Core Metrics">
                    <i class="fa-solid fa-pen-to-square text-sm"></i>
                </button>
                
                <button onclick="window.SmartTodo.triggerDeleteModal('${task.id}')" class="p-2 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-all active:scale-90 cursor-pointer" title="Purge System Entry">
                    <i class="fa-solid fa-trash-can text-sm"></i>
                </button>
            </div>
        `;
        return div;
    }

    // --- Live Statistics Computation ---
    function calculateStatistics() {
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const pending = total - completed;
        const ratio = total === 0 ? 0 : Math.round((completed / total) * 100);

        // Animated Value Injection Strategy
        animateCounter(statTotal, total);
        animateCounter(statCompleted, completed);
        animateCounter(statPending, pending);
        
        statProgress.innerText = `${ratio}%`;
    }

    function animateCounter(element, targetValue) {
        const startValue = parseInt(element.innerText) || 0;
        if (startValue === targetValue) return;
        
        let current = startValue;
        const duration = 400; // milliseconds
        const steps = 15;
        const stepTime = duration / steps;
        const increment = (targetValue - startValue) / steps;
        let currentStep = 0;

        const timer = setInterval(() => {
            currentStep++;
            current += increment;
            element.innerText = Math.round(current);
            
            if (currentStep >= steps) {
                clearInterval(timer);
                element.innerText = targetValue;
            }
        }, stepTime);
    }

    // --- Action Handler Implementations ---
    function handleFormSubmit(e) {
        e.preventDefault();
        const title = taskTitleInput.value.trim();
        const description = taskDescInput.value.trim();
        const existingId = taskIdInput.value;

        if (!title) {
            showToast('Task title metric required.', 'warning');
            return;
        }

        if (existingId) {
            // Task Modification Engine Pipeline
            tasks = tasks.map(task => {
                if (task.id === existingId) {
                    return { ...task, title, description };
                }
                return task;
            });
            showToast('Task schema successfully revised.', 'success');
            resetFormState();
        } else {
            // New Structural Task Creation Pipeline
            const newTask = {
                id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36),
                title,
                description,
                completed: false,
                createdAt: new Date().toISOString()
            };
            tasks.unshift(newTask);
            showToast('New target successfully registered.', 'success');
            taskForm.reset();
        }

        saveState();
        renderApp();
    }

    function toggleComplete(id) {
        tasks = tasks.map(task => {
            if (task.id === id) {
                const nextState = !task.completed;
                showToast(nextState ? 'Task completed!' : 'Task returned to processing queue.', nextState ? 'success' : 'info');
                return { ...task, completed: nextState };
            }
            return task;
        });
        saveState();
        renderApp();
    }

    function initiateEdit(id) {
        const targetTask = tasks.find(t => t.id === id);
        if (!targetTask || targetTask.completed) return;

        // Map configuration settings to UI Workspace Inputs
        taskIdInput.value = targetTask.id;
        taskTitleInput.value = targetTask.title;
        taskDescInput.value = targetTask.description;

        // Transform form view to edit configuration mode
        formTitle.innerHTML = `<i class="fa-solid fa-pen-to-square text-indigo-500"></i> Modify Task Context`;
        submitBtn.innerHTML = `<i class="fa-solid fa-square-check"></i> Apply Operational Edits`;
        cancelEditBtn.classList.remove('hidden');
        
        taskTitleInput.focus();
        window.scrollTo({ top: taskForm.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' });
    }

    function resetFormState() {
        taskForm.reset();
        taskIdInput.value = '';
        formTitle.innerHTML = `<i class="fa-solid fa-plus-circle text-indigo-500"></i> Create New Task`;
        submitBtn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Save Task`;
        cancelEditBtn.classList.add('hidden');
    }

    function triggerDeleteModal(id) {
        deleteTargetId = id;
        confirmModal.classList.remove('hidden');
        // Double-frame delay ensuring smooth CSS transition rendering
        requestAnimationFrame(() => {
            confirmModal.classList.remove('opacity-0');
            confirmModal.querySelector('div').classList.remove('scale-95');
        });
    }

    function dismissDeleteModal() {
        confirmModal.classList.add('opacity-0');
        confirmModal.querySelector('div').classList.add('scale-95');
        setTimeout(() => {
            confirmModal.classList.add('hidden');
            deleteTargetId = null;
        }, 300);
    }

    function executeConfirmedDeletion() {
        if (!deleteTargetId) return;
        
        const targetElement = document.querySelector(`[data-id="${deleteTargetId}"]`);
        if (targetElement) {
            targetElement.classList.add('task-card-removed');
            // Execute state splice operations following CSS completion transitions
            setTimeout(() => {
                tasks = tasks.filter(t => t.id !== deleteTargetId);
                saveState();
                renderApp();
                showToast('Operational data structure purged successfully.', 'danger');
                dismissDeleteModal();
            }, 300);
        } else {
            tasks = tasks.filter(t => t.id !== deleteTargetId);
            saveState();
            renderApp();
            dismissDeleteModal();
        }
    }

    // --- Dynamic Notification System ---
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `p-4 rounded-xl shadow-xl flex items-center space-x-3 text-xs font-medium bg-white dark:bg-slate-900 border transition-all duration-300 translate-y-2 opacity-0 pointer-events-auto max-w-xs min-w-[240px]`;
        
        let iconHtml = '';
        if (type === 'success') {
            toast.classList.add('border-emerald-500/30', 'text-emerald-600', 'dark:text-emerald-400');
            iconHtml = '<i class="fa-solid fa-circle-check text-base"></i>';
        } else if (type === 'danger') {
            toast.classList.add('border-red-500/30', 'text-red-600', 'dark:text-red-400');
            iconHtml = '<i class="fa-solid fa-circle-exclamation text-base"></i>';
        } else if (type === 'warning') {
            toast.classList.add('border-amber-500/30', 'text-amber-600', 'dark:text-amber-400');
            iconHtml = '<i class="fa-solid fa-triangle-exclamation text-base"></i>';
        } else {
            toast.classList.add('border-indigo-500/30', 'text-indigo-600', 'dark:text-indigo-400');
            iconHtml = '<i class="fa-solid fa-circle-info text-base"></i>';
        }

        toast.innerHTML = `${iconHtml} <span class="text-slate-700 dark:text-slate-300 flex-1">${message}</span>`;
        toastContainer.appendChild(toast);

        // Animate Entry
        requestAnimationFrame(() => {
            toast.classList.remove('translate-y-2', 'opacity-0');
        });

        // Auto Destroy Lifecycle
        setTimeout(() => {
            toast.classList.add('opacity-0', 'scale-95');
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    // --- Security Helper Operations ---
    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }

    // --- Global Event Registry Management ---
    function registerEventListeners() {
        themeToggle.addEventListener('click', toggleTheme);
        taskForm.addEventListener('submit', handleFormSubmit);
        cancelEditBtn.addEventListener('click', resetFormState);
        
        // Live Real-Time Search Typing Optimization pipeline
        searchBar.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            renderApp();
        });

        // Segmented Dynamic Filter Controls mapping
        filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                filterButtons.forEach(b => b.classList.remove('active-filter'));
                filterButtons.forEach(b => {
                    if(!b.classList.contains('active-filter')) {
                        b.classList.add('text-slate-500', 'dark:text-slate-400');
                    }
                });
                
                e.target.classList.add('active-filter');
                e.target.classList.remove('text-slate-500', 'dark:text-slate-400');
                
                currentFilter = e.target.dataset.filter;
                renderApp();
            });
        });

        // Accessible Action Confirm Modal Handling bindings
        modalCancelBtn.addEventListener('click', dismissDeleteModal);
        modalConfirmBtn.addEventListener('click', executeConfirmedDeletion);
        confirmModal.addEventListener('click', (e) => {
            if (e.target === confirmModal) dismissDeleteModal();
        });
    }

    // Expose scope endpoints explicitly to HTML Click macros
    window.SmartTodo = {
        toggleComplete,
        initiateEdit,
        triggerDeleteModal
    };

    // Execute Application Lifecycle Core Runtime Initialization
    init();
});