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
    const speed = 4; // cells per second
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
    const speed = 4;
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
        
        // Calculate distance from ghost
        const distToGhost = Math.abs(pacman.x - ghost.x) + Math.abs(pacman.y - ghost.y);
        const DANGER_THRESHOLD = 5;
        
        // Use advanced AI
        const chosenMove = selectBestMove(validMoves, distToGhost < DANGER_THRESHOLD);
        
        pacman.direction = chosenMove.dir;
        pacman.x = chosenMove.x;
        pacman.y = chosenMove.y;
        
        // Collect dots
        dots = dots.filter(dot => !(dot.x === pacman.x && dot.y === pacman.y));
    }
}

// Advanced move selection using pathfinding and danger evaluation
function selectBestMove(validMoves, isInDanger) {
    const movesWithScores = validMoves.map(move => {
        const distToGhost = Math.abs(move.x - ghost.x) + Math.abs(move.y - ghost.y);
        const hasDot = dots.some(dot => dot.x === move.x && dot.y === move.y);
        
        // Check escape routes - does this move lead to a dead end?
        const escapeRoutes = countEscapeRoutes(move.x, move.y);
        
        // Find nearest dot using BFS
        const nearestDotDist = findNearestDotDistance(move.x, move.y);
        
        // Evaluate if this path leads away from ghost
        const movingAway = distToGhost > Math.abs(pacman.x - ghost.x) + Math.abs(pacman.y - ghost.y);
        
        let score = 0;
        
        if (isInDanger) {
            // Survival mode: prioritize escaping
            score += distToGhost * 100; // Maximize distance from ghost
            score += escapeRoutes * 50; // Prefer moves with more escape options
            score += movingAway ? 30 : -30; // Reward moving away from ghost
            score += hasDot ? 10 : 0; // Small bonus for dots
            
            // Penalize dead ends heavily
            if (escapeRoutes <= 1) score -= 200;
        } else {
            // Collection mode: balance dot collection and safety
            score += distToGhost * 20; // Still maintain distance
            score += hasDot ? 50 : 0; // Good bonus for dots
            score -= nearestDotDist * 10; // Prefer moves toward dots
            score += escapeRoutes * 15; // Prefer flexible positions
            
            // Avoid getting too close
            if (distToGhost < 3) score -= 100;
        }
        
        return { ...move, score, distToGhost };
    });
    
    // Sort by score and add slight randomness to avoid predictable patterns
    movesWithScores.sort((a, b) => b.score - a.score);
    
    // 90% pick best, 10% pick second best (if available and not terrible)
    if (movesWithScores.length > 1 && Math.random() < 0.1) {
        const secondBest = movesWithScores[1];
        // Only pick second best if it's not drastically worse
        if (secondBest.score > movesWithScores[0].score - 50) {
            return secondBest;
        }
    }
    
    return movesWithScores[0];
}

// Count number of escape routes from a position using BFS
function countEscapeRoutes(x, y) {
    const directions = [
        { x: 1, y: 0 },
        { x: -1, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: -1 }
    ];
    
    let routes = 0;
    for (const dir of directions) {
        const newX = x + dir.x;
        const newY = y + dir.y;
        if (isValidMove(newX, newY)) {
            routes++;
        }
    }
    
    return routes;
}

// Find distance to nearest dot using BFS
function findNearestDotDistance(startX, startY) {
    if (dots.length === 0) return 999;
    
    const queue = [{ x: startX, y: startY, dist: 0 }];
    const visited = new Set();
    visited.add(`${startX},${startY}`);
    
    while (queue.length > 0) {
        const current = queue.shift();
        
        // Check if this position has a dot
        if (dots.some(dot => dot.x === current.x && dot.y === current.y)) {
            return current.dist;
        }
        
        // Explore neighbors
        const directions = [
            { x: 1, y: 0 },
            { x: -1, y: 0 },
            { x: 0, y: 1 },
            { x: 0, y: -1 }
        ];
        
        for (const dir of directions) {
            const newX = current.x + dir.x;
            const newY = current.y + dir.y;
            const key = `${newX},${newY}`;
            
            if (isValidMove(newX, newY) && !visited.has(key)) {
                visited.add(key);
                queue.push({ x: newX, y: newY, dist: current.dist + 1 });
            }
        }
        
        // Limit search depth for performance
        if (current.dist > 15) break;
    }
    
    return 999; // No dot found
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