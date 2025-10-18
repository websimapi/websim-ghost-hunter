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

// Input state
const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
const keys = {};
const joystickDirection = { x: 0, y: 0 };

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

// Multiplayer
const room = new WebsimSocket();
let isHost = false;

// Local player state
let myGhost = { x: 9, y: 9, lastMove: 0 };

// Ghost colors
const GHOST_COLORS = [
    '#FF0000', // Red
    '#00FFFF', // Cyan
    '#FFB8FF', // Pink
    '#FFB851', // Orange
    '#00FF00', // Green
    '#9D00FF', // Purple
    '#FFFF00', // Yellow
    '#FF69B4', // Hot Pink
];

function getRandomColor() {
    return GHOST_COLORS[Math.floor(Math.random() * GHOST_COLORS.length)];
}

// Initialize multiplayer
async function initMultiplayer() {
    await room.initialize();
    
    // Set initial ghost position and color
    const startX = 1 + Math.floor(Math.random() * 3);
    const startY = 1 + Math.floor(Math.random() * 3);
    myGhost.x = startX;
    myGhost.y = startY;
    
    await room.updatePresence({
        ghostX: startX,
        ghostY: startY,
        color: getRandomColor(),
    });
    
    // First player becomes host
    if (Object.keys(room.peers).length === 1) {
        isHost = true;
        initializeGameState();
    }
    
    room.subscribeRoomState((state) => {
        // Game state updated, re-render
    });
    
    room.subscribePresence((presence) => {
        // Player positions updated
    });
}

// Initialize game state (host only)
function initializeGameState() {
    const dots = {};
    for (let y = 0; y < MAZE_HEIGHT; y++) {
        for (let x = 0; x < MAZE_WIDTH; x++) {
            if (maze[y][x] === 0) {
                dots[`${x}-${y}`] = { x, y };
            }
        }
    }
    
    room.updateRoomState({
        pacman: {
            x: 9,
            y: 15,
            directionX: 1,
            directionY: 0,
            lastMove: 0,
        },
        dots: dots,
        gameStartTime: Date.now(),
        gameActive: true,
    });
}

// Check if position is valid
function isValidMove(x, y) {
    if (x < 0 || x >= MAZE_WIDTH || y < 0 || y >= MAZE_HEIGHT) return false;
    return maze[y][x] === 0;
}

// Update local ghost position
function updateMyGhost(deltaTime) {
    const speed = 4;
    const moveInterval = 1000 / speed;
    
    myGhost.lastMove += deltaTime;
    
    if (myGhost.lastMove >= moveInterval) {
        myGhost.lastMove = 0;
        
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
        
        const newX = myGhost.x + dx;
        const newY = myGhost.y + dy;
        
        if (isValidMove(newX, newY)) {
            myGhost.x = newX;
            myGhost.y = newY;
            
            // Update presence
            room.updatePresence({
                ghostX: newX,
                ghostY: newY,
            });
        }
    }
}

// Update Pacman (host only)
function updatePacman(deltaTime) {
    if (!isHost || !room.roomState?.gameActive) return;
    
    const pacman = room.roomState.pacman;
    const speed = 4;
    const moveInterval = 1000 / speed;
    
    const timeSinceLastMove = Date.now() - (pacman.lastMove || 0);
    
    if (timeSinceLastMove >= moveInterval) {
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
        
        // Find closest ghost
        let minDistToGhost = Infinity;
        for (const clientId in room.presence) {
            const ghost = room.presence[clientId];
            if (ghost.ghostX !== undefined && ghost.ghostY !== undefined) {
                const dist = Math.abs(pacman.x - ghost.ghostX) + Math.abs(pacman.y - ghost.ghostY);
                minDistToGhost = Math.min(minDistToGhost, dist);
            }
        }
        
        const DANGER_THRESHOLD = 5;
        const chosenMove = selectBestMove(validMoves, minDistToGhost < DANGER_THRESHOLD, pacman);
        
        // Check if pacman is on a dot
        const dotKey = `${chosenMove.x}-${chosenMove.y}`;
        const updates = {
            pacman: {
                x: chosenMove.x,
                y: chosenMove.y,
                directionX: chosenMove.dir.x,
                directionY: chosenMove.dir.y,
                lastMove: Date.now(),
            }
        };
        
        if (room.roomState.dots && room.roomState.dots[dotKey]) {
            updates.dots = {
                [dotKey]: null, // Remove the dot
            };
        }
        
        room.updateRoomState(updates);
    }
}

// Advanced move selection
function selectBestMove(validMoves, isInDanger, pacman) {
    const movesWithScores = validMoves.map(move => {
        // Find closest ghost to this position
        let minDistToGhost = Infinity;
        for (const clientId in room.presence) {
            const ghost = room.presence[clientId];
            if (ghost.ghostX !== undefined && ghost.ghostY !== undefined) {
                const dist = Math.abs(move.x - ghost.ghostX) + Math.abs(move.y - ghost.ghostY);
                minDistToGhost = Math.min(minDistToGhost, dist);
            }
        }
        
        const dotKey = `${move.x}-${move.y}`;
        const hasDot = room.roomState.dots && room.roomState.dots[dotKey];
        
        const escapeRoutes = countEscapeRoutes(move.x, move.y);
        const nearestDotDist = findNearestDotDistance(move.x, move.y);
        
        const currentDistToGhost = Math.abs(pacman.x - move.x) + Math.abs(pacman.y - move.y);
        const movingAway = minDistToGhost > currentDistToGhost;
        
        let score = 0;
        
        if (isInDanger) {
            score += minDistToGhost * 100;
            score += escapeRoutes * 50;
            score += movingAway ? 30 : -30;
            score += hasDot ? 10 : 0;
            
            if (escapeRoutes <= 1) score -= 200;
        } else {
            score += minDistToGhost * 20;
            score += hasDot ? 50 : 0;
            score -= nearestDotDist * 10;
            score += escapeRoutes * 15;
            
            if (minDistToGhost < 3) score -= 100;
        }
        
        return { ...move, score, minDistToGhost };
    });
    
    movesWithScores.sort((a, b) => b.score - a.score);
    
    if (movesWithScores.length > 1 && Math.random() < 0.1) {
        const secondBest = movesWithScores[1];
        if (secondBest.score > movesWithScores[0].score - 50) {
            return secondBest;
        }
    }
    
    return movesWithScores[0];
}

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

function findNearestDotDistance(startX, startY) {
    if (!room.roomState.dots || Object.keys(room.roomState.dots).length === 0) return 999;
    
    const queue = [{ x: startX, y: startY, dist: 0 }];
    const visited = new Set();
    visited.add(`${startX},${startY}`);
    
    while (queue.length > 0) {
        const current = queue.shift();
        
        const dotKey = `${current.x}-${current.y}`;
        if (room.roomState.dots[dotKey]) {
            return current.dist;
        }
        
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
        
        if (current.dist > 15) break;
    }
    
    return 999;
}

// Check collisions (host only)
function checkCollisions() {
    if (!isHost || !room.roomState?.gameActive) return;
    
    const pacman = room.roomState.pacman;
    
    // Check if any ghost caught pacman
    for (const clientId in room.presence) {
        const ghost = room.presence[clientId];
        if (ghost.ghostX === pacman.x && ghost.ghostY === pacman.y) {
            endGame(clientId);
            return;
        }
    }
    
    // Check if all dots collected
    const dotsRemaining = room.roomState.dots ? Object.keys(room.roomState.dots).length : 0;
    if (dotsRemaining === 0) {
        endGame(null);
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
    if (room.roomState?.dots) {
        ctx.fillStyle = '#fff';
        for (const dotKey in room.roomState.dots) {
            const dot = room.roomState.dots[dotKey];
            if (dot) {
                ctx.beginPath();
                ctx.arc(
                    dot.x * CELL_SIZE + CELL_SIZE / 2,
                    dot.y * CELL_SIZE + CELL_SIZE / 2,
                    3,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        }
    }
    
    // Draw Pacman
    if (room.roomState?.pacman) {
        const pacman = room.roomState.pacman;
        ctx.fillStyle = '#ffd700';
        const pacX = pacman.x * CELL_SIZE + CELL_SIZE / 2;
        const pacY = pacman.y * CELL_SIZE + CELL_SIZE / 2;
        const radius = CELL_SIZE / 2.5;
        
        ctx.beginPath();
        ctx.arc(pacX, pacY, radius, 0.2 * Math.PI, 1.8 * Math.PI);
        ctx.lineTo(pacX, pacY);
        ctx.fill();
    }
    
    // Draw all ghosts
    for (const clientId in room.presence) {
        const ghost = room.presence[clientId];
        if (ghost.ghostX !== undefined && ghost.ghostY !== undefined) {
            const peer = room.peers[clientId];
            const ghostX = ghost.ghostX * CELL_SIZE + CELL_SIZE / 2;
            const ghostY = ghost.ghostY * CELL_SIZE + CELL_SIZE / 2;
            const radius = CELL_SIZE / 2.5;
            
            // Ghost body with wavy bottom
            ctx.fillStyle = ghost.color || '#fff';
            ctx.beginPath();
            // Rounded top
            ctx.arc(ghostX, ghostY - 4, radius, Math.PI, 0, true);
            // Right side
            ctx.lineTo(ghostX + radius, ghostY + radius - 4);
            // Wavy bottom
            const waveCount = 3;
            const waveWidth = (radius * 2) / waveCount;
            for (let i = 0; i < waveCount; i++) {
                const x1 = ghostX + radius - (i * waveWidth);
                const x2 = ghostX + radius - ((i + 0.5) * waveWidth);
                const x3 = ghostX + radius - ((i + 1) * waveWidth);
                ctx.quadraticCurveTo(x1, ghostY + radius, x2, ghostY + radius - 4);
                ctx.quadraticCurveTo(x2, ghostY + radius - 4, x3, ghostY + radius);
            }
            // Left side
            ctx.lineTo(ghostX - radius, ghostY - 4);
            ctx.closePath();
            ctx.fill();
            
            // Add subtle outline
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.lineWidth = 1;
            ctx.stroke();
            
            // Ghost eyes - white background
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(ghostX - 6, ghostY - 3, 5, 0, Math.PI * 2);
            ctx.arc(ghostX + 6, ghostY - 3, 5, 0, Math.PI * 2);
            ctx.fill();
            
            // Ghost eyes - blue pupils
            ctx.fillStyle = '#0066ff';
            ctx.beginPath();
            ctx.arc(ghostX - 6, ghostY - 3, 3, 0, Math.PI * 2);
            ctx.arc(ghostX + 6, ghostY - 3, 3, 0, Math.PI * 2);
            ctx.fill();
            
            // Draw username above ghost
            if (peer?.username) {
                ctx.fillStyle = '#fff';
                ctx.font = '12px Space Mono';
                ctx.textAlign = 'center';
                ctx.fillText(peer.username, ghostX, ghostY - radius - 10);
            }
        }
    }
}

// Game loop
let lastTime = 0;
function gameLoop(currentTime) {
    const deltaTime = currentTime - lastTime;
    lastTime = currentTime;
    
    updateMyGhost(deltaTime);
    updatePacman(deltaTime);
    checkCollisions();
    render();
    
    // Update HUD
    if (room.roomState?.dots) {
        dotsCountEl.textContent = Object.keys(room.roomState.dots).length;
    }
    if (room.roomState?.gameStartTime) {
        timeCountEl.textContent = Math.floor((Date.now() - room.roomState.gameStartTime) / 1000);
    }
    
    requestAnimationFrame(gameLoop);
}

// End game
function endGame(winnerClientId) {
    room.updateRoomState({
        gameActive: false,
    });
    
    gameOverEl.classList.remove('hidden');
    
    if (winnerClientId) {
        const winner = room.peers[winnerClientId];
        resultTextEl.textContent = '👻 Ghost Wins!';
        resultMessageEl.textContent = `${winner?.username || 'A ghost'} caught Pacman!`;
    } else {
        resultTextEl.textContent = '😔 Game Over';
        resultMessageEl.textContent = 'Pacman ate all the dots!';
    }
}

// Restart game
function restartGame() {
    if (isHost) {
        initializeGameState();
        gameOverEl.classList.add('hidden');
    }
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
    
    controlTextEl.textContent = 'Use joystick to move your ghost';
} else {
    document.getElementById('joystick-zone').style.display = 'none';
    controlTextEl.textContent = 'Use WASD or Arrow Keys to move your ghost';
}

instructionsEl.classList.remove('hidden');

// Restart button
restartBtn.addEventListener('click', restartGame);

// Initialize and start
initMultiplayer().then(() => {
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
});