const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const speedEl = document.getElementById("speed");
const overlayEl = document.getElementById("overlay");
const messageEl = document.getElementById("message");
const startButton = document.getElementById("startButton");
const pauseButton = document.getElementById("pauseButton");
const restartButton = document.getElementById("restartButton");

const cells = 20;
const cellSize = canvas.width / cells;
const storageKey = "snake-best-score";
const startSnake = [
  { x: 9, y: 10 },
  { x: 8, y: 10 },
  { x: 7, y: 10 },
];

let snake;
let food;
let direction;
let nextDirection;
let score;
let bestScore;
let speedLevel;
let tickMs;
let timerId;
let running;
let paused;
let gameOver;

function resetState() {
  snake = startSnake.map((segment) => ({ ...segment }));
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  speedLevel = 1;
  tickMs = 150;
  running = false;
  paused = false;
  gameOver = false;
  food = createFood();
  updateHud();
  draw();
}

function updateHud() {
  scoreEl.textContent = String(score);
  bestScoreEl.textContent = String(bestScore);
  speedEl.textContent = String(speedLevel);
  pauseButton.textContent = paused ? "繼續" : "暫停";
}

function createFood() {
  let nextFood;

  do {
    nextFood = {
      x: Math.floor(Math.random() * cells),
      y: Math.floor(Math.random() * cells),
    };
  } while (snake.some((segment) => segment.x === nextFood.x && segment.y === nextFood.y));

  return nextFood;
}

function draw() {
  ctx.fillStyle = "#0c1119";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  drawFood();
  drawSnake();
}

function drawGrid() {
  ctx.strokeStyle = "rgba(255, 255, 255, 0.045)";
  ctx.lineWidth = 1;

  for (let index = 1; index < cells; index += 1) {
    const position = index * cellSize;
    ctx.beginPath();
    ctx.moveTo(position, 0);
    ctx.lineTo(position, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, position);
    ctx.lineTo(canvas.width, position);
    ctx.stroke();
  }
}

function drawFood() {
  const inset = cellSize * 0.18;
  ctx.fillStyle = "#f4c95d";
  ctx.beginPath();
  ctx.roundRect(
    food.x * cellSize + inset,
    food.y * cellSize + inset,
    cellSize - inset * 2,
    cellSize - inset * 2,
    8
  );
  ctx.fill();
}

function drawSnake() {
  snake.forEach((segment, index) => {
    const inset = index === 0 ? cellSize * 0.08 : cellSize * 0.13;
    ctx.fillStyle = index === 0 ? "#55d782" : "#33b766";
    ctx.beginPath();
    ctx.roundRect(
      segment.x * cellSize + inset,
      segment.y * cellSize + inset,
      cellSize - inset * 2,
      cellSize - inset * 2,
      7
    );
    ctx.fill();
  });
}

function startGame() {
  if (gameOver) {
    resetState();
  }

  overlayEl.classList.add("hidden");
  running = true;
  paused = false;
  updateHud();
  scheduleTick();
}

function scheduleTick() {
  window.clearTimeout(timerId);

  if (running && !paused) {
    timerId = window.setTimeout(tick, tickMs);
  }
}

function tick() {
  direction = nextDirection;

  const head = snake[0];
  const nextHead = {
    x: head.x + direction.x,
    y: head.y + direction.y,
  };

  if (hitWall(nextHead) || hitSnake(nextHead)) {
    endGame();
    return;
  }

  snake.unshift(nextHead);

  if (nextHead.x === food.x && nextHead.y === food.y) {
    score += 10;
    speedLevel = 1 + Math.floor(score / 50);
    tickMs = Math.max(70, 150 - (speedLevel - 1) * 10);
    food = createFood();
  } else {
    snake.pop();
  }

  updateHud();
  draw();
  scheduleTick();
}

function hitWall(position) {
  return position.x < 0 || position.x >= cells || position.y < 0 || position.y >= cells;
}

function hitSnake(position) {
  return snake.some((segment) => segment.x === position.x && segment.y === position.y);
}

function endGame() {
  running = false;
  gameOver = true;
  window.clearTimeout(timerId);

  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(storageKey, String(bestScore));
  }

  updateHud();
  messageEl.textContent = `遊戲結束，這局得到 ${score} 分`;
  startButton.textContent = "再玩一次";
  overlayEl.classList.remove("hidden");
}

function setDirection(name) {
  const directions = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };
  const selected = directions[name];

  if (!selected) {
    return;
  }

  const reversing = selected.x + direction.x === 0 && selected.y + direction.y === 0;

  if (!reversing) {
    nextDirection = selected;
  }

  if (!running) {
    startGame();
  }
}

function togglePause() {
  if (!running || gameOver) {
    return;
  }

  paused = !paused;
  updateHud();

  if (paused) {
    window.clearTimeout(timerId);
    messageEl.textContent = "已暫停";
    startButton.textContent = "繼續";
    overlayEl.classList.remove("hidden");
    return;
  }

  overlayEl.classList.add("hidden");
  scheduleTick();
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", () => {
  window.clearTimeout(timerId);
  resetState();
  messageEl.textContent = "按開始或方向鍵開始遊戲";
  startButton.textContent = "開始遊戲";
  overlayEl.classList.remove("hidden");
});
pauseButton.addEventListener("click", togglePause);

document.querySelectorAll("[data-direction]").forEach((button) => {
  button.addEventListener("click", () => setDirection(button.dataset.direction));
});

window.addEventListener("keydown", (event) => {
  const keyMap = {
    ArrowUp: "up",
    w: "up",
    W: "up",
    ArrowDown: "down",
    s: "down",
    S: "down",
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right",
  };

  if (event.code === "Space") {
    event.preventDefault();
    togglePause();
    return;
  }

  if (keyMap[event.key]) {
    event.preventDefault();
    setDirection(keyMap[event.key]);
  }
});

bestScore = Number(localStorage.getItem(storageKey) || 0);
resetState();
