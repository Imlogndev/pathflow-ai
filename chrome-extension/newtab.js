const TIPS = [
  'Ultradian 90/20: Xếp môn khó nhất hoặc việc Deep Work vào 90 phút đầu của khung đỉnh năng lượng, sau đó nghỉ hẳn 20 phút không nhìn màn hình.',
  'Active Recall (Roediger & Karpicke): 15 phút cuối mỗi phiên học, hãy gấp tài liệu lại và tự viết ra 3 ý chính bằng lời của bạn.',
  'Spaced Repetition +24h (Cepeda et al.): Ôn nhanh thẻ Flashcard sau 1 đêm ngủ giúp nhân đôi độ bền trí nhớ dài hạn.',
  'Quy tắc 70%: Chỉ xếp lịch tối đa 70% quỹ giờ rảnh để luôn còn khoảng thở cho việc phát sinh và đi chơi không áy náy.',
];

const TASKS_KEY = 'pathflow_ext_tasks_v1';
const THEME_KEY = 'pathflow_ext_theme_v1';

// Theme init
const savedTheme = localStorage.getItem(THEME_KEY);
if (
  savedTheme === 'dark' ||
  (!savedTheme && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
) {
  document.body.classList.add('dark');
}

document.getElementById('themeToggle')?.addEventListener('click', () => {
  const isDark = document.body.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
});

// Clock & Greeting
function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const clockEl = document.getElementById('clock');
  if (clockEl) clockEl.textContent = `${hh}:${mm}`;

  const dateEl = document.getElementById('dateLabel');
  if (dateEl) {
    dateEl.textContent = now.toLocaleDateString('vi-VN', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  const h = now.getHours();
  const greetEl = document.getElementById('greeting');
  if (greetEl) {
    greetEl.textContent =
      h < 12
        ? 'Buổi sáng tỉnh táo — ưu tiên phiên Môn khó / Deep Work ngay!'
        : h < 18
        ? 'Buổi chiều ổn định — giữ nhịp đều và nhớ nghỉ ngắn giữa phiên.'
        : 'Buổi tối nhẹ nhàng — ôn Flashcard SM-2 và nghỉ ngơi đúng giờ nhé!';
  }
}
updateClock();
setInterval(updateClock, 15000);

const tipEl = document.getElementById('scienceTip');
if (tipEl) {
  const dayIdx = Math.floor(Date.now() / (24 * 60 * 60 * 1000)) % TIPS.length;
  tipEl.textContent = TIPS[dayIdx];
}

// Focus Timer + Chime (wall-clock accurate across background tabs)
let selectedMinutes = 50;
let secondsLeft = selectedMinutes * 60;
let timerEndsAt = null;
let timerInterval = null;

const timerDisplay = document.getElementById('timerDisplay');
const startPauseBtn = document.getElementById('startPauseBtn');

function renderTimer() {
  const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const s = String(secondsLeft % 60).padStart(2, '0');
  if (timerDisplay) timerDisplay.textContent = `${m}:${s}`;
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.14 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.42);
    });
    setTimeout(() => {
      try {
        ctx.close();
      } catch {
        // ignore
      }
    }, 1200);
  } catch {
    // ignore audio block
  }
}

document.querySelectorAll('.pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.pill').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    selectedMinutes = Number(btn.getAttribute('data-min')) || 50;
    clearInterval(timerInterval);
    timerInterval = null;
    timerEndsAt = null;
    secondsLeft = selectedMinutes * 60;
    if (startPauseBtn) startPauseBtn.textContent = 'Bắt đầu Focus';
    renderTimer();
  });
});

function syncTimerTick() {
  if (!timerEndsAt) return;
  secondsLeft = Math.max(0, Math.round((timerEndsAt - Date.now()) / 1000));
  renderTimer();
  if (secondsLeft <= 0) {
    clearInterval(timerInterval);
    timerInterval = null;
    timerEndsAt = null;
    if (startPauseBtn) startPauseBtn.textContent = 'Bắt đầu Focus';
    playChime();
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') syncTimerTick();
});

startPauseBtn?.addEventListener('click', () => {
  if (timerInterval) {
    syncTimerTick();
    clearInterval(timerInterval);
    timerInterval = null;
    timerEndsAt = null;
    startPauseBtn.textContent = 'Tiếp tục';
    return;
  }
  if (secondsLeft <= 0) secondsLeft = selectedMinutes * 60;
  timerEndsAt = Date.now() + secondsLeft * 1000;
  startPauseBtn.textContent = 'Tạm dừng';
  timerInterval = setInterval(syncTimerTick, 500);
});

document.getElementById('resetTimerBtn')?.addEventListener('click', () => {
  clearInterval(timerInterval);
  timerInterval = null;
  timerEndsAt = null;
  secondsLeft = selectedMinutes * 60;
  if (startPauseBtn) startPauseBtn.textContent = 'Bắt đầu Focus';
  renderTimer();
});

// Quick Today Tasks
function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(TASKS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveTasks(tasks) {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

function renderTasks() {
  const tasks = loadTasks();
  const list = document.getElementById('taskList');
  const counter = document.getElementById('taskCounter');
  if (!list) return;

  const doneCount = tasks.filter((t) => t.done).length;
  if (counter) counter.textContent = `${doneCount}/${tasks.length} xong`;

  list.innerHTML = '';
  tasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = `task-item${task.done ? ' done' : ''}`;

    const left = document.createElement('label');
    left.className = 'task-left';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = task.done;
    cb.addEventListener('change', () => {
      const updated = loadTasks().map((t) =>
        t.id === task.id ? { ...t, done: !t.done } : t
      );
      saveTasks(updated);
      renderTasks();
    });
    const span = document.createElement('span');
    span.textContent = task.title;
    left.appendChild(cb);
    left.appendChild(span);

    const del = document.createElement('button');
    del.className = 'del-btn';
    del.type = 'button';
    del.textContent = '×';
    del.setAttribute('aria-label', `Xóa công việc ${task.title}`);
    del.addEventListener('click', () => {
      saveTasks(loadTasks().filter((t) => t.id !== task.id));
      renderTasks();
    });

    li.appendChild(left);
    li.appendChild(del);
    list.appendChild(li);
  });
}

document.getElementById('taskForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('taskInput');
  if (!input || !input.value.trim()) return;
  const tasks = loadTasks();
  tasks.unshift({ id: String(Date.now()), title: input.value.trim(), done: false });
  saveTasks(tasks.slice(0, 12));
  input.value = '';
  renderTasks();
});

renderTasks();
renderTimer();
