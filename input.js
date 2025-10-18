import nipplejs from 'nipplejs';

export class InputManager {
    constructor() {
        this.keys = {};
        this.joystickDirection = { x: 0, y: 0 };
        this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        this.setupKeyboard();
        if (this.isMobile) {
            this.setupJoystick();
        }
    }

    setupKeyboard() {
        window.addEventListener('keydown', e => {
            this.keys[e.key] = true;
        });

        window.addEventListener('keyup', e => {
            this.keys[e.key] = false;
        });
    }

    setupJoystick() {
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
            this.joystickDirection.x = Math.cos(angle) * force;
            this.joystickDirection.y = -Math.sin(angle) * force;
        });

        manager.on('end', () => {
            this.joystickDirection.x = 0;
            this.joystickDirection.y = 0;
        });
    }

    getDirection() {
        let dx = 0, dy = 0;

        if (this.isMobile) {
            if (Math.abs(this.joystickDirection.x) > Math.abs(this.joystickDirection.y)) {
                dx = this.joystickDirection.x > 0 ? 1 : this.joystickDirection.x < 0 ? -1 : 0;
            } else {
                dy = this.joystickDirection.y > 0 ? 1 : this.joystickDirection.y < 0 ? -1 : 0;
            }
        } else {
            if (this.keys['w'] || this.keys['ArrowUp']) dy = -1;
            if (this.keys['s'] || this.keys['ArrowDown']) dy = 1;
            if (this.keys['a'] || this.keys['ArrowLeft']) dx = -1;
            if (this.keys['d'] || this.keys['ArrowRight']) dx = 1;
        }

        return { dx, dy };
    }

    hideJoystickIfDesktop() {
        if (!this.isMobile) {
            document.getElementById('joystick-zone').style.display = 'none';
        }
    }
}