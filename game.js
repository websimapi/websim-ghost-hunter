import { MultiplayerManager } from './multiplayer.js';
import { PacmanAI } from './pacman-ai.js';
import { Renderer } from './rendering.js';
import { InputManager } from './input.js';
import { isValidMove, MOVE_SPEED, CELL_SIZE, MAZE_WIDTH, MAZE_HEIGHT, wrapCoordinates } from './constants.js';

// DOM elements
const canvas = document.getElementById('gameCanvas');
const dotsCountEl = document.getElementById('dots-count');
const timeCountEl = document.getElementById('time-count');
const gameOverEl = document.getElementById('game-over');
const resultTextEl = document.getElementById('result-text');
const resultMessageEl = document.getElementById('result-message');
const restartBtn = document.getElementById('restart-btn');
const instructionsEl = document.getElementById('instructions');
const controlTextEl = document.getElementById('control-text');

// Setup canvas
canvas.width = MAZE_WIDTH * CELL_SIZE;
canvas.height = MAZE_HEIGHT * CELL_SIZE;

// Game managers
const multiplayer = new MultiplayerManager();
const pacmanAI = new PacmanAI(multiplayer);
const renderer = new Renderer(canvas, multiplayer);
const input = new InputManager();

// Local player state
let myGhost = { x: 9, y: 9, lastMove: 0 };

// Update local ghost position
function updateMyGhost(deltaTime) {
    const moveInterval = 1000 / MOVE_SPEED;
    
    myGhost.lastMove += deltaTime;
    
    if (myGhost.lastMove >= moveInterval) {
        myGhost.lastMove = 0;
        
        const { dx, dy } = input.getDirection();
        let newX = myGhost.x + dx;
        let newY = myGhost.y + dy;
        
        // Apply wrapping for tunnel
        const wrapped = wrapCoordinates(newX, newY);
        newX = wrapped.x;
        newY = wrapped.y;
        
        if (isValidMove(newX, newY)) {
            myGhost.x = newX;
            myGhost.y = newY;
            multiplayer.updateMyGhostPosition(newX, newY);
        }
    }
}

// Check collisions (host only)
function checkCollisions() {
    if (!multiplayer.isHost || !multiplayer.roomState?.gameActive) return;
    
    const pacman = multiplayer.roomState.pacman;
    
    // Check if any ghost caught pacman
    for (const clientId in multiplayer.presence) {
        const ghost = multiplayer.presence[clientId];
        if (ghost.ghostX === pacman.x && ghost.ghostY === pacman.y) {
            endGame(clientId);
            return;
        }
    }
    
    // Check if all dots collected
    const dotsRemaining = multiplayer.roomState.dots ? Object.keys(multiplayer.roomState.dots).length : 0;
    if (dotsRemaining === 0) {
        endGame(null);
    }
}

// End game
function endGame(winnerClientId) {
    multiplayer.endGame();
    gameOverEl.classList.remove('hidden');
    
    if (winnerClientId) {
        const winner = multiplayer.peers[winnerClientId];
        resultTextEl.textContent = '👻 Ghost Wins!';
        resultMessageEl.textContent = `${winner?.username || 'A ghost'} caught Pacman!`;
    } else {
        resultTextEl.textContent = '😔 Game Over';
        resultMessageEl.textContent = 'Pacman ate all the dots!';
    }
}

// Restart game
function restartGame() {
    if (multiplayer.isHost) {
        multiplayer.initializeGameState();
        gameOverEl.classList.add('hidden');
    }
}

// Game loop
let lastTime = 0;
function gameLoop(currentTime) {
    const deltaTime = currentTime - lastTime;
    lastTime = currentTime;
    
    updateMyGhost(deltaTime);
    pacmanAI.updatePacman(deltaTime);
    checkCollisions();
    renderer.render();
    
    // Update HUD
    if (multiplayer.roomState?.dots) {
        dotsCountEl.textContent = Object.keys(multiplayer.roomState.dots).length;
    }
    if (multiplayer.roomState?.gameStartTime) {
        timeCountEl.textContent = Math.floor((Date.now() - multiplayer.roomState.gameStartTime) / 1000);
    }
    
    requestAnimationFrame(gameLoop);
}

// Setup UI
input.hideJoystickIfDesktop();
controlTextEl.textContent = input.isMobile ? 'Use joystick to move your ghost' : 'Use WASD or Arrow Keys to move your ghost';
instructionsEl.classList.remove('hidden');

// Restart button
restartBtn.addEventListener('click', restartGame);

// Initialize and start
multiplayer.initialize().then(() => {
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
});