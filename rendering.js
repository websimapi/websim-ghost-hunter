import { maze, MAZE_WIDTH, MAZE_HEIGHT, CELL_SIZE } from './constants.js';

export class Renderer {
    constructor(canvas, multiplayer) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.multiplayer = multiplayer;
    }

    render() {
        // Clear canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.drawMaze();
        this.drawDots();
        this.drawPacman();
        this.drawGhosts();
    }

    drawMaze() {
        this.ctx.fillStyle = '#1a5fb4';
        for (let y = 0; y < MAZE_HEIGHT; y++) {
            for (let x = 0; x < MAZE_WIDTH; x++) {
                if (maze[y][x] === 1) {
                    this.ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
                }
            }
        }
    }

    drawDots() {
        if (!this.multiplayer.roomState?.dots) return;

        this.ctx.fillStyle = '#fff';
        for (const dotKey in this.multiplayer.roomState.dots) {
            const dot = this.multiplayer.roomState.dots[dotKey];
            if (dot) {
                this.ctx.beginPath();
                this.ctx.arc(
                    dot.x * CELL_SIZE + CELL_SIZE / 2,
                    dot.y * CELL_SIZE + CELL_SIZE / 2,
                    3,
                    0,
                    Math.PI * 2
                );
                this.ctx.fill();
            }
        }
    }

    drawPacman() {
        if (!this.multiplayer.roomState?.pacman) return;

        const pacman = this.multiplayer.roomState.pacman;
        this.ctx.fillStyle = '#ffd700';
        const pacX = pacman.x * CELL_SIZE + CELL_SIZE / 2;
        const pacY = pacman.y * CELL_SIZE + CELL_SIZE / 2;
        const radius = CELL_SIZE / 2.5;

        this.ctx.beginPath();
        this.ctx.arc(pacX, pacY, radius, 0.2 * Math.PI, 1.8 * Math.PI);
        this.ctx.lineTo(pacX, pacY);
        this.ctx.fill();
    }

    drawGhosts() {
        for (const clientId in this.multiplayer.presence) {
            const ghost = this.multiplayer.presence[clientId];
            if (ghost.ghostX !== undefined && ghost.ghostY !== undefined) {
                this.drawGhost(clientId, ghost);
            }
        }
    }

    drawGhost(clientId, ghost) {
        const peer = this.multiplayer.peers[clientId];
        const ghostX = ghost.ghostX * CELL_SIZE + CELL_SIZE / 2;
        const ghostY = ghost.ghostY * CELL_SIZE + CELL_SIZE / 2;
        const radius = CELL_SIZE / 2.5;

        // Ghost body with wavy bottom
        this.ctx.fillStyle = ghost.color || '#fff';
        this.ctx.beginPath();
        // Rounded top
        this.ctx.arc(ghostX, ghostY - 4, radius, Math.PI, 0, true);
        // Right side
        this.ctx.lineTo(ghostX + radius, ghostY + radius - 4);
        // Wavy bottom
        const waveCount = 3;
        const waveWidth = (radius * 2) / waveCount;
        for (let i = 0; i < waveCount; i++) {
            const x1 = ghostX + radius - (i * waveWidth);
            const x2 = ghostX + radius - ((i + 0.5) * waveWidth);
            const x3 = ghostX + radius - ((i + 1) * waveWidth);
            this.ctx.quadraticCurveTo(x1, ghostY + radius, x2, ghostY + radius - 4);
            this.ctx.quadraticCurveTo(x2, ghostY + radius - 4, x3, ghostY + radius);
        }
        // Left side
        this.ctx.lineTo(ghostX - radius, ghostY - 4);
        this.ctx.closePath();
        this.ctx.fill();

        // Add subtle outline
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();

        // Ghost eyes - white background
        this.ctx.fillStyle = '#fff';
        this.ctx.beginPath();
        this.ctx.arc(ghostX - 6, ghostY - 3, 5, 0, Math.PI * 2);
        this.ctx.arc(ghostX + 6, ghostY - 3, 5, 0, Math.PI * 2);
        this.ctx.fill();

        // Ghost eyes - blue pupils
        this.ctx.fillStyle = '#0066ff';
        this.ctx.beginPath();
        this.ctx.arc(ghostX - 6, ghostY - 3, 3, 0, Math.PI * 2);
        this.ctx.arc(ghostX + 6, ghostY - 3, 3, 0, Math.PI * 2);
        this.ctx.fill();

        // Draw username above ghost
        if (peer?.username) {
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '12px Space Mono';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(peer.username, ghostX, ghostY - radius - 10);
        }
    }
}