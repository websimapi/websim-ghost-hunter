// Game constants
export const CELL_SIZE = 30;
export const MAZE_WIDTH = 19;
export const MAZE_HEIGHT = 21;

// Maze layout (1 = wall, 0 = path)
export const maze = [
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

export const GHOST_COLORS = [
    '#FF0000', // Red
    '#00FFFF', // Cyan
    '#FFB8FF', // Pink
    '#FFB851', // Orange
    '#00FF00', // Green
    '#9D00FF', // Purple
    '#FFFF00', // Yellow
    '#FF69B4', // Hot Pink
];

export const MOVE_SPEED = 4;
export const DANGER_THRESHOLD = 5;

export function getRandomColor() {
    return GHOST_COLORS[Math.floor(Math.random() * GHOST_COLORS.length)];
}

export function isValidMove(x, y) {
    // Handle tunnel wrapping on row 9
    if (y === 9) {
        if (x < 0) x = MAZE_WIDTH - 1;
        if (x >= MAZE_WIDTH) x = 0;
    }
    
    if (x < 0 || x >= MAZE_WIDTH || y < 0 || y >= MAZE_HEIGHT) return false;
    return maze[y][x] === 0;
}

export function wrapCoordinates(x, y) {
    // Wrap through tunnel on row 9
    if (y === 9) {
        if (x < 0) return { x: MAZE_WIDTH - 1, y };
        if (x >= MAZE_WIDTH) return { x: 0, y };
    }
    return { x, y };
}