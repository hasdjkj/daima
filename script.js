const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const messageEl = document.getElementById("message");
const difficultyEl = document.getElementById("difficulty");
const playerNameEl = document.getElementById("playerName");
const rankListEl = document.getElementById("rankList");
const dirBtns = document.querySelectorAll(".dir");

const CELL = 21;
const COUNT = canvas.width / CELL;

const SPEED_MAP = {
  easy: 155,
  normal: 120,
  hard: 90
};

const BEST_KEY = "snake_pro_best";
const RANK_KEY = "snake_pro_rank";
const NAME_KEY = "snake_pro_name";

let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = { x: 10, y: 10 };
let timer = null;
let isRunning = false;
let isPaused = false;
let score = 0;
let speed = SPEED_MAP.normal;
let bestScore = Number(localStorage.getItem(BEST_KEY)) || 0;

bestScoreEl.textContent = bestScore;
playerNameEl.value = localStorage.getItem(NAME_KEY) || "";

function beep(type = "eat") {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const audio = new Ctx();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "sine";

  if (type === "eat") osc.frequency.value = 560;
  if (type === "hit") osc.frequency.value = 180;
  if (type === "start") osc.frequency.value = 420;

  gain.gain.value = 0.08;
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.08);
}

function getPlayerName() {
  const name = (playerNameEl.value || "玩家").trim().slice(0, 12);
  localStorage.setItem(NAME_KEY, name);
  return name || "玩家";
}

function loadRanking() {
  try {
    const data = JSON.parse(localStorage.getItem(RANK_KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch (_e) {
    return [];
  }
}

function saveRanking(ranking) {
  localStorage.setItem(RANK_KEY, JSON.stringify(ranking));
}

function renderRanking() {
  const ranking = loadRanking();
  rankListEl.innerHTML = "";
  if (!ranking.length) {
    const li = document.createElement("li");
    li.textContent = "暂无记录";
    rankListEl.appendChild(li);
    return;
  }

  ranking.slice(0, 5).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = `${item.name} - ${item.score}分 (${item.level})`;
    rankListEl.appendChild(li);
  });
}

function addRanking(scoreValue) {
  const ranking = loadRanking();
  const levelText = difficultyEl.options[difficultyEl.selectedIndex].text;
  ranking.push({
    name: getPlayerName(),
    score: scoreValue,
    level: levelText,
    time: Date.now()
  });
  ranking.sort((a, b) => b.score - a.score || a.time - b.time);
  saveRanking(ranking.slice(0, 5));
  renderRanking();
}

function setMessage(text, color = "#fda4af") {
  messageEl.textContent = text;
  messageEl.style.color = color;
}

function initGame() {
  snake = [
    { x: 6, y: 10 },
    { x: 5, y: 10 },
    { x: 4, y: 10 }
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  scoreEl.textContent = score;
  speed = SPEED_MAP[difficultyEl.value] || SPEED_MAP.normal;
  spawnFood();
  draw();
}

function startGame() {
  clearInterval(timer);
  initGame();
  isRunning = true;
  isPaused = false;
  pauseBtn.disabled = false;
  pauseBtn.textContent = "暂停";
  setMessage("加油！", "#93c5fd");
  beep("start");
  timer = setInterval(loop, speed);
}

function togglePause() {
  if (!isRunning) return;
  isPaused = !isPaused;
  if (isPaused) {
    clearInterval(timer);
    pauseBtn.textContent = "继续";
    setMessage("暂停中", "#fbbf24");
  } else {
    pauseBtn.textContent = "暂停";
    setMessage("继续冲分！", "#93c5fd");
    timer = setInterval(loop, speed);
  }
}

function gameOver() {
  clearInterval(timer);
  isRunning = false;
  isPaused = false;
  pauseBtn.disabled = true;
  pauseBtn.textContent = "暂停";
  beep("hit");
  setMessage(`游戏结束，得分 ${score}。点击开始再来！`, "#fca5a5");
  addRanking(score);
}

function spawnFood() {
  let ok = false;
  while (!ok) {
    food = {
      x: Math.floor(Math.random() * COUNT),
      y: Math.floor(Math.random() * COUNT)
    };
    ok = !snake.some((s) => s.x === food.x && s.y === food.y);
  }
}

function hitSelf(head) {
  return snake.some((s) => s.x === head.x && s.y === head.y);
}

function loop() {
  direction = { ...nextDirection };
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  if (head.x < 0 || head.x >= COUNT || head.y < 0 || head.y >= COUNT) {
    gameOver();
    return;
  }
  if (hitSelf(head)) {
    gameOver();
    return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += 10;
    scoreEl.textContent = score;
    beep("eat");
    if (score > bestScore) {
      bestScore = score;
      bestScoreEl.textContent = bestScore;
      localStorage.setItem(BEST_KEY, String(bestScore));
    }
    if (speed > 60) {
      speed -= 1.5;
      clearInterval(timer);
      timer = setInterval(loop, speed);
    }
    spawnFood();
  } else {
    snake.pop();
  }

  draw();
}

function drawGrid() {
  ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
  for (let i = 0; i <= COUNT; i++) {
    const pos = i * CELL;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos);
    ctx.stroke();
  }
}

function drawSnake() {
  snake.forEach((seg, idx) => {
    ctx.fillStyle = idx === 0 ? "#22c55e" : "#4ade80";
    ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
  });
}

function drawFood() {
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL / 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  drawSnake();
  drawFood();
}

function setDirection(dir) {
  if (!isRunning || isPaused) return;
  const oppositeX = direction.x + dir.x === 0;
  const oppositeY = direction.y + dir.y === 0;
  if (oppositeX && oppositeY) return;
  nextDirection = dir;
}

function keyHandler(e) {
  const key = e.key.toLowerCase();
  const validKeys = ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"];
  if (validKeys.includes(key)) e.preventDefault();

  if (key === "arrowup" || key === "w") setDirection({ x: 0, y: -1 });
  if (key === "arrowdown" || key === "s") setDirection({ x: 0, y: 1 });
  if (key === "arrowleft" || key === "a") setDirection({ x: -1, y: 0 });
  if (key === "arrowright" || key === "d") setDirection({ x: 1, y: 0 });
}

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", togglePause);
document.addEventListener("keydown", keyHandler);

dirBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const dir = btn.dataset.dir;
    if (dir === "up") setDirection({ x: 0, y: -1 });
    if (dir === "down") setDirection({ x: 0, y: 1 });
    if (dir === "left") setDirection({ x: -1, y: 0 });
    if (dir === "right") setDirection({ x: 1, y: 0 });
  });
});

renderRanking();
initGame();
