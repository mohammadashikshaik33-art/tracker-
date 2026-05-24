// ===================================
// GSAP SCROLL ANIMATION (PRESERVED)
// ===================================
gsap.registerPlugin(ScrollTrigger);

const video = document.getElementById("bg-video");
video.onloadedmetadata = function() {
    const mainTimeline = gsap.timeline({
        scrollTrigger: {
            trigger: ".scroll-container",
            start: "top top",
            end: "bottom bottom",
            scrub: 1.2, 
            markers: false
        }
    });

    mainTimeline.to(video, {
        currentTime: video.duration || 25,
        ease: "none"
    }, 0);

    const scenes = gsap.utils.toArray(".glass-card");
    scenes.forEach((card, index) => {
        if (index === 0) {
            mainTimeline.to(card, { opacity: 0, y: -50 }, 0.05);
        } else if (index === scenes.length - 1) {
            mainTimeline.from(card, { opacity: 0, y: 50 }, (index / scenes.length));
        } else {
            const startPosition = (index / scenes.length);
            mainTimeline.from(card, { opacity: 0, y: 50 }, startPosition)
                        .to(card, { opacity: 0, y: -50 }, startPosition + 0.08);
        }
    });
};

window.addEventListener("load", () => {
    ScrollTrigger.refresh();
});

// ===================================
// LOCAL STORAGE UTILITIES
// ===================================
const StorageManager = {
    get(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (e) {
            console.error('Error reading from localStorage:', e);
            return defaultValue;
        }
    },
    
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error('Error writing to localStorage:', e);
            return false;
        }
    },
    
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            console.error('Error removing from localStorage:', e);
            return false;
        }
    }
};

// ===================================
// DASHBOARD CORE - METRICS & SESSION LOGGER
// ===================================
class DashboardManager {
    constructor() {
        this.sessions = StorageManager.get('study_sessions', []);
        this.init();
    }
    
    init() {
        this.updateMetrics();
        this.setupSessionForm();
    }
    
    updateMetrics() {
        // Calculate total hours
        const totalHours = this.sessions.reduce((sum, session) => sum + parseFloat(session.duration), 0);
        document.getElementById('total-hours').textContent = totalHours.toFixed(1);
        
        // Calculate average focus rating
        const avgFocus = this.sessions.length > 0 
            ? Math.round(this.sessions.reduce((sum, s) => sum + parseInt(s.focusRating), 0) / this.sessions.length * 20)
            : 0;
        document.getElementById('focus-rating').textContent = avgFocus;
        
        // Calculate streak (simplified - days with sessions)
        const uniqueDays = new Set(this.sessions.map(s => s.date.split('T')[0]));
        document.getElementById('streak-count').textContent = uniqueDays.size;
        
        // Target remaining (example: 100 - days studied)
        const targetRemaining = Math.max(0, 100 - uniqueDays.size);
        document.getElementById('target-remaining').textContent = targetRemaining;
    }
    
    setupSessionForm() {
        const form = document.getElementById('session-form');
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const session = {
                id: Date.now(),
                date: new Date().toISOString(),
                subject: document.getElementById('session-subject').value,
                duration: parseFloat(document.getElementById('session-duration').value),
                focusRating: parseInt(document.querySelector('input[name="focus-rating"]:checked').value),
                notes: document.getElementById('session-notes').value
            };
            
            this.sessions.push(session);
            StorageManager.set('study_sessions', this.sessions);
            this.updateMetrics();
            
            // Reset form with animation
            form.reset();
            document.getElementById('focus-5').checked = true;
            
            // Visual feedback
            const btn = form.querySelector('.submit-btn');
            btn.textContent = 'Session Logged! ✓';
            setTimeout(() => {
                btn.innerHTML = '<span class="btn-text">Log Session</span><span class="btn-pulse"></span>';
            }, 2000);
        });
    }
}

// ===================================
// TODAY FOCUS ENGINE - TASK MANAGER
// ===================================
class TaskManager {
    constructor() {
        this.tasks = StorageManager.get('tasks', {
            Physics: [],
            Chemistry: [],
            Mathematics: []
        });
        this.init();
    }
    
    init() {
        this.renderTasks();
        this.setupAddTask();
    }
    
    renderTasks() {
        ['Physics', 'Chemistry', 'Mathematics'].forEach(subject => {
            const container = document.getElementById(`${subject.toLowerCase()}-tasks`);
            container.innerHTML = '';
            
            if (this.tasks[subject].length === 0) {
                container.innerHTML = '<div style="padding: 12px; color: #555; font-size: 12px; text-align: center;">No tasks yet</div>';
                return;
            }
            
            this.tasks[subject].forEach(task => {
                const taskElement = this.createTaskElement(task, subject);
                container.appendChild(taskElement);
            });
        });
    }
    
    createTaskElement(task, subject) {
        const div = document.createElement('div');
        div.className = 'task-item';
        div.innerHTML = `
            <input type="checkbox" id="task-${task.id}" ${task.completed ? 'checked' : ''}>
            <label for="task-${task.id}">${task.text}</label>
            <button class="task-delete" data-id="${task.id}" data-subject="${subject}">×</button>
        `;
        
        // Checkbox toggle
        const checkbox = div.querySelector('input[type="checkbox"]');
        checkbox.addEventListener('change', () => {
            task.completed = checkbox.checked;
            this.saveTasks();
        });
        
        // Delete button
        const deleteBtn = div.querySelector('.task-delete');
        deleteBtn.addEventListener('click', () => {
            this.deleteTask(task.id, subject);
        });
        
        return div;
    }
    
    setupAddTask() {
        const addBtn = document.getElementById('add-task-btn');
        const input = document.getElementById('new-task-input');
        const subjectSelect = document.getElementById('new-task-subject');
        
        const addTask = () => {
            const text = input.value.trim();
            const subject = subjectSelect.value;
            
            if (!text) return;
            
            const task = {
                id: Date.now(),
                text: text,
                completed: false,
                createdAt: new Date().toISOString()
            };
            
            this.tasks[subject].push(task);
            this.saveTasks();
            this.renderTasks();
            
            input.value = '';
            input.focus();
        };
        
        addBtn.addEventListener('click', addTask);
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') addTask();
        });
    }
    
    deleteTask(id, subject) {
        this.tasks[subject] = this.tasks[subject].filter(t => t.id !== id);
        this.saveTasks();
        this.renderTasks();
    }
    
    saveTasks() {
        StorageManager.set('tasks', this.tasks);
    }
}

// ===================================
// POMODORO TIMER
// ===================================
class PomodoroTimer {
    constructor() {
        this.totalSeconds = 25 * 60; // Default: 25 minutes
        this.remainingSeconds = this.totalSeconds;
        this.isRunning = false;
        this.intervalId = null;
        this.currentMode = 'focus'; // focus, break, longbreak
        
        this.init();
    }
    
    init() {
        this.updateDisplay();
        this.setupControls();
        this.setupModeButtons();
    }
    
    setupControls() {
        const startBtn = document.getElementById('timer-start');
        const pauseBtn = document.getElementById('timer-pause');
        const resetBtn = document.getElementById('timer-reset');
        
        startBtn.addEventListener('click', () => this.start());
        pauseBtn.addEventListener('click', () => this.pause());
        resetBtn.addEventListener('click', () => this.reset());
    }
    
    setupModeButtons() {
        const modeButtons = document.querySelectorAll('.mode-btn');
        modeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const minutes = parseInt(btn.getAttribute('data-minutes'));
                this.setDuration(minutes);
                
                // Update active state
                modeButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }
    
    setDuration(minutes) {
        this.pause();
        this.totalSeconds = minutes * 60;
        this.remainingSeconds = this.totalSeconds;
        this.updateDisplay();
    }
    
    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        document.getElementById('timer-start').style.display = 'none';
        document.getElementById('timer-pause').style.display = 'block';
        
        this.intervalId = setInterval(() => {
            this.remainingSeconds--;
            this.updateDisplay();
            
            if (this.remainingSeconds <= 0) {
                this.complete();
            }
        }, 1000);
    }
    
    pause() {
        this.isRunning = false;
        clearInterval(this.intervalId);
        
        document.getElementById('timer-start').style.display = 'block';
        document.getElementById('timer-pause').style.display = 'none';
    }
    
    reset() {
        this.pause();
        this.remainingSeconds = this.totalSeconds;
        this.updateDisplay();
    }
    
    complete() {
        this.pause();
        this.remainingSeconds = 0;
        this.updateDisplay();
        
        // Play sound or notification (optional)
        alert('Pomodoro session complete! Take a break.');
        this.reset();
    }
    
    updateDisplay() {
        const minutes = Math.floor(this.remainingSeconds / 60);
        const seconds = this.remainingSeconds % 60;
        const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        document.getElementById('timer-display').textContent = timeString;
        
        // Update progress circle
        const progress = (this.remainingSeconds / this.totalSeconds);
        const circumference = 2 * Math.PI * 45; // radius = 45
        const offset = circumference * (1 - progress);
        
        const circle = document.getElementById('timer-progress');
        circle.style.strokeDashoffset = offset;
    }
}

// ===================================
// STUDY TABLE PLANNER
// ===================================
class StudyTableManager {
    constructor() {
        this.schedule = StorageManager.get('study_schedule', {});
        this.init();
    }
    
    init() {
        this.loadSchedule();
        this.setupSubjectSelects();
        this.setupCompleteButtons();
    }
    
    loadSchedule() {
        document.querySelectorAll('.subject-select').forEach(select => {
            const slot = select.getAttribute('data-slot');
            if (this.schedule[slot]) {
                select.value = this.schedule[slot].subject || '';
                this.updateStatus(slot, this.schedule[slot].status || 'pending');
            }
        });
    }
    
    setupSubjectSelects() {
        document.querySelectorAll('.subject-select').forEach(select => {
            select.addEventListener('change', (e) => {
                const slot = e.target.getAttribute('data-slot');
                const subject = e.target.value;
                
                if (!this.schedule[slot]) {
                    this.schedule[slot] = {};
                }
                
                this.schedule[slot].subject = subject;
                this.schedule[slot].status = subject ? 'pending' : 'free';
                this.updateStatus(slot, this.schedule[slot].status);
                this.saveSchedule();
            });
        });
    }
    
    setupCompleteButtons() {
        document.querySelectorAll('.complete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const slot = e.target.getAttribute('data-slot');
                
                if (!this.schedule[slot] || !this.schedule[slot].subject) {
                    return;
                }
                
                const currentStatus = this.schedule[slot].status;
                const newStatus = currentStatus === 'complete' ? 'pending' : 'complete';
                
                this.schedule[slot].status = newStatus;
                this.updateStatus(slot, newStatus);
                this.saveSchedule();
            });
        });
    }
    
    updateStatus(slot, status) {
        const statusChip = document.querySelector(`.status-chip[data-slot="${slot}"]`);
        if (statusChip) {
            statusChip.className = `status-chip ${status}`;
            statusChip.textContent = status.charAt(0).toUpperCase() + status.slice(1);
        }
    }
    
    saveSchedule() {
        StorageManager.set('study_schedule', this.schedule);
    }
}

// ===================================
// HABIT TRACKING GRID
// ===================================
class HabitTracker {
    constructor() {
        this.habits = StorageManager.get('habit_grid', {});
        this.currentMode = 'study';
        this.init();
    }
    
    init() {
        this.generateGrid();
        this.setupModeToggle();
        this.loadHabits();
    }
    
    generateGrid() {
        const matrix = document.getElementById('habit-matrix');
        matrix.innerHTML = '';
        
        // Generate 4 weeks × 7 days = 28 cells
        for (let i = 0; i < 28; i++) {
            const cell = document.createElement('div');
            cell.className = 'habit-cell';
            cell.setAttribute('data-day', i);
            
            cell.addEventListener('click', () => {
                this.toggleHabit(i);
            });
            
            matrix.appendChild(cell);
        }
    }
    
    setupModeToggle() {
        const modeButtons = document.querySelectorAll('.mode-toggle');
        modeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.currentMode = btn.getAttribute('data-mode');
                
                // Update active state
                modeButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }
    
    toggleHabit(day) {
        if (!this.habits[day]) {
            this.habits[day] = {};
        }
        
        // Toggle the current mode
        const currentValue = this.habits[day][this.currentMode];
        this.habits[day][this.currentMode] = !currentValue;
        
        this.saveHabits();
        this.loadHabits();
    }
    
    loadHabits() {
        const cells = document.querySelectorAll('.habit-cell');
        cells.forEach((cell, index) => {
            const dayHabits = this.habits[index] || {};
            
            // Remove all mode classes
            cell.classList.remove('study', 'revision', 'exam');
            
            // Apply the highest priority active mode
            if (dayHabits.study) {
                cell.classList.add('study');
            } else if (dayHabits.revision) {
                cell.classList.add('revision');
            } else if (dayHabits.exam) {
                cell.classList.add('exam');
            }
        });
    }
    
    saveHabits() {
        StorageManager.set('habit_grid', this.habits);
    }
}

// ===================================
// INITIALIZE ALL COMPONENTS
// ===================================
document.addEventListener('DOMContentLoaded', () => {
    // Initialize all managers
    const dashboard = new DashboardManager();
    const taskManager = new TaskManager();
    const pomodoroTimer = new PomodoroTimer();
    const studyTable = new StudyTableManager();
    const habitTracker = new HabitTracker();
    
    console.log('JEE Tracker v2 - All systems operational');
});
