// ---------- Constants ----------
const DURATIONS = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
const RING_CIRCUMFERENCE = 2 * Math.PI * 108;
const STORAGE_KEY = "focusflow.tasks";
const STREAK_KEY = "focusflow.streak";

// ---------- State ----------
let mode = "focus";
let secondsLeft = DURATIONS[mode];
let timerId = null;
let running = false;
let activeTaskId = null;
let tasks = loadTasks();
let streak = loadStreak();

// ---------- DOM ----------
const timeDisplay = document.getElementById("timeDisplay");
const ringProgress = document.getElementById("ringProgress");
const startPauseBtn = document.getElementById("startPauseBtn");
const resetBtn = document.getElementById("resetBtn");
const modeButtons = document.querySelectorAll(".mode-btn");
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const activeTaskLabel = document.getElementById("activeTaskLabel");
const streakCount = document.getElementById("streakCount");
const streakEl = document.getElementById("streak");
const confettiCanvas = document.getElementById("confetti");
const chime = document.getElementById("chime");

ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;

// ---------- Persistence ----------
function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}
function loadStreak() {
  try {
    const data = JSON.parse(localStorage.getItem(STREAK_KEY));
    const today = new Date().toDateString();
    if (data && data.date === today) return data.count;
    return 0;
  } catch {
    return 0;
  }
}
function saveStreak() {
  localStorage.setItem(
    STREAK_KEY,
    JSON.stringify({ date: new Date().toDateString(), count: streak })
  );
}

// ---------- Timer ----------
function formatTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

function updateDisplay() {
  timeDisplay.textContent = formatTime(secondsLeft);
  const total = DURATIONS[mode];
  const fraction = secondsLeft / total;
  ringProgress.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - fraction);
  ringProgress.style.stroke = mode === "focus" ? "var(--accent)" : "var(--green)";
  document.title = running ? `${formatTime(secondsLeft)} · Focus Flow` : "Focus Flow";
}

function setMode(newMode, resetTime = true) {
  mode = newMode;
  modeButtons.forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  if (resetTime) secondsLeft = DURATIONS[mode];
  updateDisplay();
}

function tick() {
  secondsLeft--;
  if (secondsLeft < 0) {
    finishSession();
    return;
  }
  updateDisplay();
}

function startPause() {
  if (running) {
    pause();
  } else {
    start();
  }
}

function start() {
  running = true;
  startPauseBtn.textContent = "Pause";
  timerId = setInterval(tick, 1000);
}

function pause() {
  running = false;
  startPauseBtn.textContent = "Start";
  clearInterval(timerId);
}

function reset() {
  pause();
  secondsLeft = DURATIONS[mode];
  updateDisplay();
}

function finishSession() {
  pause();
  playChime();
  launchConfetti();

  if (mode === "focus") {
    streak++;
    saveStreak();
    updateStreakUI();
    if (activeTaskId) {
      const t = tasks.find((t) => t.id === activeTaskId);
      if (t) {
        t.pomos = (t.pomos || 0) + 1;
        saveTasks();
        renderTasks();
      }
    }
    const nextMode = streak % 4 === 0 ? "long" : "short";
    setMode(nextMode);
  } else {
    setMode("focus");
  }
}

function updateStreakUI() {
  streakCount.textContent = streak;
  streakEl.classList.toggle("lit", streak > 0);
}

// ---------- Sound ----------
function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const startAt = ctx.currentTime + i * 0.15;
      gain.gain.setValueAtTime(0, startAt);
      gain.gain.linearRampToValueAtTime(0.25, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.6);
      osc.start(startAt);
      osc.stop(startAt + 0.6);
    });
  } catch (e) {
    // audio not available; ignore
  }
}

// ---------- Confetti ----------
const ctx2d = confettiCanvas.getContext("2d");
let confettiPieces = [];
let confettiAnimId = null;

function resizeCanvas() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function launchConfetti() {
  const colors = ["#7c9dff", "#ff8a7c", "#6ee7b7", "#ffd27c", "#c792ff"];
  confettiPieces = Array.from({ length: 120 }, () => ({
    x: Math.random() * confettiCanvas.width,
    y: -20 - Math.random() * confettiCanvas.height * 0.3,
    r: 4 + Math.random() * 5,
    color: colors[Math.floor(Math.random() * colors.length)],
    vy: 2 + Math.random() * 3,
    vx: -1.5 + Math.random() * 3,
    rot: Math.random() * 360,
    vrot: -6 + Math.random() * 12,
  }));
  if (!confettiAnimId) animateConfetti();
}

function animateConfetti() {
  ctx2d.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  let alive = false;
  for (const p of confettiPieces) {
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vrot;
    if (p.y < confettiCanvas.height + 20) alive = true;
    ctx2d.save();
    ctx2d.translate(p.x, p.y);
    ctx2d.rotate((p.rot * Math.PI) / 180);
    ctx2d.fillStyle = p.color;
    ctx2d.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6);
    ctx2d.restore();
  }
  if (alive) {
    confettiAnimId = requestAnimationFrame(animateConfetti);
  } else {
    ctx2d.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiAnimId = null;
  }
}

// ---------- Tasks ----------
function renderTasks() {
  taskList.innerHTML = "";
  if (tasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "No tasks yet — add one above and select it to track focus time.";
    taskList.appendChild(empty);
    updateActiveTaskLabel();
    return;
  }

  for (const task of tasks) {
    const li = document.createElement("li");
    li.className = "task-item" + (task.done ? " done" : "") + (task.id === activeTaskId ? " selected" : "");
    li.dataset.id = task.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = !!task.done;
    checkbox.addEventListener("click", (e) => {
      e.stopPropagation();
      task.done = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const pomos = document.createElement("span");
    pomos.className = "task-pomos";
    pomos.textContent = task.pomos ? `🍅 ${task.pomos}` : "";

    const del = document.createElement("button");
    del.className = "task-delete";
    del.textContent = "✕";
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      tasks = tasks.filter((t) => t.id !== task.id);
      if (activeTaskId === task.id) activeTaskId = null;
      saveTasks();
      renderTasks();
    });

    li.addEventListener("click", () => {
      activeTaskId = activeTaskId === task.id ? null : task.id;
      renderTasks();
    });

    li.append(checkbox, text, pomos, del);
    taskList.appendChild(li);
  }

  updateActiveTaskLabel();
}

function updateActiveTaskLabel() {
  const t = tasks.find((t) => t.id === activeTaskId);
  activeTaskLabel.textContent = t ? `Working on: ${t.text}` : "No task selected";
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const value = taskInput.value.trim();
  if (!value) return;
  tasks.push({ id: crypto.randomUUID(), text: value, done: false, pomos: 0 });
  saveTasks();
  taskInput.value = "";
  renderTasks();
});

// ---------- Controls ----------
startPauseBtn.addEventListener("click", startPause);
resetBtn.addEventListener("click", reset);
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    pause();
    setMode(btn.dataset.mode);
  });
});

// ---------- Init ----------
setMode("focus");
updateStreakUI();
renderTasks();
