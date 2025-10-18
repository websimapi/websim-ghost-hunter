import nipplejs from 'nipplejs';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const dotsCountEl = document.getElementById('dots-count');
const timeCountEl = document.getElementById('time-count');
const gameOverEl = document.getElementById('game-over');
const resultTextEl = document.getElementById('result-text');
const resultMessageEl = document.getElementById('result-message');
const restartBtn = document.getElementById('restart-btn');
const instructionsEl = document.getElementById('instructions');
const controlTextEl = document.getElementById('control-text');

// Game constants
const CELL_SIZE = 30;
const MAZE_WIDTH = 19;
const MAZE_HEIGHT = 21;

canvas.width = MAZE_WIDTH * CELL_SIZE;
canvas.height = MAZE_HEIGHT * CELL_SIZE;

// Maze layout (1 = wall, 0 = path)
const maze = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,0,1],
    [1,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,1,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,1,1],
    [1,1,1,1,0,1,0,0,0,0,0,0,0,1,0,1,1,1,1],
    [1,1,1,1,0,1,0,1,1,0,1,1,0,1,0,1,1,1,1],
    [0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0],
    [1,1,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,1,1],
    [1,1,1,1,0,1,0,0,0,0,0,0,0,1,0,1,1,1,1],
    [1,1,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
    [1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,1],
    [1,1,0,1,0,1,0,1,1,1,1,1,0,1,0,1,0,1,1],
    [1,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,0,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

// Game state
let ghost = { x: 9, y: 9, direction: { x: 0, y: 0 } };
let pacman = { x: 9, y: 15, direction: { x: 1, y: 0 } };
let dots = [];
let gameRunning = false;
let startTime = 0;

// Input handling
const keys = {};
let joystickDirection = { x: 0, y: 0 };
let isMobile = 'ontouchstart' in window;

// Initialize dots
function initDots() {
    dots = [];
    for (let y = 0; y < MAZE_HEIGHT; y++) {
        for (let x = 0; x < MAZE_WIDTH; x++) {
            if (maze[y][x] === 0 && !(x === ghost.x && y === ghost.y) && !(x === pacman.x && y === pacman.y)) {
                dots.push({ x, y });
            }
        }
    }
}

// Check if position is valid
function isValidMove(x, y) {
    if (x < 0 || x >= MAZE_WIDTH || y < 0 || y >= MAZE_HEIGHT) return false;
    return maze[y][x] === 0;
}

// Update ghost position
function updateGhost(deltaTime) {
    const speed = 5; // cells per second
    const moveInterval = 1000 / speed;
    
    if (!ghost.lastMove) ghost.lastMove = 0;
    ghost.lastMove += deltaTime;
    
    if (ghost.lastMove >= moveInterval) {
        ghost.lastMove = 0;
        
        let dx = 0, dy = 0;
        
        if (isMobile) {
            if (Math.abs(joystickDirection.x) > Math.abs(joystickDirection.y)) {
                dx = joystickDirection.x > 0 ? 1 : joystickDirection.x < 0 ? -1 : 0;
            } else {
                dy = joystickDirection.y > 0 ? 1 : joystickDirection.y < 0 ? -1 : 0;
            }
        } else {
            if (keys['w'] || keys['ArrowUp']) dy = -1;
            if (keys['s'] || keys['ArrowDown']) dy = 1;
            if (keys['a'] || keys['ArrowLeft']) dx = -1;
            if (keys['d'] || keys['ArrowRight']) dx = 1;
        }
        
        const newX = ghost.x + dx;
        const newY = ghost.y + dy;
        
        if (isValidMove(newX, newY)) {
            ghost.x = newX;
            ghost.y = newY;
        }
    }
}

// Simple Pacman AI
function updatePacman(deltaTime) {
    const speed = 3;
    const moveInterval = 1000 / speed;
    
    if (!pacman.lastMove) pacman.lastMove = 0;
    pacman.lastMove += deltaTime;
    
    if (pacman.lastMove >= moveInterval) {
        pacman.lastMove = 0;
        
        // Get all valid directions
        const directions = [
            { x: 1, y: 0 },
            { x: -1, y: 0 },
            { x: 0, y: 1 },
            { x: 0, y: -1 }
        ];
        
        const validMoves = directions
            .map(dir => ({
                dir,
                x: pacman.x + dir.x,
                y: pacman.y + dir.y
            }))
            .filter(move => isValidMove(move.x, move.y));
        
        if (validMoves.length === 0) return;
        
        // Calculate distance from ghost for each move
        const movesWithScores = validMoves.map(move => {
            const distToGhost = Math.abs(move.x - ghost.x) + Math.abs(move.y - ghost.y);
            const hasDot = dots.some(dot => dot.x === move.x && dot.y === move.y);
            
            // Score: prioritize distance from ghost, bonus for dots
            const score = distToGhost * 10 + (hasDot ? 5 : 0);
            
            return { ...move, score };
        });
        
        // Sort by score (higher is better) and pick best move
        movesWithScores.sort((a, b) => b.score - a.score);
        
        // Add some randomness - 80% pick best, 20% pick second best
        const chosenMove = Math.random() < 0.8 && movesWithScores.length > 0
            ? movesWithScores[0]
            : movesWithScores[Math.min(1, movesWithScores.length - 1)];
        
        pacman.direction = chosenMove.dir;
        pacman.x = chosenMove.x;
        pacman.y = chosenMove.y;
        
        // Collect dots
        dots = dots.filter(dot => !(dot.x === pacman.x && dot.y === pacman.y));
    }
}

// Check collisions
function checkCollisions() {
    // Ghost catches Pacman
    if (ghost.x === pacman.x && ghost.y === pacman.y) {
        endGame(true);
    }
    
    // Pacman collects all dots
    if (dots.length === 0) {
        endGame(false);
    }
}

// Render game
function render() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw maze
    ctx.fillStyle = '#1a5fb4';
    for (let y = 0; y < MAZE_HEIGHT; y++) {
        for (let x = 0; x < MAZE_WIDTH; x++) {
            if (maze[y][x] === 1) {
                ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
            }
        }
    }
    
    // Draw dots
    ctx.fillStyle = '#fff';
    dots.forEach(dot => {
        ctx.beginPath();
        ctx.arc(
            dot.x * CELL_SIZE + CELL_SIZE / 2,
            dot.y * CELL_SIZE + CELL_SIZE / 2,
            3,
            0,
            Math.PI * 2
        );
        ctx.fill();
    });
    
    // Draw Pacman
    ctx.fillStyle = '#ffd700';
    const pacX = pacman.x * CELL_SIZE + CELL_SIZE / 2;
    const pacY = pacman.y * CELL_SIZE + CELL_SIZE / 2;
    const radius = CELL_SIZE / 2.5;
    
    ctx.beginPath();
    ctx.arc(pacX, pacY, radius, 0.2 * Math.PI, 1.8 * Math.PI);
    ctx.lineTo(pacX, pacY);
    ctx.fill();
    
    // Draw ghost (player)
    ctx.fillStyle = '#fff';
    const ghostX = ghost.x * CELL_SIZE + CELL_SIZE / 2;
    const ghostY = ghost.y * CELL_SIZE + CELL_SIZE / 2;
    
    // Ghost body
    ctx.beginPath();
    ctx.arc(ghostX, ghostY - 3, radius - 2, Math.PI, 0, true);
    ctx.lineTo(ghostX + radius - 2, ghostY + radius);
    ctx.lineTo(ghostX, ghostY + radius - 5);
    ctx.lineTo(ghostX - radius + 2, ghostY + radius);
    ctx.closePath();
    ctx.fill();
    
    // Ghost eyes
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(ghostX - 5, ghostY - 3, 3, 0, Math.PI * 2);
    ctx.arc(ghostX + 5, ghostY - 3, 3, 0, Math.PI * 2);
    ctx.fill();
}

// Game loop
let lastTime = 0;
function gameLoop(currentTime) {
    if (!gameRunning) return;
    
    const deltaTime = currentTime - lastTime;
    lastTime = currentTime;
    
    updateGhost(deltaTime);
    updatePacman(deltaTime);
    checkCollisions();
    render();
    
    // Update HUD
    dotsCountEl.textContent = dots.length;
    timeCountEl.textContent = Math.floor((currentTime - startTime) / 1000);
    
    requestAnimationFrame(gameLoop);
}

// End game
function endGame(ghostWon) {
    gameRunning = false;
    gameOverEl.classList.remove('hidden');
    
    if (ghostWon) {
        resultTextEl.textContent = '👻 You Win!';
        resultMessageEl.textContent = 'You caught Pacman!';
    } else {
        resultTextEl.textContent = '😔 Game Over';
        resultMessageEl.textContent = 'Pacman ate all the dots!';
    }
}

// Start game
function startGame() {
    ghost = { x: 9, y: 9, direction: { x: 0, y: 0 }, lastMove: 0 };
    pacman = { x: 9, y: 15, direction: { x: 1, y: 0 }, lastMove: 0 };
    initDots();
    gameRunning = true;
    startTime = performance.now();
    lastTime = startTime;
    gameOverEl.classList.add('hidden');
    requestAnimationFrame(gameLoop);
}

// Input setup
window.addEventListener('keydown', e => {
    keys[e.key] = true;
});

window.addEventListener('keyup', e => {
    keys[e.key] = false;
});

// Joystick setup for mobile
if (isMobile) {
    const joystickZone = document.getElementById('joystick-zone');
    const manager = nipplejs.create({
        zone: joystickZone,
        mode: 'static',
        position: { left: '50%', top: '50%' },
        color: '#fff',
        size: 150
    });
    
    manager.on('move', (evt, data) => {
        const angle = data.angle.radian;
        const force = Math.min(data.force, 2) / 2;
        joystickDirection.x = Math.cos(angle) * force;
        joystickDirection.y = -Math.sin(angle) * force;
    });
    
    manager.on('end', () => {
        joystickDirection.x = 0;
        joystickDirection.y = 0;
    });
    
    controlTextEl.textContent = 'Use joystick to move';
} else {
    document.getElementById('joystick-zone').style.display = 'none';
    controlTextEl.textContent = 'Use WASD or Arrow Keys to move';
}

instructionsEl.classList.remove('hidden');

// Restart button
restartBtn.addEventListener('click', startGame);

// Start the game
startGame();