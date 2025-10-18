import { isValidMove, MOVE_SPEED, DANGER_THRESHOLD, wrapCoordinates } from './constants.js';

export class PacmanAI {
    constructor(multiplayer) {
        this.multiplayer = multiplayer;
    }

    updatePacman(deltaTime) {
        if (!this.multiplayer.isHost || !this.multiplayer.roomState?.gameActive) return;

        const pacman = this.multiplayer.roomState.pacman;
        const moveInterval = 1000 / MOVE_SPEED;
        const timeSinceLastMove = Date.now() - (pacman.lastMove || 0);

        if (timeSinceLastMove >= moveInterval) {
            const directions = [
                { x: 1, y: 0 },
                { x: -1, y: 0 },
                { x: 0, y: 1 },
                { x: 0, y: -1 }
            ];

            const validMoves = directions
                .map(dir => {
                    let x = pacman.x + dir.x;
                    let y = pacman.y + dir.y;
                    // Apply wrapping for tunnel
                    const wrapped = wrapCoordinates(x, y);
                    return {
                        dir,
                        x: wrapped.x,
                        y: wrapped.y
                    };
                })
                .filter(move => isValidMove(move.x, move.y));

            if (validMoves.length === 0) return;

            // Find closest ghost
            let minDistToGhost = Infinity;
            for (const clientId in this.multiplayer.presence) {
                const ghost = this.multiplayer.presence[clientId];
                if (ghost.ghostX !== undefined && ghost.ghostY !== undefined) {
                    const dist = Math.abs(pacman.x - ghost.ghostX) + Math.abs(pacman.y - ghost.ghostY);
                    minDistToGhost = Math.min(minDistToGhost, dist);
                }
            }

            const chosenMove = this.selectBestMove(validMoves, minDistToGhost < DANGER_THRESHOLD, pacman);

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

            if (this.multiplayer.roomState.dots && this.multiplayer.roomState.dots[dotKey]) {
                updates.dots = {
                    [dotKey]: null,
                };
            }

            this.multiplayer.updateRoomState(updates);
        }
    }

    selectBestMove(validMoves, isInDanger, pacman) {
        const movesWithScores = validMoves.map(move => {
            // Find closest ghost to this position
            let minDistToGhost = Infinity;
            for (const clientId in this.multiplayer.presence) {
                const ghost = this.multiplayer.presence[clientId];
                if (ghost.ghostX !== undefined && ghost.ghostY !== undefined) {
                    const dist = Math.abs(move.x - ghost.ghostX) + Math.abs(move.y - ghost.ghostY);
                    minDistToGhost = Math.min(minDistToGhost, dist);
                }
            }

            const dotKey = `${move.x}-${move.y}`;
            const hasDot = this.multiplayer.roomState.dots && this.multiplayer.roomState.dots[dotKey];

            const escapeRoutes = this.countEscapeRoutes(move.x, move.y);
            const nearestDotDist = this.findNearestDotDistance(move.x, move.y);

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

    countEscapeRoutes(x, y) {
        const directions = [
            { x: 1, y: 0 },
            { x: -1, y: 0 },
            { x: 0, y: 1 },
            { x: 0, y: -1 }
        ];

        let routes = 0;
        for (const dir of directions) {
            let newX = x + dir.x;
            let newY = y + dir.y;
            // Apply wrapping for tunnel
            const wrapped = wrapCoordinates(newX, newY);
            newX = wrapped.x;
            newY = wrapped.y;
            if (isValidMove(newX, newY)) {
                routes++;
            }
        }

        return routes;
    }

    findNearestDotDistance(startX, startY) {
        if (!this.multiplayer.roomState.dots || Object.keys(this.multiplayer.roomState.dots).length === 0) return 999;

        const queue = [{ x: startX, y: startY, dist: 0 }];
        const visited = new Set();
        visited.add(`${startX},${startY}`);

        while (queue.length > 0) {
            const current = queue.shift();

            const dotKey = `${current.x}-${current.y}`;
            if (this.multiplayer.roomState.dots[dotKey]) {
                return current.dist;
            }

            const directions = [
                { x: 1, y: 0 },
                { x: -1, y: 0 },
                { x: 0, y: 1 },
                { x: 0, y: -1 }
            ];

            for (const dir of directions) {
                let newX = current.x + dir.x;
                let newY = current.y + dir.y;
                // Apply wrapping for tunnel
                const wrapped = wrapCoordinates(newX, newY);
                newX = wrapped.x;
                newY = wrapped.y;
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
}