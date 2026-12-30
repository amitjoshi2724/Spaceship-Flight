/**
 * Asteroidle - Core Game Engine
 * Reuses the authentic Spaceship, Rock, Bullet, Starfield, SoundFX, ParticleSystem,
 * and closed-form ballistic/collision primitives directly from Spaceship-Flight (game.js)
 * via window.SpaceshipCore.
 */

const CANONICAL_W = 1600;
const CANONICAL_H = 900;
const MIN_CAMERA_ZOOM = 0.35;

export class AsteroidleEngine {
    constructor(canvas, onRoundComplete) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.onRoundComplete = onRoundComplete;

        // Canonical 1600x900 physics arena for 100% cross-device parity (AST-H1)
        this.width = CANONICAL_W;
        this.height = CANONICAL_H;
        this.viewScale = 1.0;
        this.viewOffsetX = 0;
        this.viewOffsetY = 0;

        // Core engine classes from game.js
        this.core = window.SpaceshipCore || {};
        const SoundFXClass = this.core.SoundFX || class {};
        const ParticleSystemClass = this.core.ParticleSystem || class {};
        const SpaceshipClass = this.core.Spaceship || class {};
        const StarfieldClass = this.core.Starfield || class {};

        // Virtual canonical canvas proxy for internal entity sizing
        this.arenaProxyCanvas = { width: CANONICAL_W, height: CANONICAL_H };

        this.soundFx = new SoundFXClass();
        const savedSound = localStorage.getItem('spaceship_flight_sound');
        if (this.soundFx) this.soundFx.enabled = (savedSound === 'true');

        this.particles = new ParticleSystemClass(this.arenaProxyCanvas);
        this.ship = new SpaceshipClass(this.arenaProxyCanvas, this.soundFx, this.particles);
        if (this.ship) this.ship.showStatusBars = false;

        // Restore user skin, custom hex color, laser match, stars & scale preference from Spaceship Flight (AST-C6, AST-C7)
        const savedSkin = localStorage.getItem('spaceship_flight_ship_skin') || 'red';
        const savedColorP1 = localStorage.getItem('spaceship_flight_ship_color_p1') || (savedSkin === 'blue' ? '#0211d0' : '#850101');
        const savedMatchLaser = localStorage.getItem('spaceship_flight_match_laser_color') === 'true';
        this.showStars = localStorage.getItem('spaceship_flight_stars') !== 'false';

        if (this.ship) {
            this.ship.selectedSkin = savedSkin;
            this.ship.customColor = savedColorP1;
            this.ship.matchLaserColor = savedMatchLaser;
        }

        const savedScale = parseInt(localStorage.getItem('spaceship_flight_ship_scale') || '100', 10);
        if (this.ship && typeof this.ship.setScalePercent === 'function') {
            this.ship.setScalePercent(savedScale);
        }

        // Load shared 1-Player custom keybinds from Spaceship Flight (AST-C7)
        this.controlsSolo = this.loadSoloControls();

        // Fullscreen authentic deep space starfield from game.js
        this.starfield = new StarfieldClass(this.arenaProxyCanvas);

        // Challenge definition
        this.challenge = null;
        this.rock = null;
        this.rockInitialState = null;
        this.rockClipEndState = null;
        this.currentBulletSpeed = 14.0;

        // Continuous keyboard rotation state (matches game.js rate: 4.5 deg/frame)
        this.keys = {
            left: false,
            right: false
        };

        // Playback state: 'PREVIEW' (1s clip), 'AIMING', 'FIRING', 'RESOLVED'
        this.state = 'AIMING';
        this.clipDurationFrames = 60; // 1.0 second at 60fps
        this.clipFrame = 0;
        this.loopClip = false;
        this.isPlayingClip = false;
        this.firingElapsedFrames = 0;

        // Bullets
        this.testBullets = [];
        this.interceptBullet = null;
        this.closestDistance = Infinity;
        this.minSurfaceDistance = Infinity;
        this.directHit = false;
        this.roundScore = 0;
        this.resultTelemetry = null;
        this.lastImpactPos = null;

        // Screen shake on hit
        this.screenShake = 0;
        this.isCompleted = false;

        // Dynamic camera zoom for off-screen intercepts (1.0 = normal canonical view)
        this.cameraZoom = 1.0;
        this.cameraTargetZoom = 1.0;

        // Animation
        this.animId = null;
        this.lastTime = performance.now();

        // Setup handlers & resize to full screen
        this.setupInputHandlers();
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', () => this.resizeCanvas());
        }

        // Start render loop
        this.loop = this.loop.bind(this);
        this.animId = requestAnimationFrame(this.loop);
    }

    loadSoloControls() {
        const defaults = {
            thrust: 'ArrowUp',
            rotateLeft: 'ArrowLeft',
            rotateRight: 'ArrowRight',
            fire: 'Space',
            shield: 'ArrowDown'
        };
        try {
            const raw = localStorage.getItem('spaceship_flight_controls_solo');
            if (raw) {
                return { ...defaults, ...JSON.parse(raw) };
            }
        } catch (_) {}
        return defaults;
    }

    setSoloControls(controls) {
        this.controlsSolo = { ...this.controlsSolo, ...(controls || {}) };
    }

    /**
     * Fullscreen high-DPI responsive canvas with non-destructive canonical 1600x900 viewport transform (AST-H1, AST-H2, AST-L9)
     */
    resizeCanvas() {
        const screenW = Math.floor(window.visualViewport ? window.visualViewport.width : window.innerWidth);
        const screenH = Math.floor(window.visualViewport ? window.visualViewport.height : window.innerHeight);
        const isPortrait = screenH > screenW;

        const targetW = screenW;
        const targetH = isPortrait ? Math.floor(screenW * (9 / 16)) : screenH;

        if (this.core.setCanvasLogicalSize) {
            this.core.setCanvasLogicalSize(this.canvas, this.ctx, targetW, targetH);
        } else {
            this.canvas.width = targetW;
            this.canvas.height = targetH;
        }

        this.viewScale = Math.min(targetW / CANONICAL_W, targetH / CANONICAL_H);
        this.viewOffsetX = (targetW - CANONICAL_W * this.viewScale) * 0.5;
        this.viewOffsetY = (targetH - CANONICAL_H * this.viewScale) * 0.5;
    }

    resetCamera() {
        this.cameraZoom = 1.0;
        this.cameraTargetZoom = 1.0;
    }

    getEffectiveTransform() {
        const z = this.cameraZoom || 1.0;
        const baseScale = this.viewScale || 1.0;
        const scale = baseScale * z;
        const offsetX = this.viewOffsetX + (this.width * baseScale) * 0.5 * (1 - z);
        const offsetY = this.viewOffsetY + (this.height * baseScale) * 0.5 * (1 - z);
        return { scale, offsetX, offsetY };
    }

    isInsideCanonicalBounds(x, y, pad = 0) {
        return x >= -pad && x <= this.width + pad && y >= -pad && y <= this.height + pad;
    }

    isInsideZoomedBounds(x, y, zoom = this.cameraZoom, pad = 0) {
        const z = Math.max(MIN_CAMERA_ZOOM, zoom || 1.0);
        const halfW = (this.width * 0.5) / z;
        const halfH = (this.height * 0.5) / z;
        const cx = this.width * 0.5;
        const cy = this.height * 0.5;
        return (
            x >= cx - halfW - pad &&
            x <= cx + halfW + pad &&
            y >= cy - halfH - pad &&
            y <= cy + halfH + pad
        );
    }

    updateCameraZoom(dtSteps) {
        if (!this.rock || this.rock.popped || this.isCompleted) return;

        const R = this.rock.radius || 25;
        const isRockOffScreen = (
            this.rock.x - R < 0 ||
            this.rock.x + R > this.width ||
            this.rock.y - R < 0 ||
            this.rock.y + R > this.height
        );

        // Only zoom out for off-screen cases (or continue tracking if already zoomed out in this round)
        if (isRockOffScreen || this.cameraTargetZoom < 1.0) {
            const halfW = this.width * 0.5;
            const halfH = this.height * 0.5;
            const pad = R + 70;
            const needX = Math.abs(this.rock.x - halfW) + pad;
            const needY = Math.abs(this.rock.y - halfH) + pad;
            const reqZoom = Math.min(1.0, halfW / Math.max(1, needX), halfH / Math.max(1, needY));
            this.cameraTargetZoom = Math.max(MIN_CAMERA_ZOOM, Math.min(this.cameraTargetZoom, reqZoom));
        }

        if (Math.abs(this.cameraZoom - this.cameraTargetZoom) > 0.001) {
            const lerpAlpha = 1 - Math.pow(0.88, Math.max(0.1, dtSteps));
            this.cameraZoom += (this.cameraTargetZoom - this.cameraZoom) * lerpAlpha;
            if (Math.abs(this.cameraZoom - this.cameraTargetZoom) < 0.001) {
                this.cameraZoom = this.cameraTargetZoom;
            }
        }
    }

    setSound(enabled) {
        if (this.soundFx) {
            this.soundFx.enabled = enabled;
            try {
                localStorage.setItem('spaceship_flight_sound', enabled ? 'true' : 'false');
            } catch (e) { }
        }
    }

    setShipSkin(skin) {
        if (this.ship) {
            this.ship.selectedSkin = skin;
            try {
                localStorage.setItem('spaceship_flight_ship_skin', skin);
            } catch (e) { }
        }
    }

    setShipColor(hexColor) {
        if (this.ship) {
            const norm = (this.core.Spaceship && this.core.Spaceship.normalizeHexColor)
                ? this.core.Spaceship.normalizeHexColor(hexColor)
                : hexColor;
            this.ship.customColor = norm;
            this.ship.selectedSkin = (norm === '#0211d0') ? 'blue' : 'red';
            try {
                localStorage.setItem('spaceship_flight_ship_color_p1', norm);
                localStorage.setItem('spaceship_flight_ship_skin', this.ship.selectedSkin);
            } catch (e) { }
        }
    }

    setMatchLaserColor(enabled) {
        if (this.ship) {
            this.ship.matchLaserColor = !!enabled;
            try {
                localStorage.setItem('spaceship_flight_match_laser_color', enabled ? 'true' : 'false');
            } catch (e) { }
        }
    }

    setShowStars(enabled) {
        this.showStars = !!enabled;
        try {
            localStorage.setItem('spaceship_flight_stars', enabled ? 'true' : 'false');
        } catch (e) { }
    }

    setShipScale(scalePercent) {
        if (this.ship && typeof this.ship.setScalePercent === 'function') {
            this.ship.setScalePercent(scalePercent);
            this.ship.recalculateSize(CANONICAL_W, CANONICAL_H);
        }
    }

    /**
     * Lock or unlock the engine when a mission is completed
     */
    setCompleted(isCompleted) {
        this.isCompleted = !!isCompleted;
        if (this.isCompleted) {
            this.state = 'COMPLETED';
            this.rock = null;
            this.bullet = null;
            this.interceptBullet = null;
            this.testBullets = [];
            this.trajectory = [];
            this.resetCamera();
            this.updateVelocityUI(null);
        }
        this.updateControlsState();
    }

    updateControlsState() {
        const btnFire = document.getElementById('btnFire');
        if (btnFire) {
            if (this.isCompleted) {
                btnFire.classList.add('disabled');
                btnFire.setAttribute('disabled', 'true');
                const subtext = btnFire.querySelector('.btn-subtext');
                if (subtext) subtext.textContent = 'DONE';
            } else {
                btnFire.classList.remove('disabled');
                btnFire.removeAttribute('disabled');
                const subtext = btnFire.querySelector('.btn-subtext');
                if (subtext) subtext.textContent = 'FIRE';
            }
        }

        const replayBtn = document.getElementById('replay-btn');
        const testFireBtn = document.getElementById('test-fire-btn');
        if (replayBtn) replayBtn.disabled = this.isCompleted;
        if (testFireBtn) testFireBtn.disabled = this.isCompleted;

        const ftPills = document.querySelectorAll('.finetune-pill');
        ftPills.forEach(p => { p.disabled = this.isCompleted; });
    }

    /**
     * Load an asteroid challenge for the current round
     */
    loadChallenge(challenge) {
        this.isCompleted = false;
        this.resetCamera();
        this.updateControlsState();
        this.challenge = challenge;
        this.testBullets = [];
        this.interceptBullet = null;
        this.closestDistance = Infinity;
        this.minSurfaceDistance = Infinity;
        this.directHit = false;
        this.roundScore = 0;
        this.resultTelemetry = null;
        this.lastImpactPos = null;
        this.clipFrame = 0;
        this.firingElapsedFrames = 0;

        this.updateEntityPositions();
        this.playClip(true);
    }

    updateEntityPositions() {
        if (!this.challenge) return;

        const W = CANONICAL_W;
        const H = CANONICAL_H;
        const ch = this.challenge;

        // Position the authentic spaceship at the fixed canonical round coordinates
        this.ship.recalculateSize(W, H);
        this.ship.x = ch.shipX * W;
        this.ship.y = ch.shipY * H;
        this.ship.dx = 0;
        this.ship.dy = 0;

        // Initial heading is deterministic per seed
        const initialAngle = (ch.initialHeading !== undefined) ? ch.initialHeading : Math.floor(Math.random() * 360);
        this.ship.angle = ((initialAngle % 360) + 360) % 360;
        this.ship.rotation = this.ship.angle;
        this.updateAimUI();

        // Bullet speed: use round-specific speed in Hard Mode, or authentic arcade speed (17.5) in legacy Daily/Standard
        const scale = this.core.getScreenScale ? this.core.getScreenScale(this.arenaProxyCanvas) : 1.0;
        const bScale = Math.max(0.85, Math.min(1.25, scale));
        const defaultBulletSpeed = 14.0 * bScale; // 17.5 in canonical 1600x900 space
        const hasCustomBulletSpeed = (typeof ch.bulletSpeed === 'number' && ch.bulletSpeed > 0);
        this.currentBulletSpeed = hasCustomBulletSpeed ? ch.bulletSpeed : defaultBulletSpeed;
        this.currentBulletSpeedFactor = this.currentBulletSpeed / defaultBulletSpeed;
        // Hide bottom-left corner velocity pill; velocity is now rendered directly under the ship on canvas (Section 9.1)
        this.updateVelocityUI(null);

        // Create and configure the authentic Rock instance using SpaceshipCore.Rock (AST-M1)
        const RockClass = this.core.Rock;
        if (!RockClass) return;

        this.rock = new RockClass(W, H, ch.speed);
        if (typeof this.rock.configureFromChallenge === 'function') {
            this.rock.configureFromChallenge(ch, W, H);
        }

        // Cache initial state at t = 0
        this.rockInitialState = {
            x: this.rock.x,
            y: this.rock.y,
            dx: this.rock.dx,
            dy: this.rock.dy,
            rotation: 0,
            rotSpeed: this.rock.rotSpeed
        };

        // Precompute exact state at t = 1.0s (frame 60)
        this.rockClipEndState = {
            x: this.rock.x + this.rock.dx * this.clipDurationFrames,
            y: this.rock.y + this.rock.dy * this.clipDurationFrames,
            dx: this.rock.dx,
            dy: this.rock.dy,
            rotation: this.rock.rotSpeed * this.clipDurationFrames,
            rotSpeed: this.rock.rotSpeed
        };
    }

    /**
     * Replay the 1-second preview clip (guarded against FIRING / RESOLVED states - AST-C3)
     */
    playClip(force = false) {
        if (this.isCompleted) return;
        if (!force && (this.state === 'FIRING' || this.state === 'RESOLVED')) return;
        if (!this.rockInitialState) return;
        this.resetCamera();
        this.state = 'PREVIEW';
        this.isPlayingClip = true;
        this.clipFrame = 0;
        this.restoreRockState(this.rockInitialState);
    }

    stopClipAtEnd() {
        this.state = 'AIMING';
        this.isPlayingClip = false;
        this.clipFrame = this.clipDurationFrames;
        this.restoreRockState(this.rockClipEndState);
    }

    restoreRockState(st) {
        if (!this.rock || !st) return;
        this.rock.x = st.x;
        this.rock.y = st.y;
        this.rock.dx = st.dx;
        this.rock.dy = st.dy;
        this.rock.rotation = st.rotation;
        this.rock.rotSpeed = st.rotSpeed;
        this.rock.popped = false;
    }

    setAngle(deg) {
        if (!this.ship || this.state === 'FIRING' || this.state === 'RESOLVED') return;
        this.ship.angle = ((deg % 360) + 360) % 360;
        this.ship.rotation = this.ship.angle;
        this.updateAimUI();
    }

    adjustAngle(deltaDeg) {
        if (!this.ship || this.state === 'FIRING' || this.state === 'RESOLVED') return;
        this.setAngle(this.ship.angle + deltaDeg);
    }

    aimAtPoint(px, py) {
        if (!this.ship || this.state === 'FIRING' || this.state === 'RESOLVED') return;
        const rad = Math.atan2(py - this.ship.y, px - this.ship.x);
        const deg = (rad * 180 / Math.PI) + 90;
        this.setAngle(deg);
    }

    updateVelocityUI(speedFactor) {
        const velPill = document.getElementById('telemetry-vel-pill');
        const velVal = document.getElementById('telemetry-vel-val');
        if (!velPill || !velVal) return;

        if (typeof speedFactor === 'number' && speedFactor > 0) {
            velPill.style.display = 'inline-flex';
            velVal.textContent = `${speedFactor.toFixed(2)}×`;
            velVal.classList.remove('vel-slow', 'vel-std', 'vel-fast');
            if (speedFactor < 0.80) {
                velVal.classList.add('vel-slow');
            } else if (speedFactor > 1.08) {
                velVal.classList.add('vel-fast');
            } else {
                velVal.classList.add('vel-std');
            }
        } else {
            velPill.style.display = 'none';
        }
    }

    /**
     * Test-fire a tracer bullet using Spaceship.prototype.createMuzzleBullet (AST-C3, AST-C7, AST-L1)
     */
    testFire() {
        if (this.isCompleted || (this.state !== 'AIMING' && this.state !== 'PREVIEW') || !this.ship) return;

        let b = null;
        if (typeof this.ship.createMuzzleBullet === 'function') {
            b = this.ship.createMuzzleBullet(this.currentBulletSpeed, false);
        }
        if (b) {
            b.isTracer = true;
            this.testBullets.push(b);
        }

        if (this.soundFx && typeof this.soundFx.playLaser === 'function') {
            this.soundFx.playLaser();
        }
    }

    /**
     * Commit the real interception shot using Spaceship.prototype.createMuzzleBullet (AST-C1, AST-C7, AST-L1)
     */
    fireInterceptShot() {
        if (this.isCompleted || (this.state !== 'AIMING' && this.state !== 'PREVIEW')) return;
        if (!this.ship) return;

        // Place rock at the exact t = 1.0s clip end position
        this.restoreRockState(this.rockClipEndState);
        this.state = 'FIRING';
        this.isPlayingClip = false;
        this.firingElapsedFrames = 0;

        if (typeof this.ship.createMuzzleBullet === 'function') {
            this.interceptBullet = this.ship.createMuzzleBullet(this.currentBulletSpeed, false);
            if (this.interceptBullet) {
                this.currentBulletSpeed = Math.hypot(this.interceptBullet.dx, this.interceptBullet.dy) || this.currentBulletSpeed;
            }
        }

        this.closestDistance = Infinity;
        this.minSurfaceDistance = Infinity;
        this.directHit = false;

        if (this.soundFx && typeof this.soundFx.playLaser === 'function') {
            this.soundFx.playLaser();
        }
    }

    isAnyModalOpen() {
        return !!document.querySelector('.modal-backdrop.active, .overlay.active');
    }

    setupInputHandlers() {
        let isPointerDown = false;

        const handlePointer = (e) => {
            if (this.isCompleted || this.state === 'FIRING' || this.state === 'RESOLVED') return;
            const rect = this.canvas.getBoundingClientRect();
            const clientX = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
            const clientY = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
            const screenX = clientX - rect.left;
            const screenY = clientY - rect.top;
            const { scale, offsetX, offsetY } = this.getEffectiveTransform();
            const px = (screenX - offsetX) / (scale || 1);
            const py = (screenY - offsetY) / (scale || 1);
            this.aimAtPoint(px, py);
        };

        this.canvas.addEventListener('mousedown', (e) => {
            if (this.isAnyModalOpen()) return;
            if (this.isCompleted) {
                document.getElementById('stats-modal')?.classList.add('active');
                return;
            }
            isPointerDown = true;
            handlePointer(e);
        });

        window.addEventListener('mousemove', (e) => {
            if (isPointerDown) handlePointer(e);
        });

        window.addEventListener('mouseup', () => {
            isPointerDown = false;
        });

        this.canvas.addEventListener('touchstart', (e) => {
            if (this.isAnyModalOpen()) return;
            if (this.isCompleted) {
                document.getElementById('stats-modal')?.classList.add('active');
                return;
            }
            isPointerDown = true;
            handlePointer(e);
            e.preventDefault();
        }, { passive: false });

        window.addEventListener('touchmove', (e) => {
            if (isPointerDown) {
                e.preventDefault();
                handlePointer(e);
            }
        }, { passive: false });

        window.addEventListener('touchend', () => {
            isPointerDown = false;
        });

        // Continuous key rotation & hotkeys respecting custom Solo controls and open modals (AST-C7, AST-L2)
        window.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
            if (this.isAnyModalOpen()) return;

            const leftKey = (this.controlsSolo && this.controlsSolo.rotateLeft) || 'ArrowLeft';
            const rightKey = (this.controlsSolo && this.controlsSolo.rotateRight) || 'ArrowRight';
            const fireKey = (this.controlsSolo && this.controlsSolo.fire) || 'Space';

            if (e.code === leftKey || e.code === 'ArrowLeft' || e.code === 'KeyA') {
                this.keys.left = true;
            } else if (e.code === rightKey || e.code === 'ArrowRight' || e.code === 'KeyD') {
                this.keys.right = true;
            } else if (e.code === 'KeyT') {
                this.testFire();
            } else if (e.code === fireKey || e.code === 'Space') {
                const banner = document.getElementById('round-result-banner');
                if (banner && banner.classList.contains('visible')) return;
                e.preventDefault();
                if (this.isCompleted) {
                    document.getElementById('stats-modal')?.classList.add('active');
                    return;
                }
                if (this.state === 'AIMING' || this.state === 'PREVIEW') {
                    this.fireInterceptShot();
                }
            } else if (e.code === 'KeyR') {
                this.playClip();
            }
        });

        window.addEventListener('keyup', (e) => {
            const leftKey = (this.controlsSolo && this.controlsSolo.rotateLeft) || 'ArrowLeft';
            const rightKey = (this.controlsSolo && this.controlsSolo.rotateRight) || 'ArrowRight';
            if (e.code === leftKey || e.code === 'ArrowLeft' || e.code === 'KeyA') {
                this.keys.left = false;
            } else if (e.code === rightKey || e.code === 'ArrowRight' || e.code === 'KeyD') {
                this.keys.right = false;
            }
        });

        // Bind on-screen tactile buttons
        const btnLeft = document.getElementById('btnLeft');
        const btnRight = document.getElementById('btnRight');
        const btnFire = document.getElementById('btnFire');
        const replayBtn = document.getElementById('replay-btn');
        const testFireBtn = document.getElementById('test-fire-btn');

        if (btnLeft) {
            const startL = (e) => { e.preventDefault(); this.keys.left = true; btnLeft.classList.add('pressed'); };
            const stopL = (e) => { e.preventDefault(); this.keys.left = false; btnLeft.classList.remove('pressed'); };
            btnLeft.addEventListener('mousedown', startL);
            btnLeft.addEventListener('mouseup', stopL);
            btnLeft.addEventListener('mouseleave', stopL);
            btnLeft.addEventListener('touchstart', startL, { passive: false });
            btnLeft.addEventListener('touchend', stopL, { passive: false });
        }

        if (btnRight) {
            const startR = (e) => { e.preventDefault(); this.keys.right = true; btnRight.classList.add('pressed'); };
            const stopR = (e) => { e.preventDefault(); this.keys.right = false; btnRight.classList.remove('pressed'); };
            btnRight.addEventListener('mousedown', startR);
            btnRight.addEventListener('mouseup', stopR);
            btnRight.addEventListener('mouseleave', stopR);
            btnRight.addEventListener('touchstart', startR, { passive: false });
            btnRight.addEventListener('touchend', stopR, { passive: false });
        }

        if (btnFire) {
            btnFire.addEventListener('click', () => {
                if (this.isCompleted) {
                    document.getElementById('stats-modal')?.classList.add('active');
                    return;
                }
                if (this.state === 'AIMING' || this.state === 'PREVIEW') {
                    this.fireInterceptShot();
                }
            });
            btnFire.addEventListener('touchstart', (e) => {
                e.preventDefault();
                btnFire.classList.add('pressed');
                if (this.isCompleted) {
                    document.getElementById('stats-modal')?.classList.add('active');
                    return;
                }
                if (this.state === 'AIMING' || this.state === 'PREVIEW') {
                    this.fireInterceptShot();
                }
            }, { passive: false });
            btnFire.addEventListener('touchend', (e) => {
                e.preventDefault();
                btnFire.classList.remove('pressed');
            }, { passive: false });
        }

        if (replayBtn) {
            replayBtn.addEventListener('click', () => {
                replayBtn.blur();
                this.playClip();
            });
        }

        if (testFireBtn) {
            testFireBtn.addEventListener('click', () => {
                testFireBtn.blur();
                this.testFire();
            });
        }

        document.querySelectorAll('.finetune-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                btn.blur();
                const step = parseFloat(btn.dataset.step || '0');
                this.adjustAngle(step);
            });
        });
    }

    updateAimUI() {
        if (!this.ship) return;
        const deg = ((this.ship.angle % 360) + 360) % 360;
        const degElem = document.getElementById('telemetry-angle-val');
        if (degElem) {
            degElem.textContent = `${deg.toFixed(1)}°`;
        }
    }

    loop(timestamp) {
        const dt = Math.min(0.05, Math.max(0.001, (timestamp - this.lastTime) / 1000));
        this.lastTime = timestamp;

        this.update(dt);
        this.render();

        this.animId = requestAnimationFrame(this.loop);
    }

    update(dt) {
        const dtSteps = dt * 60; // Normalized 60Hz frame steps (AST-M6)

        // Starfield gentle parallax update
        if (this.starfield && typeof this.starfield.update === 'function') {
            this.starfield.update(0.25 * dtSteps, 0);
        }

        // Screen shake decay
        if (this.screenShake > 0) {
            this.screenShake *= Math.pow(0.9, dtSteps);
            if (this.screenShake < 0.5) this.screenShake = 0;
        }

        // Continuous keyboard rotation scaled by dtSteps
        if (this.ship && (this.state === 'AIMING' || this.state === 'PREVIEW')) {
            if (this.keys.left) {
                this.ship.angle = (((this.ship.angle - 4.5 * dtSteps) % 360) + 360) % 360;
                this.ship.rotation = this.ship.angle;
                this.updateAimUI();
            }
            if (this.keys.right) {
                this.ship.angle = (this.ship.angle + 4.5 * dtSteps) % 360;
                this.ship.rotation = this.ship.angle;
                this.updateAimUI();
            }
        }

        // Particle system update from game.js
        if (this.particles && typeof this.particles.update === 'function') {
            this.particles.update();
        }

        // Test tracer bullets update
        for (let i = this.testBullets.length - 1; i >= 0; i--) {
            const b = this.testBullets[i];
            if (typeof b.update === 'function') {
                b.update(this.width, this.height, false, dtSteps);
            } else {
                b.x += b.dx * dtSteps;
                b.y += b.dy * dtSteps;
            }
            if (b.hit || b.x < -40 || b.x > this.width + 40 || b.y < -40 || b.y > this.height + 40) {
                this.testBullets.splice(i, 1);
            }
        }

        // Time-parameterized clip preview playback: P_r(t) = P_{r,0} + v_r * clipFrame (AST-M6)
        if (this.state === 'PREVIEW' && this.rock && this.rockInitialState) {
            this.clipFrame += dtSteps;
            if (this.clipFrame >= this.clipDurationFrames) {
                if (this.loopClip) {
                    this.playClip(true);
                } else {
                    this.stopClipAtEnd();
                }
                return;
            }
            this.rock.x = this.rockInitialState.x + this.rockInitialState.dx * this.clipFrame;
            this.rock.y = this.rockInitialState.y + this.rockInitialState.dy * this.clipFrame;
            this.rock.rotation = this.rockInitialState.rotation + this.rockInitialState.rotSpeed * this.clipFrame;
            this.updateCameraZoom(dtSteps);
            return;
        }

        // Intercept shot execution with continuous relative-frame swept collision & off-screen CPA tracking (AST-C1, AST-M6)
        if (this.state === 'FIRING' && this.interceptBullet && this.rock) {
            const b = this.interceptBullet;
            this.firingElapsedFrames += dtSteps;

            // Advance bullet with ignoreBounds = true so off-screen intercepts are never prematurely culled!
            if (typeof b.update === 'function') {
                b.update(this.width, this.height, true, dtSteps);
            } else {
                b.x += b.dx * dtSteps;
                b.y += b.dy * dtSteps;
            }

            // Advance rock in lockstep
            this.rock.x += this.rock.dx * dtSteps;
            this.rock.y += this.rock.dy * dtSteps;
            this.rock.rotation += this.rock.rotSpeed * dtSteps;

            // Continuous relative-frame swept surface distance & collision check from game.js
            let surfaceDist;
            if (typeof this.rock.getSweptSurfaceDistance === 'function') {
                surfaceDist = this.rock.getSweptSurfaceDistance(b, dtSteps);
            } else {
                surfaceDist = Math.max(0, Math.hypot(b.x - this.rock.x, b.y - this.rock.y) - this.rock.radius);
            }

            const centerDist = Math.hypot(b.x - this.rock.x, b.y - this.rock.y);
            if (surfaceDist < this.minSurfaceDistance) {
                this.minSurfaceDistance = surfaceDist;
                this.closestDistance = centerDist;
            }

            const hit = (surfaceDist <= 0) || (typeof this.rock.containsBullet === 'function' && this.rock.containsBullet(b, dtSteps));
            if (hit) {
                this.directHit = true;
                this.minSurfaceDistance = 0;
                this.screenShake = 18;
                this.lastImpactPos = { x: b.x, y: b.y };
                this.updateCameraZoom(dtSteps);
                this.resolveRound(true);
                return;
            }

            // Evaluate closed-form relative-frame Closest Point of Approach (t_CPA, d_CPA)
            // Keep tracking even off-screen while t_CPA > 0 and within mathematical/zoom bounds
            const R = this.rock.radius || 25;
            const relX = b.x - this.rock.x;
            const relY = b.y - this.rock.y;
            const relVx = b.dx - this.rock.dx;
            const relVy = b.dy - this.rock.dy;
            const cpa = this.core.computeCPA
                ? this.core.computeCPA(relX, relY, relVx, relVy)
                : { tCPA: 0, dCPA: centerDist, isReceding: true };

            const margin = 80;
            const isBulletOffScreen = !this.isInsideCanonicalBounds(b.x, b.y, margin);
            const isRockOffScreen = !this.isInsideCanonicalBounds(this.rock.x, this.rock.y, R);
            const hasPassedCPA = (cpa.tCPA <= 0 || cpa.isReceding);
            const isBeyondMaxZoom = !this.isInsideZoomedBounds(this.rock.x, this.rock.y, MIN_CAMERA_ZOOM, -R);

            if ((hasPassedCPA && (isBulletOffScreen || isRockOffScreen)) ||
                isBeyondMaxZoom ||
                this.firingElapsedFrames >= 240) {
                this.updateCameraZoom(dtSteps);
                this.resolveRound(false);
                return;
            }
        }

        this.updateCameraZoom(dtSteps);
    }

    resolveRound(isDirectHit) {
        this.state = 'RESOLVED';

        const R = this.rock ? this.rock.radius : 25;
        let score = 0;

        if (isDirectHit) {
            score = 100;
            if (this.rock) this.rock.popped = true;
            if (this.soundFx && typeof this.soundFx.playExplosion === 'function') {
                this.soundFx.playExplosion(false);
            }
            if (this.particles && typeof this.particles.addExplosion === 'function') {
                const ix = this.interceptBullet.x;
                const iy = this.interceptBullet.y;
                this.particles.addExplosion(ix, iy, '#facc15', 35);
            }
            const wasOffScreen = (
                this.interceptBullet.x < 0 || this.interceptBullet.x > this.width ||
                this.interceptBullet.y < 0 || this.interceptBullet.y > this.height
            );
            this.resultTelemetry = {
                score: 100,
                isHit: true,
                message: "🎯 DIRECT HIT! (100 PTS)",
                subtext: wasOffScreen
                    ? "Bullseye! Confirmed long-range off-screen ballistic intercept."
                    : "Perfect ballistic lead solution."
            };
        } else {
            // Closed-form quadratic ballistic intercept solution from muzzle at t = 1.0s (AST-C2)
            const muzzleOffset = (this.ship.height || 52) * 0.55;
            const endState = this.rockClipEndState || this.rock;
            const sol = (this.core.solveBallisticIntercept && endState)
                ? this.core.solveBallisticIntercept(
                    this.ship.x,
                    this.ship.y,
                    endState.x,
                    endState.y,
                    endState.dx || 0,
                    endState.dy || 0,
                    this.currentBulletSpeed || 14.0,
                    muzzleOffset,
                    0,
                    0
                )
                : null;

            let optimalDeg;
            if (sol && typeof sol.angleDeg === 'number') {
                optimalDeg = sol.angleDeg;
            } else if (sol && typeof sol.headingDeg === 'number') {
                optimalDeg = sol.headingDeg;
            } else {
                const optimalRad = Math.atan2(this.rock.y - this.ship.y, this.rock.x - this.ship.x);
                optimalDeg = ((optimalRad * 180 / Math.PI) + 90 + 360) % 360;
            }

            // Section 9.5: Compute exact valid hit-angle window [minDeg, maxDeg] & closer-endpoint error
            const hitWindow = this.computeHitAngleWindow(optimalDeg, muzzleOffset);
            const signedFromCenter = ((this.ship.angle - optimalDeg + 540) % 360) - 180;
            let edgeErrorDeg;
            if (signedFromCenter >= 0) {
                edgeErrorDeg = Math.max(0.1, signedFromCenter - hitWindow.halfWidthCW);
            } else {
                edgeErrorDeg = Math.max(0.1, -signedFromCenter - hitWindow.halfWidthCCW);
            }
            const dirHint = signedFromCenter >= 0 ? ' CW' : ' CCW';

            // Section 9.3: Screen-size- & range-agnostic smooth angular scoring with hit-window steepness p(W)
            const maxAngleErr = (this.challenge && typeof this.challenge.maxScoringAngleErrorDeg === 'number')
                ? this.challenge.maxScoringAngleErrorDeg
                : 30;
            const baseAngleExp = (this.challenge && typeof this.challenge.angleScoreExponent === 'number')
                ? this.challenge.angleScoreExponent
                : 2.0;
            const windowAlpha = (this.challenge && typeof this.challenge.angleWindowAlpha === 'number')
                ? this.challenge.angleWindowAlpha
                : 0.30;
            const hitWindowWidthDeg = Math.max(0.5, (hitWindow.halfWidthCCW || 0) + (hitWindow.halfWidthCW || 0));
            const effectiveExp = Math.max(1.25, Math.min(3.2, baseAngleExp * Math.pow(hitWindowWidthDeg / 8.0, windowAlpha)));

            if (edgeErrorDeg < maxAngleErr) {
                score = Math.max(1, Math.min(99, Math.round(100 * Math.pow(1 - edgeErrorDeg / maxAngleErr, effectiveExp))));
            } else {
                score = 0;
            }

            this.resultTelemetry = {
                score,
                isHit: false,
                message: score >= 75 ? "⚡ GRAZING NEAR-MISS!" : score >= 40 ? "⚠️ CLOSE SHAVE" : score > 0 ? "⚠️ NEAR MISS" : "❌ BALLISTIC DEFLECTION",
                subtext: `Missed edge by ${edgeErrorDeg.toFixed(1)}°${dirHint} (Hit window: ${hitWindow.minDeg.toFixed(1)}°–${hitWindow.maxDeg.toFixed(1)}° | Center: ${optimalDeg.toFixed(1)}°)`
            };
        }

        this.roundScore = score;
        if (this.onRoundComplete) {
            this.onRoundComplete(this.roundScore, this.resultTelemetry);
        }
    }

    /**
     * Section 9.5: Compute exact valid collision angle interval [minDeg, maxDeg] around optimalDeg
     * via fast bounded binary search using the exact rotating-polygon swept check (< 0.2 ms).
     */
    computeHitAngleWindow(optimalDeg, muzzleOffset) {
        const norm360 = (a) => ((a % 360) + 360) % 360;
        const endState = this.rockClipEndState || this.rock;
        const vB = this.currentBulletSpeed || 17.5;
        const bRadius = (this.interceptBullet && (this.interceptBullet.collisionRadius || this.interceptBullet.radius))
            ? (this.interceptBullet.collisionRadius || this.interceptBullet.radius)
            : 7.92;
        const boundR = (this.rock && (this.rock.boundingRadius || this.rock.radius)) || 28;

        const fallbackHalf = (() => {
            if (!endState || !this.ship) return 2.5;
            const d = Math.max(boundR + bRadius + 1, Math.hypot(endState.x - this.ship.x, endState.y - this.ship.y));
            return (Math.asin(Math.min(0.95, ((this.rock ? this.rock.radius : 25) + bRadius) / d)) * 180) / Math.PI;
        })();

        if (!endState || !this.rock || !this.ship || typeof this.rock.getTransformedPoints !== 'function' || !this.core.segToSegDistSq) {
            return {
                minDeg: norm360(optimalDeg - fallbackHalf),
                maxDeg: norm360(optimalDeg + fallbackHalf),
                halfWidthCCW: fallbackHalf,
                halfWidthCW: fallbackHalf
            };
        }

        const segToSegDistSq = this.core.segToSegDistSq;
        const rock = this.rock;
        const shipX = this.ship.x;
        const shipY = this.ship.y;

        const doesAngleHit = (angleDeg) => {
            const rad = ((angleDeg - 90) * Math.PI) / 180;
            const cosA = Math.cos(rad);
            const sinA = Math.sin(rad);
            const bx0 = shipX + cosA * muzzleOffset;
            const by0 = shipY + sinA * muzzleOffset;
            const bvx = cosA * vB;
            const bvy = sinA * vB;

            const rx0 = bx0 - endState.x;
            const ry0 = by0 - endState.y;
            const rvx = bvx - (endState.dx || 0);
            const rvy = bvy - (endState.dy || 0);
            const vRelSq = rvx * rvx + rvy * rvy;
            if (vRelSq < 1e-8) return false;

            const tCPA = Math.max(0, -(rx0 * rvx + ry0 * rvy) / vRelSq);
            if (tCPA > 240) return false;
            const dCPA = Math.hypot(rx0 + rvx * tCPA, ry0 + rvy * tCPA);
            if (dCPA > boundR + bRadius + 4) return false;

            // Test swept sub-segments around tCPA against exact rotating polygon
            const tSpan = Math.min(25, (boundR + bRadius + 8) / Math.sqrt(vRelSq) + 1.5);
            const tStart = Math.max(0, tCPA - tSpan);
            const tEnd = Math.min(240, tCPA + tSpan);
            const step = 0.5;

            for (let t = tStart; t < tEnd; t += step) {
                const tNext = Math.min(tEnd, t + step);
                const tMid = (t + tNext) * 0.5;
                const p0x = bx0 + bvx * t;
                const p0y = by0 + bvy * t;
                const p1x = bx0 + bvx * tNext;
                const p1y = by0 + bvy * tNext;
                const rx = endState.x + (endState.dx || 0) * tMid;
                const ry = endState.y + (endState.dy || 0) * tMid;
                const rot = (endState.rotation || 0) + (endState.rotSpeed || 0) * tMid;

                if (
                    rock.containsPoint(p0x, p0y, rot, rx, ry) ||
                    rock.containsPoint(p1x, p1y, rot, rx, ry)
                ) {
                    return true;
                }

                // Shift segment into rock's mid-step rest frame
                const relShiftX = (endState.dx || 0) * (tNext - t) * 0.5;
                const relShiftY = (endState.dy || 0) * (tNext - t) * 0.5;
                const q0x = p0x + relShiftX;
                const q0y = p0y + relShiftY;
                const q1x = p1x - relShiftX;
                const q1y = p1y - relShiftY;

                const pts = rock.getTransformedPoints(rot, rx, ry);
                for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                    if (segToSegDistSq(q0x, q0y, q1x, q1y, pts[j].x, pts[j].y, pts[i].x, pts[i].y) <= bRadius * bRadius) {
                        return true;
                    }
                }
            }
            return false;
        };

        if (!doesAngleHit(optimalDeg)) {
            return {
                minDeg: norm360(optimalDeg - fallbackHalf),
                maxDeg: norm360(optimalDeg + fallbackHalf),
                halfWidthCCW: fallbackHalf,
                halfWidthCW: fallbackHalf
            };
        }

        const findEdgeOffset = (dir) => {
            let lo = 0;
            let hi = Math.max(0.5, fallbackHalf * 0.5);
            while (hi < 35 && doesAngleHit(optimalDeg + dir * hi)) {
                lo = hi;
                hi *= 1.6;
            }
            if (hi >= 35 && doesAngleHit(optimalDeg + dir * 35)) return 35;
            for (let iter = 0; iter < 10; iter++) {
                const mid = (lo + hi) * 0.5;
                if (doesAngleHit(optimalDeg + dir * mid)) {
                    lo = mid;
                } else {
                    hi = mid;
                }
            }
            return lo;
        };

        const halfWidthCCW = findEdgeOffset(-1);
        const halfWidthCW = findEdgeOffset(1);

        return {
            minDeg: norm360(optimalDeg - halfWidthCCW),
            maxDeg: norm360(optimalDeg + halfWidthCW),
            halfWidthCCW,
            halfWidthCW
        };
    }

    render() {
        const ctx = this.ctx;
        const screenW = this.canvas.width;
        const screenH = this.canvas.height;
        const dpr = this.canvas._dpr || 1;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.save();

        // Fill outer letterbox/pillarbox backdrop
        ctx.fillStyle = '#030712';
        ctx.fillRect(0, 0, screenW, screenH);

        // Apply uniform aspect-fit transform for the canonical 1600x900 arena
        ctx.translate(this.viewOffsetX, this.viewOffsetY);
        ctx.scale(this.viewScale, this.viewScale);

        // Screen shake effect on impact
        if (this.screenShake > 0) {
            const sx = (Math.random() - 0.5) * this.screenShake;
            const sy = (Math.random() - 0.5) * this.screenShake;
            ctx.translate(sx, sy);
        }

        // 1. Authentic deep space starfield from game.js (drawn at base scale so it fills viewport seamlessly)
        if (this.starfield && typeof this.starfield.draw === 'function') {
            this.starfield.draw(ctx, this.showStars);
        } else {
            ctx.fillStyle = '#030712';
            ctx.fillRect(0, 0, this.width, this.height);
        }

        // Apply dynamic camera zoom-out around arena center for off-screen cases
        ctx.save();
        if (this.cameraZoom < 0.999) {
            const cx = this.width * 0.5;
            const cy = this.height * 0.5;
            ctx.translate(cx, cy);
            ctx.scale(this.cameraZoom, this.cameraZoom);
            ctx.translate(-cx, -cy);

            // Subtle canonical arena boundary frame when zoomed out
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
            ctx.lineWidth = 2 / this.cameraZoom;
            ctx.setLineDash([12, 10]);
            ctx.strokeRect(0, 0, this.width, this.height);
            ctx.restore();
        }

        // 2. Asteroid (using authentic rock.draw from game.js) + off-screen reticle only if beyond zoomed view
        if (this.rock && !this.rock.popped) {
            if (typeof this.rock.draw === 'function') {
                this.rock.draw(ctx);
            }
            if (!this.isInsideZoomedBounds(this.rock.x, this.rock.y, this.cameraZoom)) {
                this.renderOffScreenIndicator(ctx, this.rock.x, this.rock.y, '#38bdf8', 'ASTEROID');
            }
        }

        // 3. Particle explosions from game.js
        if (this.particles && typeof this.particles.draw === 'function') {
            this.particles.draw(ctx);
        }

        // 4. Tracer bullets (from test fire)
        for (const b of this.testBullets) {
            if (typeof b.draw === 'function') {
                b.draw(ctx);
            }
        }

        // 5. Intercept bullet
        if (this.interceptBullet && !this.interceptBullet.hit) {
            if (typeof this.interceptBullet.draw === 'function') {
                this.interceptBullet.draw(ctx);
            }
        }

        // 6. Authentic Spaceship sprite from game.js + under-ship muzzle velocity badge (Section 9.1)
        if (this.ship && typeof this.ship.draw === 'function') {
            this.ship.draw(ctx);
            if (!this.isCompleted) {
                this.renderShipVelocityBadge(ctx);
            }
        }

        ctx.restore();

        // 7. Clip reconnaissance progress bar
        if (this.state === 'PREVIEW') {
            this.renderClipOverlay(ctx, this.width, this.height);
        }

        // 8. Completed mission overlay indicator
        if (this.isCompleted) {
            this.renderCompletedOverlay(ctx, this.width, this.height);
        }

        ctx.restore();
    }

    renderShipVelocityBadge(ctx) {
        if (!this.ship) return;
        const factor = (typeof this.currentBulletSpeedFactor === 'number' && this.currentBulletSpeedFactor > 0)
            ? this.currentBulletSpeedFactor
            : 1.0;

        let accentColor = '#38bdf8';
        let borderColor = 'rgba(56, 189, 248, 0.7)';
        if (factor < 0.80) {
            accentColor = '#fbbf24';
            borderColor = 'rgba(251, 191, 36, 0.75)';
        } else if (factor > 1.08) {
            accentColor = '#34d399';
            borderColor = 'rgba(52, 211, 153, 0.75)';
        }

        const label = `VEL ${factor.toFixed(2)}×`;
        const shipHalfH = (this.ship.height || 60) * 0.72;
        const padY = 22;
        let badgeY = this.ship.y + shipHalfH + padY;
        if (badgeY > this.height - 44) {
            badgeY = this.ship.y - shipHalfH - padY;
        }
        const badgeX = Math.max(85, Math.min(this.width - 85, this.ship.x));

        ctx.save();
        ctx.font = '800 19px "Share Tech Mono", monospace';
        const textW = ctx.measureText(label).width;
        const pillW = textW + 26;
        const pillH = 34;
        const left = badgeX - pillW * 0.5;
        const top = badgeY - pillH * 0.5;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 2;
        if (typeof ctx.roundRect === 'function') {
            ctx.beginPath();
            ctx.roundRect(left, top, pillW, pillH, 8);
            ctx.fill();
            ctx.stroke();
        } else {
            ctx.fillRect(left, top, pillW, pillH);
            ctx.strokeRect(left, top, pillW, pillH);
        }

        ctx.fillStyle = accentColor;
        ctx.shadowColor = accentColor;
        ctx.shadowBlur = 6;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, badgeX, badgeY + 0.5);
        ctx.restore();
    }

    renderCompletedOverlay(ctx, W, H) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const cx = W / 2;
        const cy = H * 0.45;

        // Subtle glowing backdrop card
        const cardW = Math.min(360, W * 0.85);
        const cardH = 64;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1;
        if (typeof ctx.roundRect === 'function') {
            ctx.beginPath();
            ctx.roundRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 8);
            ctx.fill();
            ctx.stroke();
        } else {
            ctx.fillRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH);
            ctx.strokeRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH);
        }

        ctx.font = '800 13px "Orbitron", -apple-system, sans-serif';
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = 'rgba(56, 189, 248, 0.6)';
        ctx.shadowBlur = 8;
        ctx.fillText('MISSION COMPLETE', cx, cy - 10);

        ctx.shadowBlur = 0;
        ctx.font = '600 11px "Share Tech Mono", monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('CLICK ARENA OR STATS TO VIEW INTEL', cx, cy + 12);

        ctx.restore();
    }

    renderOffScreenIndicator(ctx, targetX, targetY, color, label) {
        const margin = 36;
        const cx = Math.max(margin, Math.min(this.width - margin, targetX));
        const cy = Math.max(margin, Math.min(this.height - margin, targetY));
        const angle = Math.atan2(targetY - cy, targetX - cx);
        const distMeters = Math.round(Math.hypot(targetX - cx, targetY - cy) / 10);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);

        ctx.strokeStyle = color;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-10, -9);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-10, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.font = '700 11px "Share Tech Mono", monospace';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.fillText(`${label} (+${distMeters}m)`, cx, cy + (cy > this.height * 0.5 ? -16 : 22));
        ctx.restore();
    }

    renderClipOverlay(ctx, W, H) {
        ctx.save();
        const progress = Math.min(1.0, this.clipFrame / this.clipDurationFrames);
        const barW = Math.min(480, W * 0.6);
        const barH = 5;
        const barX = (W - barW) / 2;
        const barY = 78;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);

        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
        ctx.fillRect(barX, barY, barW * progress, barH);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px "Share Tech Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`RECON PREVIEW: ${(progress * 1.0).toFixed(2)}s / 1.00s`, W / 2, barY + 18);
        ctx.restore();
    }
}
