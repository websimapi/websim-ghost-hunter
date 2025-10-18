import { getRandomColor } from './constants.js';
import { maze, MAZE_WIDTH, MAZE_HEIGHT } from './constants.js';

export class MultiplayerManager {
    constructor() {
        this.room = new WebsimSocket();
        this.isHost = false;
    }

    async initialize() {
        await this.room.initialize();

        // Set initial ghost position and color
        const startX = 1 + Math.floor(Math.random() * 3);
        const startY = 1 + Math.floor(Math.random() * 3);

        await this.room.updatePresence({
            ghostX: startX,
            ghostY: startY,
            color: getRandomColor(),
        });

        // First player becomes host
        if (Object.keys(this.room.peers).length === 1) {
            this.isHost = true;
            this.initializeGameState();
        }
    }

    initializeGameState() {
        const dots = {};
        for (let y = 0; y < MAZE_HEIGHT; y++) {
            for (let x = 0; x < MAZE_WIDTH; x++) {
                if (maze[y][x] === 0) {
                    dots[`${x}-${y}`] = { x, y };
                }
            }
        }

        this.room.updateRoomState({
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

    subscribeRoomState(callback) {
        return this.room.subscribeRoomState(callback);
    }

    subscribePresence(callback) {
        return this.room.subscribePresence(callback);
    }

    updateMyGhostPosition(x, y) {
        this.room.updatePresence({
            ghostX: x,
            ghostY: y,
        });
    }

    updateRoomState(updates) {
        this.room.updateRoomState(updates);
    }

    endGame() {
        this.room.updateRoomState({
            gameActive: false,
        });
    }

    get roomState() {
        return this.room.roomState;
    }

    get presence() {
        return this.room.presence;
    }

    get peers() {
        return this.room.peers;
    }
}