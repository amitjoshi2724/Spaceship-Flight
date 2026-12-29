/**
 * ==============================================================================
 * SPACESHIP FLIGHT - MODERN HTML5 / CANVAS GAME ENGINE
 * Original 2016 Game by Amit Joshi (@amitjoshi2724)
 * Ported & Modernized in 2026 for Browser & GitHub Pages Playability
 * ==============================================================================
 */

(() => {
  'use strict';

  // ============================================================================
  // AUDIO SYNTHESIZER (Web Audio API - Pure procedural, zero external files)
  // ============================================================================
  class SoundFX {
    constructor() {
      this.enabled = false; // Defaulted to off as requested
      this.ctx = null;
      this.thrustOsc = null;
      this.thrustGain = null;
      this.isThrustingSound = false;
      this._boundLifecycle = false;
      this._bindAudioLifecycle();
    }

    _bindAudioLifecycle() {
      if (this._boundLifecycle || typeof window === 'undefined') return;
      this._boundLifecycle = true;
      const unlock = () => {
        if (this.enabled) {
          this.init();
          this.resume();
        }
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && this.enabled) {
          this.resume();
        } else if (document.visibilityState === 'hidden') {
          this.stopThrust(true);
        }
      });
    }

    init() {
      if (this.ctx) return;
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          this.ctx = new AudioContext();
        }
      } catch (e) {
        console.warn('Web Audio API not supported', e);
      }
    }

    resume() {
      if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
        this.ctx.resume().catch(() => {});
      }
    }

    playLaser() {
      if (!this.enabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.15);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.15);
    }

    playEmptyBattery() {
      if (!this.enabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.linearRampToValueAtTime(80, now + 0.08);

        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.08);
      } catch (e) { }
    }

    playPauseAlert(isRemote = false) {
      if (!this.enabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        if (isRemote) {
          // Subtle two-tone beacon chime for remote pause: 520Hz -> 440Hz
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.setValueAtTime(440, now + 0.1);
        } else {
          // Cheerful ascending unpause tone: 440Hz -> 587Hz
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.setValueAtTime(587, now + 0.1);
        }

        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.24);
      } catch (e) { }
    }

    playShieldSound() {
      if (!this.enabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.25);
        osc.frequency.linearRampToValueAtTime(330, now + 0.45);

        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.25, now + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.45);
      } catch (e) { }
    }

    startThrust() {
      if (!this.enabled || this.isThrustingSound) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        this.thrustOsc = this.ctx.createOscillator();
        this.thrustGain = this.ctx.createGain();

        this.thrustOsc.type = 'triangle';
        this.thrustOsc.frequency.setValueAtTime(65, now);

        this.thrustGain.gain.setValueAtTime(0.01, now);
        this.thrustGain.gain.linearRampToValueAtTime(0.12, now + 0.1);

        this.thrustOsc.connect(this.thrustGain);
        this.thrustGain.connect(this.ctx.destination);

        this.thrustOsc.start(now);
        this.isThrustingSound = true;
      } catch (e) { }
    }

    stopThrust(immediate = false) {
      if (!this.ctx) {
        this.isThrustingSound = false;
        return;
      }
      try {
        const now = this.ctx.currentTime;
        if (this.thrustGain) {
          if (immediate) {
            this.thrustGain.gain.cancelScheduledValues(now);
            this.thrustGain.gain.setValueAtTime(0.0001, now);
          } else {
            this.thrustGain.gain.linearRampToValueAtTime(0.001, now + 0.1);
          }
        }
        if (this.thrustOsc) {
          try {
            this.thrustOsc.stop(immediate ? now : now + 0.1);
          } catch (_) { }
        }
      } catch (e) { }
      this.thrustOsc = null;
      this.thrustGain = null;
      this.isThrustingSound = false;
    }

    playExplosion(isShip = false) {
      if (!this.enabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const duration = isShip ? 0.6 : 0.35;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isShip ? 400 : 700, now);
        filter.frequency.linearRampToValueAtTime(80, now + duration);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(isShip ? 0.4 : 0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        noise.start(now);
      } catch (e) { }
    }

    playRockExplosion() {
      this.playExplosion(false);
    }

    playGameOver() {
      if (!this.enabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const notes = [330, 293, 261, 196];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.18);

        gain.gain.setValueAtTime(0.2, now + idx * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.18 + 0.22);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + idx * 0.18);
        osc.stop(now + idx * 0.18 + 0.22);
      });
    }

    playUFOWarning() {
      if (!this.enabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.6);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(8, now); // 8Hz vibrato
        lfoGain.gain.setValueAtTime(45, now);
        lfo.connect(osc.frequency);

        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.65);
        lfo.stop(now + 0.65);
      } catch (e) { }
    }

    playUFOLaser() {
      if (!this.enabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.15);

        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.15);
      } catch (e) { }
    }

    playUFOExplosion() {
      if (!this.enabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const duration = 0.55;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(600, now);
        filter.frequency.exponentialRampToValueAtTime(90, now + duration);
        filter.Q.setValueAtTime(2.5, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        noise.start(now);

        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.3);
        oscGain.gain.setValueAtTime(0.12, now);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(oscGain);
        oscGain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      } catch (e) { }
    }

    playCountdownTick(isFinal = false) {
      if (!this.enabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = isFinal ? 'triangle' : 'sine';
        const freq = isFinal ? 1200 : 700;
        osc.frequency.setValueAtTime(freq, now);
        if (isFinal) {
          osc.frequency.exponentialRampToValueAtTime(1600, now + 0.3);
        }

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (isFinal ? 0.35 : 0.15));

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + (isFinal ? 0.35 : 0.15));
      } catch (_) { }
    }

    playReadyToggle(isReady) {
      if (!this.enabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        if (isReady) {
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.setValueAtTime(659.25, now + 0.08);
          osc.frequency.setValueAtTime(783.99, now + 0.16);
        } else {
          osc.frequency.setValueAtTime(659.25, now);
          osc.frequency.setValueAtTime(440, now + 0.1);
        }

        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (isReady ? 0.28 : 0.2));

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + (isReady ? 0.28 : 0.2));
      } catch (_) { }
    }
  }

  // ============================================================================
  // STARFIELD BACKGROUND
  // ============================================================================
  class Starfield {
    constructor(canvas) {
      this.canvas = canvas;
      this.stars = [];
      this.init();
    }

    init() {
      this.stars = [];
      const count = Math.floor((this.canvas.width * this.canvas.height) / 8000);
      for (let i = 0; i < Math.max(80, count); i++) {
        this.stars.push({
          x: Math.random() * this.canvas.width,
          y: Math.random() * this.canvas.height,
          size: Math.random() < 0.7 ? 1 : Math.random() < 0.9 ? 1.8 : 2.5,
          speed: 0.1 + Math.random() * 0.35,
          alpha: 0.3 + Math.random() * 0.7,
          twinkleSpeed: 0.02 + Math.random() * 0.04
        });
      }
    }

    resize() {
      this.init();
    }

    update(shipDx, shipDy) {
      for (const star of this.stars) {
        star.x -= shipDx * star.speed * 0.2;
        star.y -= shipDy * star.speed * 0.2;

        if (star.x < 0) star.x = this.canvas.width;
        if (star.x > this.canvas.width) star.x = 0;
        if (star.y < 0) star.y = this.canvas.height;
        if (star.y > this.canvas.height) star.y = 0;

        star.alpha += star.twinkleSpeed;
        if (star.alpha > 1 || star.alpha < 0.2) {
          star.twinkleSpeed = -star.twinkleSpeed;
        }
      }
    }

    draw(ctx, showStars = true) {
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      if (!showStars) return;

      for (const star of this.stars) {
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.1, Math.min(1, star.alpha))})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ============================================================================
  // PARTICLE SYSTEM (Thruster fire & explosions)
  // Scaled dynamically by screen metrics so mobile explosions and thrusters
  // stay proportional and tight rather than sprawling across the entire display
  // ============================================================================
  class ParticleSystem {
    constructor(canvas = null) {
      this.canvas = canvas;
      this.particles = [];
      this.customReferenceDimension = null;
      this.suppress = false;
    }

    getScreenScale() {
      if (this.customReferenceDimension) {
        const { height } = this.customReferenceDimension;
        return Math.max(0.25, Math.min(1.2, (height || 720) / 720));
      }
      if (!this.canvas) return 1.0;
      const arenaH = this.canvas.height || 720;
      return Math.max(0.25, Math.min(1.2, arenaH / 720));
    }

    addExhaust(x, y, angle, shipDx = 0, shipDy = 0) {
      if (this.suppress) return;
      const scale = this.getScreenScale();
      const rad = ((angle + 90) * Math.PI) / 180;
      const spread = (Math.random() - 0.5) * 0.5;
      const speed = (2.2 + Math.random() * 2.2) * scale;

      this.particles.push({
        x: x + (Math.random() - 0.5) * (6 * scale),
        y: y + (Math.random() - 0.5) * (6 * scale),
        dx: Math.cos(rad + spread) * speed + shipDx * 0.35,
        dy: Math.sin(rad + spread) * speed + shipDy * 0.35,
        size: Math.max(1.0, (2.8 + Math.random() * 2.4) * scale),
        color: Math.random() > 0.4 ? '#f97316' : '#facc15',
        life: 1.0,
        decay: 0.05 + Math.random() * 0.04
      });
    }

    addExplosion(x, y, color = '#facc15', count = 22, blastRadius = null) {
      if (this.suppress) return;
      const scale = this.getScreenScale();
      const speedScale = blastRadius ? Math.min(scale, Math.max(0.2, (blastRadius / 25) * scale)) : scale;
      const baseCount = Math.max(8, Math.round(count * Math.min(1.0, scale + 0.25)));

      for (let i = 0; i < baseCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.0 + Math.random() * 3.8) * speedScale;
        this.particles.push({
          x,
          y,
          dx: Math.cos(angle) * speed,
          dy: Math.sin(angle) * speed,
          size: Math.max(0.8, (1.8 + Math.random() * 2.8) * scale),
          color: i % 2 === 0 ? color : '#f87171',
          life: 1.0,
          decay: 0.03 + Math.random() * 0.035
        });
      }
    }

    update() {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.dx;
        p.y += p.dy;
        p.life -= p.decay;
        p.size *= 0.96;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
    }

    draw(ctx) {
      ctx.save();
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, p.size), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    clear() {
      this.particles = [];
    }
  }

  // ============================================================================
  // RESPONSIVE SCREEN METRIC, HIGH-DPI CANVAS & CLOSED-FORM KINEMATICS HELPERS
  // Dynamically scales physical and visual dimensions across phones, tablets, and 4K displays
  // ============================================================================
  function getScreenScale(canvas) {
    if (!canvas) return 1.0;
    const baseDimension = Math.min(canvas.width, Math.max(450, canvas.height * 1.6));
    return Math.max(0.6, Math.min(2.0, baseDimension / 1000));
  }

  function setCanvasLogicalSize(canvas, ctx, logicalW, logicalH) {
    if (!canvas) return 1;
    const w = Math.max(1, Math.floor(logicalW));
    const h = Math.max(1, Math.floor(logicalH));
    canvas.width = w;
    canvas.height = h;
    canvas._logicalWidth = w;
    canvas._logicalHeight = h;
    canvas._dpr = 1;

    if (canvas.style) {
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }

    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    return 1;
  }

  // Shortest squared Euclidean distance from point (px, py) to segment (x1, y1) -> (x2, y2)
  function pointToSegmentDistSq(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return (px - x1) ** 2 + (py - y1) ** 2;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    return (px - projX) ** 2 + (py - projY) ** 2;
  }

  // Exact 2D Line Segment vs Line Segment Intersection
  function segmentsIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(d) < 1e-9) return false;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / d;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  }

  // Exact Continuous Segment-to-Segment Squared Distance
  function segToSegDistSq(ax, ay, bx, by, cx, cy, dx, dy) {
    if (segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return 0;
    return Math.min(
      pointToSegmentDistSq(ax, ay, cx, cy, dx, dy),
      pointToSegmentDistSq(bx, by, cx, cy, dx, dy),
      pointToSegmentDistSq(cx, cy, ax, ay, bx, by),
      pointToSegmentDistSq(dx, dy, ax, ay, bx, by)
    );
  }

  // Analytical Closest Point of Approach (t_CPA, d_CPA) for r(t) = r0 + v_rel * t
  function computeCPA(rx, ry, rvx, rvy) {
    const vRelSq = rvx * rvx + rvy * rvy;
    const rDotV = rx * rvx + ry * rvy;
    const tCPA = vRelSq > 1e-8 ? Math.max(0, -rDotV / vRelSq) : 0;
    const cpaX = rx + rvx * tCPA;
    const cpaY = ry + rvy * tCPA;
    const dCPA = Math.hypot(cpaX, cpaY);
    return {
      tCPA,
      dCPA,
      cpaX,
      cpaY,
      isReceding: rDotV > 0,
      vRelSq,
      vRelMag: Math.sqrt(vRelSq)
    };
  }

  // Closed-Form Quadratic Ballistic Intercept Solver:
  // Solves (||V_r||^2 - v_b^2) t^2 + 2(dP . V_r - d_nose * v_b) t + (||dP||^2 - d_nose^2) = 0
  function solveBallisticIntercept(
    originX,
    originY,
    arg3,
    arg4,
    arg5,
    arg6,
    arg7,
    arg8 = 0,
    arg9 = 0,
    arg10 = 0
  ) {
    let targetX, targetY, targetVx, targetVy, bulletSpeed, muzzleOffset, shooterVx, shooterVy;

    // Detect if called as (originX, originY, shooterVx, shooterVy, targetX, targetY, targetVx, targetVy, bulletSpeed, muzzleOffset)
    if (typeof arg9 === 'number' && arg9 > 0 && typeof arg5 === 'number' && typeof arg6 === 'number' && (Math.abs(arg5) > 25 || Math.abs(arg6) > 25)) {
      shooterVx = arg3 || 0;
      shooterVy = arg4 || 0;
      targetX = arg5;
      targetY = arg6;
      targetVx = arg7 || 0;
      targetVy = arg8 || 0;
      bulletSpeed = arg9;
      muzzleOffset = arg10 || 0;
    } else {
      // Standard signature: (originX, originY, targetX, targetY, targetVx, targetVy, bulletSpeed, muzzleOffset, shooterVx, shooterVy)
      targetX = arg3;
      targetY = arg4;
      targetVx = arg5 || 0;
      targetVy = arg6 || 0;
      bulletSpeed = arg7;
      muzzleOffset = arg8 || 0;
      shooterVx = arg9 || 0;
      shooterVy = arg10 || 0;
    }

    const dPx = targetX - originX;
    const dPy = targetY - originY;
    const vRx = targetVx - shooterVx;
    const vRy = targetVy - shooterVy;
    const dist = Math.hypot(dPx, dPy);
    const vB = Math.max(1e-4, bulletSpeed || 14);
    const dNose = Math.max(0, muzzleOffset);

    const a = vRx * vRx + vRy * vRy - vB * vB;
    const b = 2 * (dPx * vRx + dPy * vRy - dNose * vB);
    const c = dPx * dPx + dPy * dPy - dNose * dNose;

    let tStar = -1;
    if (Math.abs(a) < 1e-7) {
      if (Math.abs(b) > 1e-7) {
        const tLin = -c / b;
        if (tLin >= 0) tStar = tLin;
      }
    } else {
      const disc = b * b - 4 * a * c;
      if (disc >= 0) {
        const sqrtD = Math.sqrt(disc);
        const t1 = (-b - sqrtD) / (2 * a);
        const t2 = (-b + sqrtD) / (2 * a);
        if (t1 >= 0 && t2 >= 0) tStar = Math.min(t1, t2);
        else if (t1 >= 0) tStar = t1;
        else if (t2 >= 0) tStar = t2;
      }
    }

    const hasExactIntercept = tStar >= 0;
    if (!hasExactIntercept) {
      tStar = Math.max(0, (dist - dNose) / vB);
    }

    const leadVecX = dPx + vRx * tStar;
    const leadVecY = dPy + vRy * tStar;
    const leadDist = Math.hypot(leadVecX, leadVecY) || 1;
    const dirX = leadVecX / leadDist;
    const dirY = leadVecY / leadDist;
    const impactX = targetX + targetVx * tStar;
    const impactY = targetY + targetVy * tStar;
    const angleRad = Math.atan2(dirY, dirX);
    const angleDeg = ((angleRad * 180) / Math.PI + 90 + 360) % 360;

    return {
      t: tStar,
      time: tStar,
      hasExactIntercept,
      impactX,
      impactY,
      aimX: impactX,
      aimY: impactY,
      leadVecX,
      leadVecY,
      leadX: leadVecX,
      leadY: leadVecY,
      predX: leadVecX,
      predY: leadVecY,
      leadDist,
      dirX,
      dirY,
      angleRad,
      angleDeg,
      headingDeg: angleDeg
    };
  }

  const ROCK_SHAPES = [
    { x: [0, 25, 15, -5, -8], y: [0, 5, 30, 25, 15] },
    { x: [-18, 6, 26, 18, -8, -24], y: [-20, -26, -6, 22, 26, 6] },
    { x: [0, 20, 28, 12, -10, -26, -16], y: [-28, -14, 8, 26, 22, 2, -18] },
    { x: [-14, 10, 26, 20, 8, -14, -28, -20], y: [-24, -22, -4, 16, 28, 24, 6, -12] },
    { x: [-10, 14, 30, 16, -14, -24], y: [-30, -26, 6, 28, 30, -6] }
  ];

  // ============================================================================
  // BULLET CLASS
  // Matches Bullet.java from Android and Swing implementations
  // ============================================================================
  class Bullet {
    constructor(x, y, angle, shipDx, shipDy, sizeFactor = 1.0, shooterId = 1, bulletColor = null) {
      this.x = x;
      this.y = y;
      this.sizeFactor = sizeFactor;
      this.shooterId = shooterId;
      this.color = bulletColor || (shooterId === 2 ? 'cyan' : 'gold');

      // Dynamic responsive scaling: never hardcode pixel sizes
      this.coreRadius = 3.0 * sizeFactor;
      this.visualRadius = 5.5 * sizeFactor; // Outer glowing plasma envelope
      this.collisionRadius = this.visualRadius; // Physical hitbox matches rendered plasma envelope
      this.radius = this.coreRadius;
      this.hit = false;
      this.ignoreBounds = false;

      // In Android Bullet: angle is in degrees; moves along ship vector
      const rad = ((angle - 90) * Math.PI) / 180;
      const speed = 14 * Math.max(0.85, Math.min(1.25, sizeFactor));
      this.speed = speed;
      this.dx = Math.cos(rad) * speed + shipDx * 0.25;
      this.dy = Math.sin(rad) * speed + shipDy * 0.25;
    }

    update(canvasWidth, canvasHeight, ignoreBounds = false, dtSteps = 1) {
      this.x += this.dx * dtSteps;
      this.y += this.dy * dtSteps;

      // Strict off-screen despawn to eliminate memory overhead (unless bypassed for off-screen intercept)
      if (!ignoreBounds && !this.ignoreBounds) {
        if (
          this.x < -10 ||
          this.x > canvasWidth + 10 ||
          this.y < -10 ||
          this.y > canvasHeight + 10
        ) {
          this.hit = true;
        }
      }
    }

    draw(ctx, visualScale = 1.0) {
      if (this.hit) return;
      ctx.save();
      if (visualScale !== 1.0) {
        ctx.translate(this.x, this.y);
        ctx.scale(visualScale, visualScale);
        ctx.translate(-this.x, -this.y);
      }

      const col = this.color || (this.shooterId === 2 ? 'cyan' : 'gold');
      let glowColor, outerColor, coreColor;

      if (col === 'cyan') {
        glowColor = '#00f0ff';
        outerColor = '#a5f3fc';
        coreColor = '#00f0ff';
      } else if (col === 'gold') {
        glowColor = '#facc15';
        outerColor = '#fef08a';
        coreColor = '#facc15';
      } else {
        // Custom hex color (e.g. #ef4444, #10b981, #0211d0, etc.)
        glowColor = col;
        outerColor = col;
        coreColor = '#ffffff';
      }

      // Outer glow & radiant plasma aura
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 10;
      ctx.fillStyle = outerColor;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.visualRadius, 0, Math.PI * 2);
      ctx.fill();

      // Solid vibrant core
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.coreRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  // ============================================================================
  // ROCK (ASTEROID) CLASS
  // Features 5 distinct polygon shapes, accurate ray-cast collision & auto-cleanup
  // ============================================================================
  class Rock {
    constructor(canvasWidth, canvasHeight, speedMultiplier = 1.0, spawnOffset = 10) {
      this.popped = false;

      // Responsive scale based on screen dimension (pro game dev formula)
      // On standard 1920x1080, baseUnit is ~1080. On mobile screen, baseUnit is ~450.
      const baseDimension = Math.min(canvasWidth, Math.max(450, canvasHeight * 1.6));
      const sizeFactor = baseDimension / 1000;

      this.radius = (18 + Math.random() * 18) * sizeFactor;
      this.scale = (this.radius / 25);
      this.rotation = Math.random() * Math.PI * 2;
      this.rotSpeed = (Math.random() - 0.5) * 0.04;
      this.hasEntered = false;
      this.age = 0;

      // Spawn location from screen perimeter with custom offset distance
      const side = Math.random();
      const maxSpeed = (1.2 + Math.random() * 1.8) * speedMultiplier * Math.max(0.75, Math.min(1.25, sizeFactor * 1.1));

      // Target a point inside the playable screen to ensure it crosses through
      const targetX = canvasWidth * (0.15 + Math.random() * 0.7);
      const targetY = canvasHeight * (0.15 + Math.random() * 0.7);

      if (side < 0.25) {
        // From left edge
        this.x = -this.radius - spawnOffset;
        this.y = Math.random() * canvasHeight;
      } else if (side < 0.5) {
        // From top edge
        this.x = Math.random() * canvasWidth;
        this.y = -this.radius - spawnOffset;
      } else if (side < 0.75) {
        // From right edge
        this.x = canvasWidth + this.radius + spawnOffset;
        this.y = Math.random() * canvasHeight;
      } else {
        // From bottom edge
        this.x = Math.random() * canvasWidth;
        this.y = canvasHeight + this.radius + spawnOffset;
      }

      // Calculate velocity vector towards target inside the screen
      const angle = Math.atan2(targetY - this.y, targetX - this.x) + (Math.random() - 0.5) * 0.3;
      this.dx = Math.cos(angle) * maxSpeed;
      this.dy = Math.sin(angle) * maxSpeed;

      // 5 Distinct Asteroid Shape Templates:
      // Shape 0: Original 2016 5-point rock from RockMaker.java
      // Shape 1: Jagged 6-point craggy rock
      // Shape 2: Spiky 7-point diamond asteroid
      // Shape 3: Chunky 8-point irregular meteorite
      // Shape 4: Elongated 6-point space boulder
      const shapes = [
        { x: [0, 25, 15, -5, -8], y: [0, 5, 30, 25, 15] },
        { x: [-18, 6, 26, 18, -8, -24], y: [-20, -26, -6, 22, 26, 6] },
        { x: [0, 20, 28, 12, -10, -26, -16], y: [-28, -14, 8, 26, 22, 2, -18] },
        { x: [-14, 10, 26, 20, 8, -14, -28, -20], y: [-24, -22, -4, 16, 28, 24, 6, -12] },
        { x: [-10, 14, 30, 16, -14, -24], y: [-30, -26, 6, 28, 30, -6] }
      ];

      this.shapeIndex = Math.floor(Math.random() * shapes.length);
      const chosen = shapes[this.shapeIndex];

      // Calculate centroid to center points at (0,0)
      let sumX = 0, sumY = 0;
      for (let i = 0; i < chosen.x.length; i++) {
        sumX += chosen.x[i];
        sumY += chosen.y[i];
      }
      const avgX = sumX / chosen.x.length;
      const avgY = sumY / chosen.y.length;

      this.localPoints = [];
      let maxVertDist = 0;
      for (let i = 0; i < chosen.x.length; i++) {
        const lx = (chosen.x[i] - avgX) * this.scale * 1.5;
        const ly = (chosen.y[i] - avgY) * this.scale * 1.5;
        this.localPoints.push({ x: lx, y: ly });
        const d = Math.hypot(lx, ly);
        if (d > maxVertDist) maxVertDist = d;
      }
      this.boundingRadius = Math.max(this.radius, maxVertDist);
    }

    configureFromChallenge(ch, arenaW, arenaH) {
      const scale = getScreenScale({ width: arenaW, height: arenaH });
      if (typeof ch.baseRadius === 'number') {
        this.radius = ch.baseRadius * scale;
      } else if (typeof ch.radiusScale === 'number') {
        this.radius = 28 * ch.radiusScale * scale;
      } else {
        this.radius = 28 * scale;
      }
      this.scale = this.radius / 25;
      this.rotation = 0;
      this.rotSpeed = typeof ch.rotSpeed === 'number' ? ch.rotSpeed : 0.02;
      this.shapeIndex = ((typeof ch.shapeIndex === 'number' ? ch.shapeIndex : 0) % ROCK_SHAPES.length + ROCK_SHAPES.length) % ROCK_SHAPES.length;
      const chosen = ROCK_SHAPES[this.shapeIndex];

      let sumX = 0, sumY = 0;
      for (let i = 0; i < chosen.x.length; i++) {
        sumX += chosen.x[i];
        sumY += chosen.y[i];
      }
      const avgX = sumX / chosen.x.length;
      const avgY = sumY / chosen.y.length;

      const shapeNormScale = (typeof ch.shapeNormScale === 'number' && ch.shapeNormScale > 0) ? ch.shapeNormScale : 1.0;

      this.localPoints = [];
      let maxVertDist = 0;
      for (let i = 0; i < chosen.x.length; i++) {
        const lx = (chosen.x[i] - avgX) * this.scale * 1.5 * shapeNormScale;
        const ly = (chosen.y[i] - avgY) * this.scale * 1.5 * shapeNormScale;
        this.localPoints.push({ x: lx, y: ly });
        const d = Math.hypot(lx, ly);
        if (d > maxVertDist) maxVertDist = d;
      }
      this.boundingRadius = Math.max(this.radius, maxVertDist);

      const speedMult = typeof ch.speed === 'number' ? ch.speed : 1.0;
      const speedMagnitude = (2.5 * speedMult) * Math.max(0.85, Math.min(1.25, scale));
      this.baseSpeedMagnitude = speedMagnitude;
      this.startX = (typeof ch.startX === 'number' ? ch.startX : 0.5) * arenaW;
      this.startY = (typeof ch.startY === 'number' ? ch.startY : 0.5) * arenaH;
      this.x = this.startX;
      this.y = this.startY;

      if (typeof ch.moveAngle === 'number') {
        this.dx = Math.cos(ch.moveAngle) * speedMagnitude;
        this.dy = Math.sin(ch.moveAngle) * speedMagnitude;
      } else if (typeof ch.vx === 'number' && typeof ch.vy === 'number') {
        this.dx = ch.vx * speedMagnitude;
        this.dy = ch.vy * speedMagnitude;
      } else if (typeof ch.targetX === 'number' && typeof ch.targetY === 'number') {
        const angle = Math.atan2(ch.targetY * arenaH - this.startY, ch.targetX * arenaW - this.startX);
        this.dx = Math.cos(angle) * speedMagnitude;
        this.dy = Math.sin(angle) * speedMagnitude;
      } else {
        this.dx = speedMagnitude;
        this.dy = 0;
      }

      this.popped = false;
      return this;
    }

    getTransformedPoints(customRotation = null, customX = null, customY = null) {
      const rot = customRotation !== null ? customRotation : this.rotation;
      const rx = customX !== null ? customX : this.x;
      const ry = customY !== null ? customY : this.y;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      return this.localPoints.map((pt) => ({
        x: rx + (pt.x * cos - pt.y * sin),
        y: ry + (pt.x * sin + pt.y * cos)
      }));
    }

    update(canvasWidth, canvasHeight) {
      this.x += this.dx;
      this.y += this.dy;
      this.rotation += this.rotSpeed;
      this.age++;

      // Check if entered screen
      if (!this.hasEntered) {
        if (
          this.x >= -this.radius &&
          this.x <= canvasWidth + this.radius &&
          this.y >= -this.radius &&
          this.y <= canvasHeight + this.radius
        ) {
          this.hasEntered = true;
        }
      }

      // Once it has entered the screen, if it exits the screen edges, clean it up immediately
      const bound = this.radius * 2;
      if (this.hasEntered) {
        if (
          this.x < -bound ||
          this.x > canvasWidth + bound ||
          this.y < -bound ||
          this.y > canvasHeight + bound
        ) {
          return false;
        }
      }

      // Max lifetime safety check (so rocks never linger indefinitely)
      if (this.age > 2400) {
        return false;
      }

      return true;
    }

    draw(ctx, visualScale = 1.0, strokeScale = 1.0) {
      if (this.popped) return;
      ctx.save();
      if (visualScale !== 1.0) {
        ctx.translate(this.x, this.y);
        ctx.scale(visualScale, visualScale);
        ctx.translate(-this.x, -this.y);
      }
      const pts = this.getTransformedPoints();

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();

      // Space rock styling - classic light gray (matching Color.LTGRAY / Color.GRAY from 2016)
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = Math.max(1.5, 2 * strokeScale);
      ctx.fill();
      ctx.stroke();

      // Facet detail line
      if (pts.length >= 4) {
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = Math.max(1.0, 1.5 * strokeScale);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Shortest distance squared from point (px, py) to line segment (x1, y1) -> (x2, y2)
    distToSegmentSquared(px, py, x1, y1, x2, y2) {
      const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
      if (l2 === 0) return (px - x1) ** 2 + (py - y1) ** 2;

      // Vector projection scalar clamped to segment [0, 1]
      const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2));
      const projX = x1 + t * (x2 - x1);
      const projY = y1 + t * (y2 - y1);
      return (px - projX) ** 2 + (py - projY) ** 2;
    }

    // Ray-casting point-in-polygon from Polygon.java (contains method)
    containsPoint(px, py, customRotation = null, customX = null, customY = null) {
      const rx = customX !== null ? customX : this.x;
      const ry = customY !== null ? customY : this.y;
      // Exact broad-phase radius test using precomputed polygon boundingRadius
      const boundR = this.boundingRadius || (this.radius * 2.1);
      const distSq = (px - rx) ** 2 + (py - ry) ** 2;
      if (distSq > boundR * boundR) return false;

      const pts = this.getTransformedPoints(customRotation, rx, ry);
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i].x,
          yi = pts[i].y;
        const xj = pts[j].x,
          yj = pts[j].y;
        const intersect =
          yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
        if (intersect) inside = !inside;
      }
      return inside;
    }

    // Continuous Relative-Frame Swept Surface Distance (Swept Capsule vs Rotating Polygon):
    // Returns 0 if the bullet's swept capsule in the rock's rest frame touches or penetrates the polygon,
    // or the exact shortest Euclidean distance (> 0) from the bullet's collision envelope to the polygon surface.
    getSweptSurfaceDistance(bullet, dtSteps = 1) {
      const bRadius = bullet.collisionRadius || bullet.radius || 3;
      const p1x = bullet.x;
      const p1y = bullet.y;
      const relDx = (bullet.dx !== undefined ? bullet.dx : 0) - (this.dx || 0);
      const relDy = (bullet.dy !== undefined ? bullet.dy : 0) - (this.dy || 0);
      const p0x = p1x - relDx * dtSteps;
      const p0y = p1y - relDy * dtSteps;

      const rotSpeed = this.rotSpeed || 0;
      const subSteps = (Math.abs(rotSpeed) > 1e-6 && dtSteps > 0) ? 3 : 1;
      let bestDistSq = Infinity;

      for (let s = 0; s < subSteps; s++) {
        const u0 = s / subSteps;
        const u1 = (s + 1) / subSteps;
        const uMid = (u0 + u1) * 0.5;
        const q0x = p0x + (p1x - p0x) * u0;
        const q0y = p0y + (p1y - p0y) * u0;
        const q1x = p0x + (p1x - p0x) * u1;
        const q1y = p0y + (p1y - p0y) * u1;
        const midX = (q0x + q1x) * 0.5;
        const midY = (q0y + q1y) * 0.5;
        const rotMid = subSteps > 1
          ? (this.rotation - rotSpeed * dtSteps * (1 - uMid))
          : this.rotation;

        if (
          this.containsPoint(q1x, q1y, rotMid) ||
          this.containsPoint(q0x, q0y, rotMid) ||
          this.containsPoint(midX, midY, rotMid)
        ) {
          return 0;
        }

        const pts = this.getTransformedPoints(rotMid);
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const dSq = segToSegDistSq(q0x, q0y, q1x, q1y, pts[j].x, pts[j].y, pts[i].x, pts[i].y);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            if (bestDistSq === 0) return 0;
          }
        }
      }

      return Math.max(0, Math.sqrt(bestDistSq) - bRadius);
    }

    // Mathematically exact Continuous Collision Detection (Swept Capsule vs Rotating Polygon):
    // Returns true if bullet body touches the polygon, or if relative swept trajectory crossed/grazed it
    containsBullet(bullet, dtSteps = 1) {
      const bRadius = bullet.collisionRadius || bullet.radius || 3;
      const p1x = bullet.x;
      const p1y = bullet.y;
      const relDx = (bullet.dx !== undefined ? bullet.dx : 0) - (this.dx || 0);
      const relDy = (bullet.dy !== undefined ? bullet.dy : 0) - (this.dy || 0);
      const p0x = p1x - relDx * dtSteps;
      const p0y = p1y - relDy * dtSteps;

      // Exact broad-phase bounding circle check against the relative swept segment midpoint & radius
      const boundR = this.boundingRadius || (this.radius * 2.1);
      const midX = (p0x + p1x) * 0.5;
      const midY = (p0y + p1y) * 0.5;
      const distSq = (midX - this.x) ** 2 + (midY - this.y) ** 2;
      const stepLen = Math.hypot(relDx * dtSteps, relDy * dtSteps);
      const maxDist = boundR + bRadius + stepLen * 0.5;
      if (distSq > maxDist * maxDist) return false;

      return this.getSweptSurfaceDistance(bullet, dtSteps) <= 0;
    }

    // Fast 2D Line Segment vs Line Segment Intersection
    segmentsIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
      const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
      if (Math.abs(d) < 1e-9) return false; // Parallel or collinear

      const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
      const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / d;

      return t >= 0 && t <= 1 && u >= 0 && u <= 1;
    }

    // Exact Polygon-vs-Polygon Collision between Asteroid and 12-point Spaceship Hull
    collidesWithShip(ship) {
      // 1. Broad-phase bounding radius test
      const distSq = (this.x - ship.x) ** 2 + (this.y - ship.y) ** 2;
      const maxDist = this.radius * 1.6 + ship.width * 0.55;
      if (distSq > maxDist * maxDist) return false;

      // 2. Get transformed world vertices for both rock and ship
      const rockPts = this.getTransformedPoints();
      const shipPts = ship.getTransformedPoints();

      // 3. Exact Edge-to-Edge segment intersection tests (12 ship edges vs rock polygon edges)
      for (let i = 0, j = rockPts.length - 1; i < rockPts.length; j = i++) {
        const rx1 = rockPts[j].x, ry1 = rockPts[j].y;
        const rx2 = rockPts[i].x, ry2 = rockPts[i].y;

        for (let k = 0, m = shipPts.length - 1; k < shipPts.length; m = k++) {
          const sx1 = shipPts[m].x, sy1 = shipPts[m].y;
          const sx2 = shipPts[k].x, sy2 = shipPts[k].y;

          if (this.segmentsIntersect(rx1, ry1, rx2, ry2, sx1, sy1, sx2, sy2)) {
            return true; // Edge crossing detected!
          }
        }
      }

      // 4. Polygon containment tests (handles cases where one polygon is fully inside the other):
      // a) Ship center inside rock (large rock engulfs ship)
      if (this.containsPoint(ship.x, ship.y)) return true;

      // b) Rock center inside ship hull (small rock inside ship body)
      let rockInsideShip = false;
      for (let k = 0, m = shipPts.length - 1; k < shipPts.length; m = k++) {
        const xi = shipPts[k].x, yi = shipPts[k].y;
        const xj = shipPts[m].x, yj = shipPts[m].y;
        const intersect = (yi > this.y !== yj > this.y) &&
          (this.x < ((xj - xi) * (this.y - yi)) / (yj - yi) + xi);
        if (intersect) rockInsideShip = !rockInsideShip;
      }
      if (rockInsideShip) return true;

      return false;
    }
  }

  // ============================================================================
  // SPACESHIP CLASS
  // Matches Spaceship.java and SpaceshipDriver.java
  // ============================================================================
  class Spaceship {
    constructor(canvas, soundFx, particleSystem) {
      this.canvas = canvas;
      this.soundFx = soundFx;
      this.particles = particleSystem;

      this.x = canvas.width / 2;
      this.y = canvas.height / 2;
      this.dx = 0;
      this.dy = 0;
      this.angle = 0; // 0 is facing UP
      this.thrusting = false;
      this.lives = 3;
      this.invincible = false;
      this.unlimitedShield = false;
      this.unlimitedAmmo = false;
      this.energy = 100;
      this.maxEnergy = 100;
      this.shieldEnergy = 100;
      this.maxShieldEnergy = 100;
      this.powerMode = 'dual'; // 'dual', 'shared', 'shield_only'
      this.fireCooldown = 0; // Weapon refire delay (prevents machine-gun battery exhaustion)
      this.showStatusBars = false;
      this.scalePercent = parseInt(localStorage.getItem('spaceship_flight_ship_scale') || '100', 10);
      this.recalculateSize();
      this.selectedSkin = 'red'; // 'red' or 'blue'
      this.customColor = '#850101';
      this.matchLaserColor = false;
      this.playerId = 1;
      this.alive = true;

      this.flameFrame = 0;

      // Load sprite images (including animated moving versions with fire)
      this.sprites = {
        redNormal: new Image(),
        redMoving1: new Image(),
        redMoving2: new Image(),
        blueNormal: new Image(),
        blueMoving: new Image()
      };

      const imgPrefix = (typeof window !== 'undefined' && window.SPACESHIP_ASSET_PREFIX) ? window.SPACESHIP_ASSET_PREFIX : '';
      this.sprites.redNormal.src = imgPrefix + 'images/newspaceship.png';
      this.sprites.redMoving1.src = imgPrefix + 'images/newspaceshipmoving.png';
      this.sprites.redMoving2.src = imgPrefix + 'images/newspaceshipmoving2.png';
      this.sprites.blueNormal.src = imgPrefix + 'images/bluenewspaceship.png';
      this.sprites.blueMoving.src = imgPrefix + 'images/bluenewspaceshipmoving2.png';
    }

    static hexToRgb(hex) {
      if (!hex) return { r: 133, g: 1, b: 1 };
      let h = String(hex).trim().toLowerCase();
      if (h === 'red' || h === '#ef4444' || h === '#850101') return { r: 133, g: 1, b: 1 };
      if (h === 'blue' || h === '#0211d0') return { r: 2, g: 17, b: 208 };
      if (h === 'cyan' || h === '#00f0ff') return { r: 0, g: 240, b: 255 };
      if (h.startsWith('#')) h = h.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      const num = parseInt(h, 16);
      if (isNaN(num)) return { r: 133, g: 1, b: 1 };
      return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    }

    static normalizeHexColor(col) {
      if (!col) return '#850101';
      const c = String(col).trim().toLowerCase();
      if (c === 'red' || c === '#ef4444') return '#850101';
      if (c === 'blue') return '#0211d0';
      if (c === 'cyan') return '#00f0ff';
      let h = c;
      if (!h.startsWith('#')) h = '#' + h;
      if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
      return h;
    }

    static tintSprite(img, targetHex) {
      if (!img || !img.complete || img.naturalWidth === 0) return img;
      const hex = Spaceship.normalizeHexColor(targetHex);
      if (hex === '#850101' || hex === '#ef4444') return img; // Original red asset

      if (!Spaceship._recolorCache) Spaceship._recolorCache = {};
      const cacheKey = (img.src || 'img') + '_' + hex;
      if (Spaceship._recolorCache[cacheKey]) {
        return Spaceship._recolorCache[cacheKey];
      }

      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const offscreen = document.createElement('canvas');
      offscreen.width = w;
      offscreen.height = h;
      const octx = offscreen.getContext('2d');
      octx.drawImage(img, 0, 0);

      try {
        const imgData = octx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const rgb = Spaceship.hexToRgb(hex);

        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] === 0) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          // Target only red body pixels: r > 100 && g < 40 && b < 40
          // (In newspaceship.png, body pixels are strictly r=133, g=1, b=1)
          if (r > 100 && g < 40 && b < 40) {
            data[i] = rgb.r;
            data[i + 1] = rgb.g;
            data[i + 2] = rgb.b;
          }
        }
        octx.putImageData(imgData, 0, 0);
        Spaceship._recolorCache[cacheKey] = offscreen;
        return offscreen;
      } catch (err) {
        return img;
      }
    }

    static getRecoloredDataUrl(baseImg, targetHex) {
      const hex = Spaceship.normalizeHexColor(targetHex);
      if (!Spaceship._dataUrlCache) Spaceship._dataUrlCache = {};
      if (Spaceship._dataUrlCache[hex]) {
        return Spaceship._dataUrlCache[hex];
      }

      if (hex === '#850101' || hex === '#ef4444') {
        const url = 'images/newspaceship.png';
        Spaceship._dataUrlCache[hex] = url;
        return url;
      }
      if (hex === '#0211d0') {
        const url = 'images/bluenewspaceship.png';
        Spaceship._dataUrlCache[hex] = url;
        return url;
      }

      if (baseImg && baseImg.complete && baseImg.naturalWidth > 0) {
        const tinted = Spaceship.tintSprite(baseImg, hex);
        if (tinted instanceof HTMLCanvasElement) {
          try {
            const dataUrl = tinted.toDataURL('image/png');
            Spaceship._dataUrlCache[hex] = dataUrl;
            return dataUrl;
          } catch (_) { }
        }
      }
      return 'images/newspaceship.png';
    }

    static getColorName(hex) {
      if (!hex) return 'Classic Crimson (OG)';
      const norm = Spaceship.normalizeHexColor(hex);
      const PRESET_NAMES = {
        '#850101': 'Classic Crimson (OG)',
        '#ef4444': 'Classic Crimson (OG)',
        '#0211d0': 'Cobalt Blue (OG)',
        '#00f0ff': 'Electric Cyan',
        '#10b981': 'Neon Emerald',
        '#facc15': 'Solar Gold',
        '#a855f7': 'Plasma Purple',
        '#ec4899': 'Hot Magenta',
        '#ffffff': 'Starlight White'
      };
      return PRESET_NAMES[norm] || ('Custom ' + norm.toUpperCase());
    }

    recalculateSize(customCanvasWidth, customCanvasHeight) {
      // Adaptive Ship Sizing:
      // Accepts optional width & height. Handles single-argument legacy calls where height was passed.
      let cw = customCanvasWidth;
      let ch = customCanvasHeight;
      if (ch === undefined && typeof cw === 'number') {
        ch = cw;
        cw = null;
      }
      cw = cw || (this.canvas ? this.canvas.width : 1000);
      ch = ch || (this.canvas ? this.canvas.height : 600);

      const isPortrait = (ch > cw) || (ch <= 260 && cw <= 480);
      const minDim = Math.min(cw, ch);

      let basePx;
      if (isPortrait) {
        // Mobile vertical has a compact letterboxed playable area (e.g. 390x219).
        // Scale ship to ~20-22px so the player has ample space to maneuver and dodge rocks.
        basePx = Math.max(19, Math.min(23, ch * 0.095));
      } else if (minDim < 500) {
        // Mobile landscape (e.g. 844x390).
        // Scale ship to ~30-34px for comfortable, proportional widescreen flight.
        basePx = Math.max(28, Math.min(34, ch * 0.082));
      } else {
        // Desktop / Large laptop (e.g. 1470x810, 1920x1080).
        // Scale ship to ~46-52px.
        basePx = Math.max(44, Math.min(52, ch * 0.062));
      }

      const userScale = (this.scalePercent || 100) / 100;
      const defaultBoost = 1.15; // +15% larger default ship across Spaceship Flight & Asteroidle
      this.width = Math.round(basePx * defaultBoost * userScale);
      this.height = this.width;
    }

    setScalePercent(percent) {
      this.scalePercent = Math.max(70, Math.min(130, percent));
      this.recalculateSize();
      try {
        localStorage.setItem('spaceship_flight_ship_scale', this.scalePercent.toString());
      } catch (e) { }
    }

    // Exact 12-point hull polygon mirroring newspaceship.png (64x64) pixel boundaries
    // Transformed by ship position (x, y) and rotation angle
    getTransformedPoints() {
      const rad = (this.angle * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const w = this.width;
      const h = this.height;

      // 12-point silhouette coordinates relative to ship center (0, 0)
      const localPts = [
        { x:  0.000 * w, y: -0.484 * h }, // 1. Nose Tip
        { x:  0.219 * w, y: -0.219 * h }, // 2. Right Shoulder (Head-to-body transition)
        { x:  0.219 * w, y: -0.047 * h }, // 3. Right Wing Root
        { x:  0.344 * w, y:  0.203 * h }, // 4. Right Wingtip
        { x:  0.219 * w, y:  0.234 * h }, // 5. Right Wing Inner Notch
        { x:  0.312 * w, y:  0.469 * h }, // 6. Right Tail Fin Tip
        { x:  0.000 * w, y:  0.469 * h }, // 7. Engine Base Center
        { x: -0.312 * w, y:  0.469 * h }, // 8. Left Tail Fin Tip
        { x: -0.219 * w, y:  0.234 * h }, // 9. Left Wing Inner Notch
        { x: -0.344 * w, y:  0.203 * h }, // 10. Left Wingtip
        { x: -0.219 * w, y: -0.047 * h }, // 11. Left Wing Root
        { x: -0.219 * w, y: -0.219 * h }  // 12. Left Shoulder (Head-to-body transition)
      ];

      return localPts.map((pt) => ({
        x: this.x + (pt.x * cos - pt.y * sin),
        y: this.y + (pt.x * sin + pt.y * cos)
      }));
    }

    containsPoint(px, py) {
      const pts = this.getTransformedPoints();
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i].x, yi = pts[i].y;
        const xj = pts[j].x, yj = pts[j].y;
        const intersect = (yi > py !== yj > py) &&
          (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    }

    containsBullet(bullet) {
      const bRadius = bullet.collisionRadius || bullet.radius || 3.5;
      const rSq = bRadius * bRadius;

      const p1x = bullet.x;
      const p1y = bullet.y;
      const relDx = (bullet.dx !== undefined ? bullet.dx : 0) - (this.dx || 0);
      const relDy = (bullet.dy !== undefined ? bullet.dy : 0) - (this.dy || 0);
      const p0x = p1x - relDx;
      const p0y = p1y - relDy;
      const midX = (p0x + p1x) * 0.5;
      const midY = (p0y + p1y) * 0.5;

      const distSq = (this.x - midX) ** 2 + (this.y - midY) ** 2;
      const maxR = this.width * 0.55;
      const stepLen = Math.hypot(relDx, relDy);
      if (distSq > (maxR + bRadius + stepLen * 0.5) ** 2) return false;

      if (this.containsPoint(p1x, p1y) || this.containsPoint(p0x, p0y) || this.containsPoint(midX, midY)) return true;

      const pts = this.getTransformedPoints();
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        if (segToSegDistSq(p0x, p0y, p1x, p1y, pts[j].x, pts[j].y, pts[i].x, pts[i].y) <= rSq) {
          return true;
        }
      }
      return false;
    }

    reset(full = false, spawnX = null, spawnY = null) {
      this.recalculateSize();
      this.x = spawnX !== null ? spawnX : this.canvas.width / 2;
      this.y = spawnY !== null ? spawnY : this.canvas.height / 2;
      this.dx = 0;
      this.dy = 0;
      this.angle = 0;
      this.thrusting = false;
      this.soundFx.stopThrust(true);
      this.invincible = true;
      this.invincibleTimer = 150; // ~2.5 seconds at 60fps
      this.energy = this.maxEnergy;
      this.shieldEnergy = this.maxShieldEnergy;
      this.fireCooldown = 0;
      this.alive = true;
      if (full) {
        this.lives = 3;
      }
    }

    rotateLeft() {
      this.angle = (this.angle - 4.5 + 360) % 360;
    }

    rotateRight() {
      this.angle = (this.angle + 4.5) % 360;
    }

    setThrust(active) {
      if (active) {
        if (!this.thrusting) {
          this.soundFx.startThrust();
        }
      } else {
        this.soundFx.stopThrust();
      }
      this.thrusting = active;
    }

    triggerEmergencyShield() {
      // If ship already has active temporary shield (e.g. from respawn or active shield),
      // do NOT activate emergency shield or waste energy!
      if (this.invincible && !this.unlimitedShield) {
        return false;
      }

      if (this.powerMode === 'dual' || this.powerMode === 'shield_only') {
        // Dedicated shield capacitor: must be 100% charged, no debt allowed
        const SHIELD_COST = 100;
        if (this.shieldEnergy < SHIELD_COST) {
          this.soundFx.playEmptyBattery();
          return false;
        }
        this.shieldEnergy = 0;
      } else {
        // Shared Reactor mode: shield costs 50% energy (strict zero debt, requires >= 50%)
        const SHIELD_COST = 50;
        if (this.energy < SHIELD_COST) {
          this.soundFx.playEmptyBattery();
          return false;
        }
        this.energy -= SHIELD_COST;
      }

      this.invincible = true;
      this.invincibleTimer = 150; // Full 2.5 second shield duration
      this.soundFx.playShieldSound();
      return true;
    }

    createMuzzleBullet(overrideSpeed = null, inheritShipVel = true) {
      const rad = ((this.angle - 90) * Math.PI) / 180;
      const noseDist = this.height * 0.55;
      const bx = this.x + Math.cos(rad) * noseDist;
      const by = this.y + Math.sin(rad) * noseDist;

      const scale = getScreenScale(this.canvas);
      const shooterId = this.playerId || (this.selectedSkin === 'blue' ? 2 : 1);
      const bulletColor = this.matchLaserColor
        ? (this.customColor || (shooterId === 2 ? 'cyan' : 'gold'))
        : (shooterId === 2 ? 'cyan' : 'gold');
      const sDx = inheritShipVel ? this.dx : 0;
      const sDy = inheritShipVel ? this.dy : 0;
      const b = new Bullet(bx, by, this.angle, sDx, sDy, scale, shooterId, bulletColor);
      if (typeof overrideSpeed === 'number') {
        b.speed = overrideSpeed;
        b.dx = Math.cos(rad) * overrideSpeed + sDx * 0.25;
        b.dy = Math.sin(rad) * overrideSpeed + sDy * 0.25;
      }
      return b;
    }

    fire(bullets) {
      const COST_PER_SHOT = (this.powerMode === 'shared') ? 12 : 15;

      // Rate limit / shot cooldown: enforces deliberate cadence (9 frames = ~150ms cycle)
      if (this.fireCooldown > 0) return false;

      // In shield_only mode or with unlimitedAmmo/unlimitedShield (God Mode), ammo is free
      if (this.powerMode !== 'shield_only' && !this.unlimitedAmmo && !this.unlimitedShield) {
        if (this.energy < COST_PER_SHOT) {
          this.soundFx.playEmptyBattery();
          return false;
        }
        this.energy -= COST_PER_SHOT;
      }

      this.fireCooldown = 9; // ~6.6 shots/second maximum (realistic arcade cadence)
      bullets.push(this.createMuzzleBullet(null, true));
      this.soundFx.playLaser();
      return true;
    }

    update(dtSeconds = 1 / 60) {
      const step = dtSeconds * 60;
      // Thrust physics matching original Java code, scaled continuously by step
      if (this.thrusting) {
        const rad = ((this.angle - 90) * Math.PI) / 180;
        const accel = 0.24 * step;
        this.dx += Math.cos(rad) * accel;
        this.dy += Math.sin(rad) * accel;

        // Cap maximum speed
        const speed = Math.hypot(this.dx, this.dy);
        const maxSpeed = 10;
        if (speed > maxSpeed) {
          this.dx = (this.dx / speed) * maxSpeed;
          this.dy = (this.dy / speed) * maxSpeed;
        }

        this.flameFrame++;
        // Exhaust particle emission (skip during high-speed turbo RL training to prevent allocation churn)
        if (!this.suppressParticles && this.particles) {
          const tailRad = ((this.angle + 90) * Math.PI) / 180;
          const tailX = this.x + Math.cos(tailRad) * (this.height * 0.4);
          const tailY = this.y + Math.sin(tailRad) * (this.height * 0.4);
          this.particles.addExhaust(tailX, tailY, this.angle, this.dx, this.dy);
        }
      }

      // Movement & continuous exponential friction damping v(t + dt) = v(t) * 0.992^(dt * 60)
      this.x += this.dx * step;
      this.y += this.dy * step;
      const damping = step === 1 ? 0.992 : Math.pow(0.992, step);
      this.dx *= damping;
      this.dy *= damping;

      // Weapon refire cooldown decrement
      if (this.fireCooldown > 0) {
        this.fireCooldown -= (dtSeconds * 60);
        if (this.fireCooldown < 0) this.fireCooldown = 0;
      }

      // Battery & Shield Recharge Logic:
      // Paused while temporary emergency shield is active (forces post-shield recovery phase),
      // but always recharges when Unlimited Shield (God Mode) is enabled.
      if (!this.invincible || this.unlimitedShield) {
        // 1. Ammo Battery recharging (for shared and dual modes via Kinetic Dynamo)
        if (this.powerMode === 'shared' || this.powerMode === 'dual') {
          if (this.energy < this.maxEnergy) {
            // Kinetic Dynamo: 12.5%/s idle, accelerating by 1.6x to 20%/s while thrusting
            const energyPerSecond = this.thrusting ? 20 : 12.5;
            const rechargeAmount = energyPerSecond * dtSeconds;
            this.energy = Math.min(this.maxEnergy, this.energy + rechargeAmount);
          }
        }

        // 2. Shield Capacitor recharging (for dual and shield_only modes)
        if (this.powerMode === 'dual') {
          if (this.shieldEnergy < this.maxShieldEnergy) {
            // Dual capacitors shield recharge: 5%/s (20s full charge), no kinetic dynamo speedup
            const shieldRechargeRate = 5;
            this.shieldEnergy = Math.min(this.maxShieldEnergy, this.shieldEnergy + shieldRechargeRate * dtSeconds);
          }
        } else if (this.powerMode === 'shield_only') {
          if (this.shieldEnergy < this.maxShieldEnergy) {
            // Passive shield charger: 2%/s (50s full charge), no kinetic dynamo speedup
            const shieldRechargeRate = 2;
            this.shieldEnergy = Math.min(this.maxShieldEnergy, this.shieldEnergy + shieldRechargeRate * dtSeconds);
          }
        }
      }

      // Screen wrapping
      const halfW = this.width / 2;
      const halfH = this.height / 2;
      if (this.x > this.canvas.width + halfW) this.x = -halfW;
      else if (this.x < -halfW) this.x = this.canvas.width + halfW;
      if (this.y > this.canvas.height + halfH) this.y = -halfH;
      else if (this.y < -halfH) this.y = this.canvas.height + halfH;

      // Invincibility countdown (unless Unlimited Shield is toggled on)
      if (this.unlimitedShield) {
        this.invincible = true;
      } else if (this.invincible) {
        this.invincibleTimer--;
        if (this.invincibleTimer <= 0) {
          this.invincible = false;
        }
      }
    }

    drawRoundedRect(ctx, x, y, w, h, r, fill = true, stroke = false) {
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, w, h, r);
      } else {
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
      }
      ctx.closePath();
      if (fill) ctx.fill();
      if (stroke) ctx.stroke();
    }

    drawStatusBars(ctx) {
      const showAmmo = (this.powerMode === 'shared' || this.powerMode === 'dual');
      const showShield = (this.powerMode === 'dual' || this.powerMode === 'shield_only');

      // Proportional bar sizing hugging tightly next to the spaceship
      const barW = Math.max(3, Math.min(5, Math.round(this.width * 0.075)));
      const barH = Math.max(18, Math.min(30, Math.round(this.height * 0.54)));
      const offsetX = Math.round(this.width * 0.52);
      const topY = Math.round(-barH / 2);
      const radius = 2;

      // 1. AMMO / BATTERY BAR (Screen-left of ship) - Only shown in Shared & Dual modes
      if (showAmmo) {
        const leftX = -offsetX - barW;
        const clampedEnergy = Math.max(0, Math.min(100, this.energy));
        const ammoPct = clampedEnergy / 100;

        // Smooth gradient: Green (135°) at 100% -> Yellow (60°) at 50% -> Orange/Red (0°) at 0%
        const hue = clampedEnergy >= 50
          ? 60 + (clampedEnergy - 50) * 1.5
          : clampedEnergy * 1.2;
        const ammoColor = `hsl(${Math.round(hue)}, 92%, 52%)`;

        // Draw Ammo Track
        ctx.fillStyle = 'rgba(10, 15, 30, 0.75)';
        ctx.strokeStyle = `hsla(${Math.round(hue)}, 90%, 55%, 0.45)`;
        ctx.lineWidth = 1;
        this.drawRoundedRect(ctx, leftX, topY, barW, barH, radius, true, true);

        // Draw Ammo Fill (from bottom up)
        if (ammoPct > 0) {
          const fillH = Math.max(2, Math.round(barH * ammoPct));
          const fillY = topY + barH - fillH;
          ctx.fillStyle = ammoColor;
          if (clampedEnergy < 15 || clampedEnergy > 80) {
            ctx.shadowColor = ammoColor;
            ctx.shadowBlur = 4;
          }
          this.drawRoundedRect(ctx, leftX, fillY, barW, fillH, 1.5, true, false);
          ctx.shadowBlur = 0;
        }
      }

      // 2. SHIELD BAR (Screen-right of ship) - Only shown in Dual & Shield Only modes
      if (showShield) {
        const rightX = offsetX;
        // Directly reflects top HUD shield percentage (0% to 100%)
        const shieldPct = Math.max(0, Math.min(1, this.shieldEnergy / 100));
        const isShieldFull = shieldPct >= 0.99;
        const shieldColor = isShieldFull ? '#00f0ff' : '#38bdf8';

        // Draw Shield Track
        ctx.fillStyle = 'rgba(10, 15, 30, 0.75)';
        ctx.strokeStyle = isShieldFull ? 'rgba(0, 240, 255, 0.85)' : 'rgba(148, 163, 184, 0.4)';
        ctx.lineWidth = 1;
        this.drawRoundedRect(ctx, rightX, topY, barW, barH, radius, true, true);

        // Draw Shield Fill (from bottom up)
        if (shieldPct > 0) {
          const fillH = Math.max(2, Math.round(barH * shieldPct));
          const fillY = topY + barH - fillH;
          ctx.fillStyle = shieldColor;
          if (isShieldFull) {
            ctx.shadowColor = shieldColor;
            ctx.shadowBlur = 6;
          }
          this.drawRoundedRect(ctx, rightX, fillY, barW, fillH, 1.5, true, false);
          ctx.shadowBlur = 0;
        }
      }
    }

    draw(ctx, visualScale = 1.0) {
      if (!this.alive) return;
      ctx.save();
      ctx.translate(this.x, this.y);
      if (visualScale !== 1.0) {
        ctx.scale(visualScale, visualScale);
      }

      // 1. Invincibility forcefield bubble (Encompasses spaceship AND vertical status bars INSIDE)
      if (this.invincible) {
        ctx.save();
        const bubbleRadius = Math.round(this.width * 0.86);

        // Gentle, soft epilepsy-safe shield expiration warning (< ~1.0s / 60 frames remaining)
        // Strictly adheres to WCAG 2.1 (< 3 Hz threshold) with smooth sinusoidal breathing (no harsh strobe or stark contrast cuts)
        let auraAlpha = 0.13;
        let ringAlpha = 1.0;
        let innerRingAlpha = 0.45;

        if (!this.unlimitedShield && this.invincibleTimer <= 60) {
          // Smooth sine pulse at ~1.9 Hz (well below the 3 Hz safety threshold)
          const pulse = 0.5 + 0.5 * Math.sin((60 - this.invincibleTimer) * 0.20);
          auraAlpha = 0.05 + 0.12 * pulse;
          ringAlpha = 0.35 + 0.65 * pulse;
          innerRingAlpha = 0.15 + 0.35 * pulse;
        }

        const ringColor = `rgba(0, 240, 255, ${ringAlpha})`;

        // Forcefield aura fill
        ctx.fillStyle = `rgba(0, 240, 255, ${auraAlpha})`;
        ctx.beginPath();
        ctx.arc(0, 0, bubbleRadius, 0, Math.PI * 2);
        ctx.fill();

        // Glowing outer electric ring
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2;
        ctx.shadowColor = ringColor;
        ctx.shadowBlur = ringAlpha > 0.5 ? 12 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, bubbleRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Faint concentric interior resonance ring
        ctx.strokeStyle = `rgba(56, 189, 248, ${innerRingAlpha})`;
        ctx.lineWidth = 1;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, 0, bubbleRadius * 0.92, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
      }

      // 2. On-Ship Status Bars (drawn screen-vertical INSIDE the shield bubble)
      if (this.showStatusBars) {
        this.drawStatusBars(ctx);
      }

      // 3. Rotate coordinate system for the spaceship sprite and thruster plumes
      ctx.rotate((this.angle * Math.PI) / 180);

      // 4. Select sprite: use moving versions showing fire underneath when gas is pressed
      let sprite;
      const col = Spaceship.normalizeHexColor(this.customColor || (this.selectedSkin === 'blue' ? '#0211d0' : '#850101'));

      if (this.thrusting) {
        // Alternate between moving1 and moving2 for flame jet flicker
        const flicker = Math.floor(this.flameFrame / 5) % 2 === 0;
        const baseMoving = flicker ? this.sprites.redMoving1 : this.sprites.redMoving2;
        sprite = (col === '#850101' || col === '#ef4444') ? baseMoving : Spaceship.tintSprite(baseMoving, col);
      } else {
        sprite = (col === '#850101' || col === '#ef4444') ? this.sprites.redNormal : Spaceship.tintSprite(this.sprites.redNormal, col);
      }

      if (sprite && (sprite.complete || sprite instanceof HTMLCanvasElement) && (sprite.naturalWidth > 0 || sprite.width > 0)) {
        // Maintain the ship body size and extend the flame naturally underneath
        const sW = sprite.naturalWidth || sprite.width;
        const sH = sprite.naturalHeight || sprite.height;
        const aspect = sH / sW;
        const renderHeight = this.width * aspect;
        ctx.drawImage(
          sprite,
          -this.width / 2,
          -this.height / 2,
          this.width,
          renderHeight
        );
      } else {
        // Fallback vector ship if image is loading
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, -this.height / 2);
        ctx.lineTo(this.width / 2, this.height / 2);
        ctx.lineTo(0, this.height * 0.3);
        ctx.lineTo(-this.width / 2, this.height / 2);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }
  }

  // ============================================================================
  // UFO BULLET (Alien Violet Plasma Bolt)
  // ============================================================================
  class UFOBullet {
    constructor(x, y, dx, dy, targetType = 'player', aimMode = 'direct', defensiveColor = 'blue', sizeFactor = 1.0) {
      this.x = x;
      this.y = y;
      this.dx = dx;
      this.dy = dy;
      this.sizeFactor = sizeFactor;

      // Dynamic responsive scaling: never hardcode pixel sizes
      this.coreRadius = 3.5 * sizeFactor;
      this.visualRadius = 6.3 * sizeFactor; // Outer plasma body radius (~1.8x core) scaled dynamically
      this.collisionRadius = this.visualRadius; // Physical hitbox strictly matches rendered plasma
      this.radius = this.coreRadius;
      this.hit = false;
      this.targetType = targetType; // 'player' or 'rock'
      this.aimMode = aimMode; // 'direct' or 'predictive'
      this.defensiveColor = defensiveColor; // 'blue' (starboard) or 'red' (port)
      this.trail = [];
    }

    update(canvasWidth, canvasHeight) {
      this.trail.push({ x: this.x, y: this.y, alpha: 1.0 });
      if (this.trail.length > 5) this.trail.shift();
      for (const t of this.trail) t.alpha *= 0.72;

      this.x += this.dx;
      this.y += this.dy;

      if (
        this.x < -25 ||
        this.x > canvasWidth + 25 ||
        this.y < -25 ||
        this.y > canvasHeight + 25
      ) {
        this.hit = true;
      }
    }

    draw(ctx, visualScale = 1.0) {
      if (this.hit) return;
      ctx.save();
      if (visualScale !== 1.0) {
        ctx.translate(this.x, this.y);
        ctx.scale(visualScale, visualScale);
        ctx.translate(-this.x, -this.y);
      }

      let glowColor, outerColor, trailColor, coreColor;

      if (this.targetType === 'rock') {
        if (this.defensiveColor === 'red') {
          // Port CIWS bolt: Intense crimson laser (#ff0033 / #ff1744)
          glowColor = '#ff0033';
          outerColor = '#ff1744';
          trailColor = (a) => `rgba(255, 23, 68, ${a * 0.90})`;
          coreColor = '#ffebee';
        } else {
          // Starboard CIWS bolt: Exact photo royal blue from enemyship.png (#1761f2)
          glowColor = '#2563eb';
          outerColor = '#1761f2';
          trailColor = (a) => `rgba(23, 97, 242, ${a * 0.80})`;
          coreColor = '#ffffff';
        }
      } else if (this.aimMode === 'predictive') {
        // Offensive Predictive Lead: Alien Violet / Purple
        glowColor = '#c084fc';
        outerColor = '#e879f9';
        trailColor = (a) => `rgba(192, 132, 252, ${a * 0.45})`;
        coreColor = '#fdf4ff';
      } else {
        // Offensive Direct Shot: Emerald Green
        glowColor = '#00ff8e';
        outerColor = '#00ff9d';
        trailColor = (a) => `rgba(0, 255, 142, ${a * 0.45})`;
        coreColor = '#f0fdf4';
      }

      // Plasma trail
      for (let i = 0; i < this.trail.length; i++) {
        const t = this.trail[i];
        ctx.fillStyle = trailColor(t.alpha);
        ctx.beginPath();
        ctx.arc(t.x, t.y, this.coreRadius * (0.6 + (i / this.trail.length) * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      // Radiant outer glow
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 10;
      ctx.fillStyle = outerColor;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.visualRadius, 0, Math.PI * 2);
      ctx.fill();

      // Incandescent bright core
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.coreRadius * 0.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  // ============================================================================
  // UFO (EVIL SHIP) CLASS
  // Uses enemyship.png with exact 20-point collision polygon & Unified Context Steering
  // ============================================================================
  class UFO {
    constructor(canvas, soundFx, particleSystem, difficulty = 'medium', ship = null, rocks = []) {
      this.canvas = canvas;
      this.soundFx = soundFx;
      this.particles = particleSystem;
      this.difficulty = difficulty;
      this.ship = ship;

      this.sprite = new Image();
      this.sprite.src = 'images/enemyship.png';

      this.recalculateSize();

      /*
      // Smart safe perimeter spawn selection (commented out per user request):
      const candidates = [
        // Left edge (top-left & bottom-left)
        { x: -this.width, y: this.canvas.height * 0.30, dx: this.vCruise, dy: 0.15 * this.vCruise },
        { x: -this.width, y: this.canvas.height * 0.70, dx: this.vCruise, dy: -0.15 * this.vCruise },
        // Right edge (top-right & bottom-right)
        { x: this.canvas.width + this.width, y: this.canvas.height * 0.30, dx: -this.vCruise, dy: 0.15 * this.vCruise },
        { x: this.canvas.width + this.width, y: this.canvas.height * 0.70, dx: -this.vCruise, dy: -0.15 * this.vCruise },
        // Top edge (left flank & right flank, avoiding top-center HUD)
        { x: this.canvas.width * 0.20, y: -this.height, dx: 0.15 * this.vCruise, dy: this.vCruise },
        { x: this.canvas.width * 0.80, y: -this.height, dx: -0.15 * this.vCruise, dy: this.vCruise },
        // Bottom edge (left flank & right flank)
        { x: this.canvas.width * 0.25, y: this.canvas.height + this.height, dx: 0.15 * this.vCruise, dy: -this.vCruise },
        { x: this.canvas.width * 0.75, y: this.canvas.height + this.height, dx: -0.15 * this.vCruise, dy: -this.vCruise }
      ];

      // Shuffle candidates slightly for organic randomness when space is clear
      candidates.sort(() => Math.random() - 0.5);

      let bestCand = candidates[0];
      let maxDistToNearestRock = -1;

      for (let c = 0; c < candidates.length; c++) {
        const cand = candidates[c];
        let minDist = 99999;
        for (let i = 0; i < rocks.length; i++) {
          const r = rocks[i];
          if (r.popped) continue;
          const d = Math.hypot(r.x - cand.x, r.y - cand.y);
          if (d < minDist) minDist = d;
        }
        if (minDist > maxDistToNearestRock) {
          maxDistToNearestRock = minDist;
          bestCand = cand;
        }
      }

      this.x = bestCand.x;
      this.y = bestCand.y;
      this.dx = bestCand.dx;
      this.dy = bestCand.dy;
      */

      // Classic random perimeter spawn:
      const side = Math.floor(Math.random() * 4);
      if (side === 0) {
        // Left
        this.x = -this.width;
        this.y = this.canvas.height * (0.2 + Math.random() * 0.6);
        this.dx = this.vCruise;
        this.dy = (Math.random() - 0.5) * this.vCruise;
      } else if (side === 1) {
        // Right
        this.x = this.canvas.width + this.width;
        this.y = this.canvas.height * (0.2 + Math.random() * 0.6);
        this.dx = -this.vCruise;
        this.dy = (Math.random() - 0.5) * this.vCruise;
      } else if (side === 2) {
        // Top - flank spawns
        const leftZone = Math.random() < 0.5;
        this.x = leftZone
          ? this.canvas.width * (0.08 + Math.random() * 0.22)
          : this.canvas.width * (0.70 + Math.random() * 0.22);
        this.y = -this.height;
        this.dx = (Math.random() - 0.5) * this.vCruise;
        this.dy = this.vCruise;
      } else {
        // Bottom
        this.x = this.canvas.width * (0.2 + Math.random() * 0.6);
        this.y = this.canvas.height + this.height;
        this.dx = (Math.random() - 0.5) * this.vCruise;
        this.dy = -this.vCruise;
      }

      this.drawAngle = 0;
      this.alive = true;
      this.lifetime = 0;
      this.maxLifetime = 1500; // ~25 seconds at 60fps
      this.exiting = false;

      // Spawn Protection / Deflector Shield:
      // Protects the UFO for ~1.3 seconds upon entry so asteroids cannot instantly crush it on arrival
      this.spawnProtectionTimer = 80;

      // Steering State (Unified Algorithm 2)
      this.currentHeadingIndex = 0;
      this.orbitDirection = Math.random() < 0.5 ? 1 : -1;
      this.orbitTimer = 0;
      this.orbitDuration = 300 + Math.random() * 200;
      this.emergencyOverdrive = false;
      this.emergencyAlertTimer = 0;
      this.jinkTimer = 0;
      this.defenseJinkTimer = 0;
      this.telegraphDuration = 22;

      // -------------------------------------------------------------
      // DUAL-CHANNEL WEAPON SYSTEM
      // Channel 1: Offensive Laser Cannon (Player Hunting)
      // Channel 2: Defensive Point-Defense CIWS (Asteroid Survival)
      // -------------------------------------------------------------
      // 1. Offensive Laser Cannon (Deliberate, enjoyable player combat rhythm - tuned to 0.7x frequency)
      this.shootTimer = 0;
      this.shootInterval = difficulty === 'hard' ? 121 : difficulty === 'easy' ? 200 : 157;
      this.telegraphTimer = 0;
      this.nextAimMode = Math.random() < 0.5 ? 'predictive' : 'direct';

      // 2. Defensive Point-Defense CIWS (Dual Port/Starboard interceptors)
      // Arm immediately upon entry so the saucer can vaporize any asteroid in its path on tick 1!
      this.defenseInterval = 45; // Responsive ~0.75s defensive cadence
      this.defenseTimer = this.defenseInterval;
      this.leftDefenseFlashTimer = 0; // Port Red light flash timer
      this.rightDefenseFlashTimer = 0; // Starboard Blue light flash timer
    }

    // Evasive turn agility scales dynamically by difficulty:
    // Easy: 0.30, Medium: 0.40, Hard: 0.50 (cruising remains smooth at 0.10)
    getEvasiveAgility() {
      const agilityTable = {
        easy: 0.30,
        medium: 0.40,
        hard: 0.50,
        expert: 0.60,
        nightmare: 0.70
      };
      return agilityTable[this.difficulty] ?? 0.40;
    }

    // Evasive thruster overdrive boost scales by difficulty:
    // Easy: 1.25x, Medium: 1.40x, Hard: 1.55x (smooth & organic, avoiding unnatural warping)
    getBoostMultiplier() {
      const boostTable = {
        easy: 1.25,
        medium: 1.40,
        hard: 1.55,
        expert: 1.70,
        nightmare: 1.85
      };
      return boostTable[this.difficulty] ?? 1.40;
    }

    recalculateSize(customCanvasWidth, customCanvasHeight) {
      const cw = customCanvasWidth || this.canvas.width;
      const ch = customCanvasHeight || this.canvas.height;
      const dScreen = Math.min(cw, ch);
      const isPortrait = (ch > cw) || (ch <= 260 && cw <= 480);
      const shipScale = (this.ship && this.ship.scalePercent)
        ? this.ship.scalePercent
        : parseInt(localStorage.getItem('spaceship_flight_ship_scale') || '100', 10);

      // UFO scales proportionally with player ship scale (70% - 130%):
      // Scaling down proportionally on mobile avoids an oversized enemy dominating small screens.
      const scaleFactor = Math.max(70, Math.min(130, shipScale)) / 130;
      let baseMaxW;
      if (isPortrait) {
        baseMaxW = Math.max(34, Math.min(45, dScreen * 0.18));
      } else if (dScreen < 500) {
        baseMaxW = Math.max(54, Math.min(72, dScreen * 0.16));
      } else {
        baseMaxW = Math.max(72, Math.min(144, dScreen * 0.17));
      }

      this.width = Math.round(baseMaxW * scaleFactor);
      this.height = this.width;
      this.radius = this.width * 0.463;

      this.vCruise = (0.22 * dScreen) / 60;
      this.vBoost = this.vCruise * this.getBoostMultiplier();
      this.vLaser = (0.85 * dScreen) / 60;
    }

    // Exact 20-point boundary polygon tracing enemyship.png
    getTransformedPoints() {
      const rad = (this.drawAngle * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const w = this.width;
      const h = this.height;

      const localPts = [
        // Upper Cockpit Dome
        { x:  0.000 * w, y: -0.250 * h }, // 1. Dome Apex Top
        { x:  0.141 * w, y: -0.244 * h }, // 2. Dome Top Right Slope
        { x:  0.244 * w, y: -0.206 * h }, // 3. Dome Upper-Right Corner
        { x:  0.306 * w, y: -0.141 * h }, // 4. Dome Right Flank
        { x:  0.325 * w, y: -0.031 * h }, // 5. Dome Base / Saucer Transition
        // Lower Saucer Disc
        { x:  0.400 * w, y: +0.016 * h }, // 6. Saucer Upper Flange Right
        { x:  0.463 * w, y: +0.094 * h }, // 7. Saucer Equator Outer Tip Right
        { x:  0.400 * w, y: +0.172 * h }, // 8. Saucer Lower Flange Right
        { x:  0.325 * w, y: +0.206 * h }, // 9. Saucer Bottom Curve Right
        { x:  0.213 * w, y: +0.244 * h }, // 10. Saucer Keel Corner Right
        { x:  0.000 * w, y: +0.250 * h }, // 11. Saucer Keel Center Bottom
        // Mirrored Left Flank
        { x: -0.213 * w, y: +0.244 * h }, // 12. Saucer Keel Corner Left
        { x: -0.325 * w, y: +0.206 * h }, // 13. Saucer Bottom Curve Left
        { x: -0.400 * w, y: +0.172 * h }, // 14. Saucer Lower Flange Left
        { x: -0.463 * w, y: +0.094 * h }, // 15. Saucer Equator Outer Tip Left
        { x: -0.400 * w, y: +0.016 * h }, // 16. Saucer Upper Flange Left
        { x: -0.325 * w, y: -0.031 * h }, // 17. Dome Base / Saucer Transition
        { x: -0.306 * w, y: -0.141 * h }, // 18. Dome Left Flank
        { x: -0.244 * w, y: -0.206 * h }, // 19. Dome Upper-Left Corner
        { x: -0.141 * w, y: -0.244 * h }  // 20. Dome Top Left Slope
      ];

      return localPts.map((pt) => ({
        x: this.x + (pt.x * cos - pt.y * sin),
        y: this.y + (pt.x * sin + pt.y * cos)
      }));
    }

    containsPoint(px, py) {
      const pts = this.getTransformedPoints();
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i].x, yi = pts[i].y;
        const xj = pts[j].x, yj = pts[j].y;
        const intersect = (yi > py !== yj > py) &&
          (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    }

    containsBullet(bullet) {
      const bRadius = bullet.collisionRadius || bullet.radius || 3;
      const rSq = bRadius * bRadius;

      const p1x = bullet.x;
      const p1y = bullet.y;
      const relDx = (bullet.dx !== undefined ? bullet.dx : 0) - (this.dx || 0);
      const relDy = (bullet.dy !== undefined ? bullet.dy : 0) - (this.dy || 0);
      const p0x = p1x - relDx;
      const p0y = p1y - relDy;
      const midX = (p0x + p1x) * 0.5;
      const midY = (p0y + p1y) * 0.5;

      const distSq = (this.x - midX) ** 2 + (this.y - midY) ** 2;
      const maxR = this.width * 0.55;
      const stepLen = Math.hypot(relDx, relDy);
      if (distSq > (maxR + bRadius + stepLen * 0.5) ** 2) return false;

      if (this.containsPoint(p1x, p1y) || this.containsPoint(p0x, p0y) || this.containsPoint(midX, midY)) return true;

      const pts = this.getTransformedPoints();
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        if (segToSegDistSq(p0x, p0y, p1x, p1y, pts[j].x, pts[j].y, pts[i].x, pts[i].y) <= rSq) {
          return true;
        }
      }
      return false;
    }

    collidesWithShip(ship) {
      const distSq = (this.x - ship.x) ** 2 + (this.y - ship.y) ** 2;
      const maxDist = this.width * 0.5 + ship.width * 0.5;
      if (distSq > maxDist * maxDist) return false;

      const ufoPts = this.getTransformedPoints();
      const shipPts = ship.getTransformedPoints();

      for (let i = 0, j = ufoPts.length - 1; i < ufoPts.length; j = i++) {
        const ux1 = ufoPts[j].x, uy1 = ufoPts[j].y;
        const ux2 = ufoPts[i].x, uy2 = ufoPts[i].y;
        for (let k = 0, m = shipPts.length - 1; k < shipPts.length; m = k++) {
          const sx1 = shipPts[m].x, sy1 = shipPts[m].y;
          const sx2 = shipPts[k].x, sy2 = shipPts[k].y;
          if (this.segmentsIntersect(ux1, uy1, ux2, uy2, sx1, sy1, sx2, sy2)) {
            return true;
          }
        }
      }

      if (this.containsPoint(ship.x, ship.y) || ship.containsPoint(this.x, this.y)) {
        return true;
      }
      return false;
    }

    segmentsIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
      const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
      if (Math.abs(d) < 0.00001) return false;
      const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
      const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / d;
      return t >= 0 && t <= 1 && u >= 0 && u <= 1;
    }

    update(player, rocks, ufoBullets) {
      if (!this.alive) return false;
      if (player) {
        this.ship = player;
      }

      this.lifetime++;
      if (this.lifetime > this.maxLifetime) {
        this.exiting = true;
      }

      // Check off-screen despawn if exiting
      if (this.exiting) {
        if (
          this.x < -this.width * 2 ||
          this.x > this.canvas.width + this.width * 2 ||
          this.y < -this.height * 2 ||
          this.y > this.canvas.height + this.height * 2
        ) {
          this.alive = false;
          return false;
        }
      }

      if (this.jinkTimer > 0) this.jinkTimer--;
      if (this.defenseJinkTimer > 0) this.defenseJinkTimer--;
      if (this.emergencyAlertTimer > 0) this.emergencyAlertTimer--;
      if (this.spawnProtectionTimer > 0) this.spawnProtectionTimer--;

      // Orbit direction toggle
      this.orbitTimer++;
      if (this.orbitTimer > this.orbitDuration) {
        this.orbitTimer = 0;
        this.orbitDirection *= -1;
      }

      // -------------------------------------------------------------
      // UNIFIED 16-RAY CONTEXT STEERING (Algorithm 2 - Enhanced Avoidance)
      // -------------------------------------------------------------
      const dScreen = Math.min(this.canvas.width, this.canvas.height);
      const R_radar = Math.max(180, 8.0 * this.radius);

      // 1. Threat assessment for rocks within radar range using closed-form CPA kinematics
      const threats = [];
      this.emergencyOverdrive = false;

      for (let i = 0; i < rocks.length; i++) {
        const rock = rocks[i];
        if (rock.popped) continue;

        const relX = rock.x - this.x;
        const relY = rock.y - this.y;
        const dist = Math.hypot(relX, relY);

        if (dist < R_radar + rock.radius) {
          const relVx = rock.dx - this.dx;
          const relVy = rock.dy - this.dy;
          const vClosing = -(relX * relVx + relY * relVy) / (dist || 1);
          const clearance = this.radius + rock.radius + 0.45 * this.radius;

          // Closed-form Closest Point of Approach (t_CPA, d_CPA) in relative frame
          const cpa = computeCPA(relX, relY, relVx, relVy);
          const tCPAFrames = cpa.tCPA;
          const dCPA = cpa.dCPA;
          const threatensCorridor = dCPA < clearance * 1.45;

          // Kinematic time-to-impact urgency (Inverse-Square Law: U = 1 / t_impact^2)
          // Uses exact boundary contact time along the CPA corridor when closing
          let urgencyKinematic = 0;
          let tImpact = 5.0;
          if (vClosing > 0.05 && tCPAFrames > 0) {
            const chordHalf = dCPA < clearance
              ? Math.sqrt(Math.max(0, clearance * clearance - dCPA * dCPA)) / Math.max(0.05, cpa.vRelMag)
              : 0;
            const contactFrames = Math.max(0.5, tCPAFrames - chordHalf);
            tImpact = contactFrames / 60; // in SECONDS!
            const lateralWeight = threatensCorridor
              ? 1.0
              : Math.max(0, 1.0 - (dCPA - clearance) / (clearance * 1.5));
            urgencyKinematic = (1.0 / Math.max(0.04, tImpact * tImpact)) * lateralWeight;
          }

          // Static spatial proximity urgency (quadratic ramp: close rocks are inherently dangerous)
          const proximityFactor = Math.max(0, 1.0 - dist / (R_radar + rock.radius));
          const urgencyProximity = (proximityFactor * proximityFactor) * 3.5;

          const urgency = Math.max(urgencyKinematic, urgencyProximity);

          threats.push({
            rock,
            relX,
            relY,
            dist,
            urgency,
            clearance,
            tImpact,
            vClosing,
            tCPAFrames,
            dCPA,
            threatensCorridor
          });

          // Calibrated emergency detection: only trigger if closing on a true collision corridor (d_CPA < clearance * 1.35)
          if (vClosing > 0.3 && threatensCorridor && (tImpact < 0.70 || (dist < clearance * 1.35 && tImpact < 1.1))) {
            this.emergencyOverdrive = true;
            this.emergencyAlertTimer = 18; // Flashes left red warning strobe
          }
        }
      }

      // 2. Tactical Interest Variables
      const pDx = player.x - this.x;
      const pDy = player.y - this.y;
      const pDist = Math.hypot(pDx, pDy) || 1;
      const uPlayerX = pDx / pDist;
      const uPlayerY = pDy / pDist;
      const uPerpX = -uPlayerY;
      const uPerpY = uPlayerX;

      const D_tactical = 0.40 * dScreen;
      const tanhDist = Math.tanh((pDist - D_tactical) / (0.18 * dScreen));

      // Boundary soft cushion
      const margin = 0.12 * dScreen;
      let repelX = 0, repelY = 0;
      if (!this.exiting) {
        if (this.x < margin) repelX += (margin - this.x) / margin;
        if (this.x > this.canvas.width - margin) repelX -= (this.x - (this.canvas.width - margin)) / margin;
        if (this.y < margin) repelY += (margin - this.y) / margin;
        if (this.y > this.canvas.height - margin) repelY -= (this.y - (this.canvas.height - margin)) / margin;
      }

      // Directional inertia vector (anti-jitter)
      const currentSpeed = Math.hypot(this.dx, this.dy);
      let vNormX = 1, vNormY = 0;
      if (currentSpeed > 0.1) {
        vNormX = this.dx / currentSpeed;
        vNormY = this.dy / currentSpeed;
      } else {
        const rad = (this.drawAngle * Math.PI) / 180;
        vNormX = Math.cos(rad);
        vNormY = Math.sin(rad);
      }

      // 3. Evaluate 16 Candidate Rays
      const N = 16;
      const rayScores = [];
      const dangerScores = [];

      for (let k = 0; k < N; k++) {
        const angle = (k * 2 * Math.PI) / N;
        const dkX = Math.cos(angle);
        const dkY = Math.sin(angle);

        // Danger Score D(k)
        let rayDanger = 0;
        for (let t = 0; t < threats.length; t++) {
          const threat = threats[t];
          
          // 1. Static Raycast Penetration (forward half-space obstacles)
          const proj = threat.relX * dkX + threat.relY * dkY;
          if (proj > -this.radius * 0.4 && proj < R_radar) {
            const closestDist = Math.hypot(threat.relX - proj * dkX, threat.relY - proj * dkY);
            if (closestDist < threat.clearance) {
              const penetration = 1.0 - closestDist / threat.clearance;
              // Distance weight: obstacles closer along the ray are significantly more urgent
              const distanceWeight = Math.max(0.2, 1.0 - Math.max(0, proj) / R_radar);
              rayDanger += threat.urgency * (penetration * penetration) * distanceWeight * 2.5;
            }
          }

          // 2. Dynamic Trajectory / Velocity-Obstacle Collision Check:
          // Prevents trying to "outrun" a fast rock along its approach corridor!
          // If the rock is closing and UFO flies along ray dk with speed vBoost:
          if (threat.vClosing > 0.1) {
            const ufoVx = dkX * this.vBoost;
            const ufoVy = dkY * this.vBoost;
            const relVx = threat.rock.dx - ufoVx;
            const relVy = threat.rock.dy - ufoVy;
            const vRelSq = relVx * relVx + relVy * relVy;

            // Is the rock closing on the UFO along this candidate trajectory?
            const relDot = threat.relX * relVx + threat.relY * relVy;
            if (relDot < 0 && vRelSq > 1e-4) {
              const tCloseFrames = -relDot / vRelSq;
              if (tCloseFrames > 0 && tCloseFrames < 75) { // within 1.25 seconds
                const closestDistSq = (threat.relX + relVx * tCloseFrames) ** 2 + (threat.relY + relVy * tCloseFrames) ** 2;
                const clearSq = threat.clearance * threat.clearance;
                if (closestDistSq < clearSq) {
                  const dMin = Math.sqrt(closestDistSq);
                  const pen = 1.0 - dMin / threat.clearance;
                  rayDanger += threat.urgency * (pen * pen) * 4.0;
                }
              }
            }
          }
        }
        dangerScores[k] = rayDanger;
      }

      // -------------------------------------------------------------
      // IMMINENT THREAT OVERRIDE:
      // An imminent asteroid threat unconditionally outweighs any attraction/repulsion to the ship.
      // If any rock is on a collision course or in the danger bubble, player combat drives are 100% extinguished.
      // -------------------------------------------------------------
      const hasImminentThreat = threats.some(t =>
        t.vClosing > 0.3 && t.threatensCorridor && (t.urgency > 1.8 || (t.dist < t.clearance * 1.5 && t.tImpact < 1.0))
      );
      const currentHeadingDanger = dangerScores[this.currentHeadingIndex] || 0;
      const isFacingDanger = hasImminentThreat || currentHeadingDanger > 0.12;

      // Pure evasion: 0% player attraction, 0% flanking, 0% forward inertia when an asteroid is near!
      const wPlayer = isFacingDanger ? 0.0 : 0.8;
      const wFlank = isFacingDanger ? 0.0 : 0.6;
      const inertiaWeight = isFacingDanger ? 0.0 : 0.7;

      for (let k = 0; k < N; k++) {
        const angle = (k * 2 * Math.PI) / N;
        const dkX = Math.cos(angle);
        const dkY = Math.sin(angle);
        const rayDanger = dangerScores[k];

        // Tactical Interest I(k)
        const I_player = tanhDist * (dkX * uPlayerX + dkY * uPlayerY);
        const I_flank = this.orbitDirection * (dkX * uPerpX + dkY * uPerpY);
        const I_boundary = (dkX * repelX + dkY * repelY);
        const I_inertia = (dkX * vNormX + dkY * vNormY);

        const I_k = wPlayer * I_player + wFlank * I_flank + 1.6 * I_boundary + inertiaWeight * I_inertia;

        // Imminent asteroid threat completely outweighs attraction:
        // Any ray with danger receives an absolute barrier penalty (-100.0) so that
        // completely clear rays (rayDanger === 0) will unconditionally beat rays heading into rocks!
        let totalScore = I_k;
        if (rayDanger > 0) {
          totalScore = -100.0 - (rayDanger * 25.0);
        }

        rayScores.push({ index: k, dkX, dkY, score: totalScore, danger: rayDanger });
      }

      // 4. Heading selection with Responsive Hysteresis
      let best = rayScores[0];
      for (let k = 1; k < N; k++) {
        if (rayScores[k].score > best.score) {
          best = rayScores[k];
        }
      }

      const currentRay = rayScores[this.currentHeadingIndex] || rayScores[0];
      if (best.index !== this.currentHeadingIndex) {
        // Zero stubbornness if danger exists on current path or if alternative is safer!
        const hasDangerAhead = currentRay.danger > 0.001;
        const saferAlternative = best.danger < currentRay.danger;
        const significantlyBetter = best.score > currentRay.score + 0.15;

        if (hasDangerAhead || saferAlternative || significantlyBetter) {
          this.currentHeadingIndex = best.index;
        }
      }

      const chosenRay = rayScores[this.currentHeadingIndex];

      // 5. Physical Velocity Steering (Scaled Agility & Active Retro-Braking)
      const isEvasive = this.emergencyOverdrive || (isFacingDanger && chosenRay.danger > 0.05) || currentRay.danger > 0.12;
      let targetSpeed = isEvasive ? this.vBoost : this.vCruise;

      // Active Retro-Braking / Momentum Cancellation:
      // Decisively dump old momentum so the UFO jerks onto the new heading without sliding
      const dotChosenVel = (chosenRay.dkX * this.dx + chosenRay.dkY * this.dy) / (currentSpeed || 1);
      const isReversing = dotChosenVel < -0.15;
      const isBoxedIn = chosenRay.danger > 0.25;

      if (isBoxedIn) {
        // Trapped with hazards on all sides: cut speed immediately to minimize collision energy
        targetSpeed = 0;
        this.dx *= 0.70;
        this.dy *= 0.70;
      } else if (isReversing) {
        // Aggressive counter-thrust to cancel old diagonal drift before accelerating into the reverse vector
        this.dx *= 0.60;
        this.dy *= 0.60;
      }

      const targetDx = chosenRay.dkX * targetSpeed;
      const targetDy = chosenRay.dkY * targetSpeed;

      // Turn agility scales dynamically by difficulty:
      // Easy: 0.30, Medium: 0.40, Hard: 0.50 (cruising remains 0.10)
      const turnAgility = isEvasive ? this.getEvasiveAgility() : 0.10;
      this.dx += (targetDx - this.dx) * turnAgility;
      this.dy += (targetDy - this.dy) * turnAgility;

      this.x += this.dx;
      this.y += this.dy;

      // Subtle banking tilt (-15 deg to +15 deg)
      const targetBank = Math.max(-15, Math.min(15, this.dx * 3.5));
      this.drawAngle += (targetBank - this.drawAngle) * 0.12;

      // Soft boundary clamp if not exiting
      if (!this.exiting) {
        if (this.x < this.radius) { this.x = this.radius; this.dx = Math.abs(this.dx) * 0.8; }
        if (this.x > this.canvas.width - this.radius) { this.x = this.canvas.width - this.radius; this.dx = -Math.abs(this.dx) * 0.8; }
        if (this.y < this.radius) { this.y = this.radius; this.dy = Math.abs(this.dy) * 0.8; }
        if (this.y > this.canvas.height - this.radius) { this.y = this.canvas.height - this.radius; this.dy = -Math.abs(this.dy) * 0.8; }
      }

      // -------------------------------------------------------------
      // DUAL-CHANNEL WEAPON SYSTEM
      // Channel 1: Defensive Point-Defense (CIWS)
      // Channel 2: Offensive Laser Cannon (Player Hunting)
      // -------------------------------------------------------------

      // -------------------------------------------------------------
      // CHANNEL 1: DEFENSIVE POINT-DEFENSE (CIWS)
      // Dual-Sided CIWS: Port (Red) on Left Flank, Starboard (Blue) on Right Flank
      // Reliably destroys imminent closing asteroids before they crush the saucer!
      // -------------------------------------------------------------
      this.defenseTimer++;
      if (this.leftDefenseFlashTimer > 0) this.leftDefenseFlashTimer--;
      if (this.rightDefenseFlashTimer > 0) this.rightDefenseFlashTimer--;

      let emergencyRock = null;
      let lowestDist = 180;

      for (let t = 0; t < threats.length; t++) {
        const th = threats[t];
        // Closing towards UFO along an actual collision corridor and within interception range (~160px)
        const isClosing = th.vClosing > 0.15 && th.threatensCorridor;
        const isWithinRange = th.dist < Math.max(160, th.clearance * 2.2);
        const isDangerous = th.tImpact < 1.30 || th.dist < th.clearance * 1.8;

        if (isClosing && isWithinRange && isDangerous && th.dist < lowestDist) {
          lowestDist = th.dist;
          emergencyRock = th;
        }
      }

      if (emergencyRock && this.defenseTimer >= this.defenseInterval) {
        this.defenseTimer = 0;
        const rad = (this.drawAngle * Math.PI) / 180;
        const cosA = Math.cos(rad);
        const sinA = Math.sin(rad);

        // Determine Port (Left) vs Starboard (Right) flank in saucer frame, then solve exact quadratic intercept from emitter muzzle
        const prelimLocalX = emergencyRock.relX * cosA + emergencyRock.relY * sinA;
        const isPort = prelimLocalX < 0;
        const emitterOffsetX = isPort ? -0.2656 * this.width : 0.2656 * this.width;
        const emitterOffsetY = 0.1094 * this.height;
        const muzzleX = this.x + (emitterOffsetX * cosA - emitterOffsetY * sinA);
        const muzzleY = this.y + (emitterOffsetX * sinA + emitterOffsetY * cosA);

        const intercept = solveBallisticIntercept(
          muzzleX,
          muzzleY,
          emergencyRock.rock.x,
          emergencyRock.rock.y,
          emergencyRock.rock.dx,
          emergencyRock.rock.dy,
          this.vLaser,
          0
        );
        const bVx = intercept.dirX * this.vLaser;
        const bVy = intercept.dirY * this.vLaser;

        const bulletScale = getScreenScale(this.canvas);
        if (isPort) {
          // Left (Port) Red emitter & light flash
          ufoBullets.push(new UFOBullet(muzzleX, muzzleY, bVx, bVy, 'rock', 'direct', 'red', bulletScale));
          this.leftDefenseFlashTimer = 22;
        } else {
          // Right (Starboard) Blue emitter & light flash
          ufoBullets.push(new UFOBullet(muzzleX, muzzleY, bVx, bVy, 'rock', 'direct', 'blue', bulletScale));
          this.rightDefenseFlashTimer = 22;
        }

        this.soundFx.playUFOLaser();
        // Trigger defensive jink
        this.jinkTimer = 18;
      }

      // -------------------------------------------------------------
      // CHANNEL 2: OFFENSIVE LASER CANNON (Player Hunting)
      // Deliberate combat cadence with telegraph glow & Gaussian near-miss spread
      // -------------------------------------------------------------
      this.shootTimer++;
      const telegraphDuration = this.telegraphDuration || 22;

      // When telegraph begins, lock in the targeting mode so the center light telegraphs it!
      if (this.shootTimer === this.shootInterval - telegraphDuration) {
        this.nextAimMode = Math.random() < 0.5 ? 'predictive' : 'direct';
      }

      if (this.shootTimer >= this.shootInterval - telegraphDuration) {
        this.telegraphTimer = this.shootInterval - this.shootTimer;
      } else {
        this.telegraphTimer = 0;
      }

      if (this.shootTimer >= this.shootInterval) {
        this.shootTimer = 0;
        this.telegraphTimer = 0;

        const rad = (this.drawAngle * Math.PI) / 180;
        const cosA = Math.cos(rad);
        const sinA = Math.sin(rad);
        const centerMuzzleX = this.x + (0.0156 * this.width * cosA - 0.1406 * this.height * sinA);
        const centerMuzzleY = this.y + (0.0156 * this.width * sinA + 0.1406 * this.height * cosA);

        // Exact Quadratic Ballistic Intercept (predictive) or direct line-of-sight from center emitter muzzle
        let baseAimAngle;
        if (this.nextAimMode === 'predictive') {
          const intercept = solveBallisticIntercept(
            centerMuzzleX,
            centerMuzzleY,
            player.x,
            player.y,
            player.dx || 0,
            player.dy || 0,
            this.vLaser,
            0
          );
          baseAimAngle = intercept.angleRad;
        } else {
          baseAimAngle = Math.atan2(player.y - centerMuzzleY, player.x - centerMuzzleX);
        }

        // Box-Muller Gaussian angular dispersion for organic near-miss thrills
        const sigmaDeg = this.difficulty === 'hard' ? 4.5 : this.difficulty === 'easy' ? 11.5 : 7.5;
        const sigmaRad = (sigmaDeg * Math.PI) / 180;
        const u1 = Math.max(1e-6, Math.random());
        const u2 = Math.random();
        const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
        const angleOffset = Math.max(-2.2 * sigmaRad, Math.min(2.2 * sigmaRad, z0 * sigmaRad));

        const aimAngle = baseAimAngle + angleOffset;
        const bVx = Math.cos(aimAngle) * this.vLaser;
        const bVy = Math.sin(aimAngle) * this.vLaser;

        const bulletScale = getScreenScale(this.canvas);
        ufoBullets.push(new UFOBullet(centerMuzzleX, centerMuzzleY, bVx, bVy, 'player', this.nextAimMode, 'blue', bulletScale));
        this.soundFx.playUFOLaser();
        this.jinkTimer = 25;
      }

      return true;
    }

    draw(ctx, visualScale = 1.0) {
      if (!this.alive) return;
      ctx.save();
      ctx.translate(this.x, this.y);
      if (visualScale !== 1.0) {
        ctx.scale(visualScale, visualScale);
      }
      ctx.rotate((this.drawAngle * Math.PI) / 180);

      // Draw sprite (enemyship.png)
      if (this.sprite.complete && this.sprite.naturalWidth > 0) {
        // Visual center is at y = 14.0 in 32x32 sprite
        ctx.drawImage(this.sprite, -this.width / 2, -this.height * (14.0 / 32.0), this.width, this.height);
      } else {
        // Fallback saucer vector
        ctx.fillStyle = '#6b7280';
        ctx.beginPath();
        ctx.ellipse(0, 0, this.width * 0.46, this.height * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.ellipse(0, -this.height * 0.12, this.width * 0.28, this.height * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // -------------------------------------------------------------
      // DIEGETIC HULL LIGHT SYSTEM (Exact Mathematical Sprite Alignment)
      // On the 32x32 sprite drawn at (-w/2, -h * 14/32):
      //   Left Light:   (-0.2656 * w, 0.1094 * h)
      //   Middle Light: ( 0.0156 * w, 0.1406 * h)
      //   Right Light:  ( 0.2656 * w, 0.1094 * h)
      // -------------------------------------------------------------
      const w = this.width;
      const h = this.height;
      const lightRadius = w * 0.048; // Glowing circular bead matching user's preferred purple size

      // 1 & 3. DANGER HAZARD STROBE (Red and Blue flash TOGETHER on danger!)
      const isEmergency = this.emergencyAlertTimer > 0 || this.emergencyOverdrive;
      let emergencyGlow = 0;
      if (isEmergency) {
        const flashPhase = (this.emergencyAlertTimer > 0)
          ? Math.sin((this.emergencyAlertTimer / 18) * Math.PI * 3)
          : Math.sin(this.lifetime * 0.35);
        emergencyGlow = Math.max(0, flashPhase);
      }

      // 1. LEFT RED LIGHT: Danger Hazard Strobe & Port Defensive CIWS Flash
      const leftX = -0.2656 * w;
      const leftY = 0.1094 * h;
      const leftCiwsPulse = this.leftDefenseFlashTimer > 0 ? (this.leftDefenseFlashTimer / 22) : 0;
      const redGlow = Math.max(emergencyGlow, leftCiwsPulse);

      if (redGlow > 0.05) {
        ctx.save();
        ctx.shadowColor = '#ff1744';
        ctx.shadowBlur = 12 * redGlow;
        ctx.fillStyle = `rgba(255, 23, 68, ${0.95 * redGlow})`;
        ctx.beginPath();
        ctx.arc(leftX, leftY, lightRadius * (0.95 + 0.25 * redGlow), 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 240, 240, ${0.98 * redGlow})`;
        ctx.beginPath();
        ctx.arc(leftX, leftY, lightRadius * 0.45 * redGlow, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. MIDDLE LIGHT: Primary Cannon Telegraph (Green = Direct, Purple = Predictive)
      // Exactly one middle light! Both green & purple are identical, circular, and centered!
      const midX = 0.0156 * w;
      const midY = 0.1406 * h;
      if (this.telegraphTimer > 0) {
        const pulse = Math.sin((this.telegraphTimer / (this.telegraphDuration || 22)) * Math.PI);
        const isPredictive = this.nextAimMode === 'predictive';
        const lightColor = isPredictive ? '#c084fc' : '#00ff8e';
        const coreColor = isPredictive ? '#fdf4ff' : '#f0fdf4';

        ctx.save();
        ctx.shadowColor = lightColor;
        ctx.shadowBlur = 12 * pulse;

        // Glowing circular bead (equal size and shape for both green and purple!)
        ctx.fillStyle = lightColor;
        ctx.beginPath();
        ctx.arc(midX, midY, lightRadius * (0.95 + 0.25 * pulse), 0, Math.PI * 2);
        ctx.fill();

        // Incandescent center core highlight
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(midX, midY, lightRadius * 0.45 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. RIGHT BLUE LIGHT: Danger Hazard Strobe & Starboard Defensive CIWS Flash
      // Flashes together with red on danger, AND flashes intensely on starboard defensive shots!
      // Uses the exact royal blue from enemyship.png: #1761f2!
      const rightX = 0.2656 * w;
      const rightY = 0.1094 * h;
      const rightCiwsPulse = this.rightDefenseFlashTimer > 0 ? (this.rightDefenseFlashTimer / 22) : 0;
      const blueGlow = Math.max(emergencyGlow, rightCiwsPulse);

      if (blueGlow > 0.05) {
        ctx.save();
        ctx.shadowColor = '#2563eb';
        ctx.shadowBlur = 12 * blueGlow;
        ctx.fillStyle = `rgba(23, 97, 242, ${0.95 * blueGlow})`;
        ctx.beginPath();
        ctx.arc(rightX, rightY, lightRadius * (0.95 + 0.25 * blueGlow), 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(rightX, rightY, lightRadius * 0.45 * blueGlow, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. DEFLECTOR ENTRY SHIELD (Radiant violet/cyan deflector ring on entry)
      if (this.spawnProtectionTimer > 0) {
        const shieldAlpha = Math.min(1.0, this.spawnProtectionTimer / 25) * (0.65 + 0.35 * Math.sin(this.lifetime * 0.4));
        ctx.save();
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 15 * shieldAlpha;
        ctx.strokeStyle = `rgba(192, 132, 252, ${0.9 * shieldAlpha})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 1.35, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgba(192, 132, 252, ${0.12 * shieldAlpha})`;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  // ============================================================================
  // MAIN GAME CONTROLLER
  // ============================================================================
  class Game {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');

      this.score = 0;
      this.highScore = parseInt(localStorage.getItem('spaceship_flight_high_score') || '0', 10);
      this.state = 'START'; // 'START', 'PLAYING', 'PAUSED', 'GAMEOVER'
      this.screenShake = 0;

      this.showStars = localStorage.getItem('spaceship_flight_show_stars') !== 'false';
      this.difficulty = localStorage.getItem('spaceship_flight_difficulty') || 'medium';
      this.applyDifficultySettings();

      this.soundFx = new SoundFX();
      this.soundFx.enabled = false; // Always default sound to OFF (muted)
      try {
        localStorage.setItem('spaceship_flight_sound', 'false');
      } catch (_) { }
      this.particles = new ParticleSystem(this.canvas);
      this.starfield = new Starfield(this.canvas);

      // Ship Hull Color Customization (Persisted per player across all game modes)
      const rawP1 = localStorage.getItem('spaceship_flight_ship_color_p1');
      this.shipColorP1 = (rawP1 && rawP1 !== '#ef4444') ? Spaceship.normalizeHexColor(rawP1) : '#850101';
      this.shipColorP2 = localStorage.getItem('spaceship_flight_ship_color_p2') || '#0211d0';
      this.colorStudioTarget = 'p1';
      this.matchLaserColor = localStorage.getItem('spaceship_flight_match_laser_color') === 'true';

      // Dual ship instances for Solo and Multiplayer Co-op
      this.ship1 = new Spaceship(this.canvas, this.soundFx, this.particles);
      this.ship1.playerId = 1;
      this.ship1.selectedSkin = 'red';
      this.ship1.customColor = this.shipColorP1;
      this.ship1.matchLaserColor = this.matchLaserColor;

      this.ship2 = new Spaceship(this.canvas, this.soundFx, this.particles);
      this.ship2.playerId = 2;
      this.ship2.selectedSkin = 'blue';
      this.ship2.customColor = this.shipColorP2;
      this.ship2.matchLaserColor = this.matchLaserColor;

      this.ship = this.ship1;
      this.ships = [this.ship1, this.ship2];
      this.gameMode = 'solo'; // 'solo' or 'multiplayer'
      this.p1Kills = 0;
      this.p2Kills = 0;

      // Online Multiplayer State
      this.isOnline = false;
      this.isOnlineHost = false;
      this.hostCanvasWidth = null;
      this.hostCanvasHeight = null;
      this.onlineRole = 'red'; // Host ship selection: 'red' (P1) or 'blue' (P2)
      this.onlineLocalPlayerId = 1;
      this.onlineLocalShip = this.ship1;
      this.onlineRemoteShip = this.ship2;
      this.pilotName = '';
      try {
        const stored = (localStorage.getItem('spaceship_flight_pilot_name') || '').trim();
        const oldDefaults = ['Commander', 'Astro', 'Maverick', 'Viper', 'Phoenix', 'Starling', 'Orion', 'Ghost', 'Nova', 'Falcon', 'Cosmo', 'Eclipse', 'Shadow', 'Blaze', 'Specter', 'Vortex', 'Apex', 'Titan', 'Drifter', 'Nebula', 'Echo'];
        if (stored && !oldDefaults.includes(stored)) {
          this.pilotName = stored;
        } else if (stored && oldDefaults.includes(stored)) {
          localStorage.removeItem('spaceship_flight_pilot_name');
        }
      } catch (_) {}
      this.onlineHostName = '';
      this.onlineGuestName = '';
      this.onlinePausedBy = null; // 'local' or 'remote'
      this.onlinePausedByName = '';
      this.network = null;
      this.networkEvents = [];
      this.guestInputState = { left: false, right: false, up: false, fire: false, shield: false };
      this.rockIdSeq = 0;
      this.bulletIdSeq = 0;
      this.ufoBulletIdSeq = 0;

      // Fortnite-style Ready Up & Countdown state
      this.onlineHostReady = false;
      this.onlineGuestReady = false;
      this.onlineLobbyCountdown = null;
      this.onlineLobbyCountdownTimer = null;

      this.onlineHostRematchReady = false;
      this.onlineGuestRematchReady = false;
      this.onlineRematchCountdown = null;
      this.onlineRematchCountdownTimer = null;

      this.bullets = [];
      this.rocks = [];
      this.rockSpawnTimer = 0;

      this.ufo = null;
      this.ufoBullets = [];
      this.ufoSpawnTimer = 0;

      // Input State (P1: Arrow keys & Space; P2: WASD & Left Shift)
      this.keys = {
        left: false,
        right: false,
        up: false,
        fire: false
      };
      this.keysP2 = {
        left: false,
        right: false,
        up: false,
        fire: false
      };

      // Customizable Keybindings
      this.defaultControlsSolo = {
        thrust: 'ArrowUp',
        rotateLeft: 'ArrowLeft',
        rotateRight: 'ArrowRight',
        fire: 'Space',
        shield: 'ArrowDown'
      };

      this.defaultControlsP1 = {
        thrust: 'KeyO',
        rotateLeft: 'KeyK',
        rotateRight: 'Semicolon',
        fire: 'KeyM',
        shield: 'KeyL'
      };

      this.defaultControlsP2 = {
        thrust: 'KeyW',
        rotateLeft: 'KeyA',
        rotateRight: 'KeyD',
        fire: 'ShiftLeft',
        shield: 'KeyS'
      };

      this.presetsSolo = {
        arrows: { thrust: 'ArrowUp', rotateLeft: 'ArrowLeft', rotateRight: 'ArrowRight', fire: 'Space', shield: 'ArrowDown' },
        wasd: { thrust: 'KeyW', rotateLeft: 'KeyA', rotateRight: 'KeyD', fire: 'Space', shield: 'KeyS' },
        okl: { thrust: 'KeyO', rotateLeft: 'KeyK', rotateRight: 'Semicolon', fire: 'KeyM', shield: 'KeyL' },
        ijkl: { thrust: 'KeyI', rotateLeft: 'KeyJ', rotateRight: 'KeyL', fire: 'Space', shield: 'KeyK' }
      };

      this.presetsMp = {
        okl_wasd: {
          p1: { thrust: 'KeyO', rotateLeft: 'KeyK', rotateRight: 'Semicolon', fire: 'KeyM', shield: 'KeyL' },
          p2: { thrust: 'KeyW', rotateLeft: 'KeyA', rotateRight: 'KeyD', fire: 'ShiftLeft', shield: 'KeyS' }
        },
        arrows_wasd: {
          p1: { thrust: 'ArrowUp', rotateLeft: 'ArrowLeft', rotateRight: 'ArrowRight', fire: 'Space', shield: 'ArrowDown' },
          p2: { thrust: 'KeyW', rotateLeft: 'KeyA', rotateRight: 'KeyD', fire: 'ShiftLeft', shield: 'KeyS' }
        },
        ijkl_wasd: {
          p1: { thrust: 'KeyI', rotateLeft: 'KeyJ', rotateRight: 'KeyL', fire: 'Space', shield: 'KeyK' },
          p2: { thrust: 'KeyW', rotateLeft: 'KeyA', rotateRight: 'KeyD', fire: 'ShiftLeft', shield: 'KeyS' }
        },
        numpad_wasd: {
          p1: { thrust: 'Numpad8', rotateLeft: 'Numpad4', rotateRight: 'Numpad6', fire: 'Numpad0', shield: 'Numpad5' },
          p2: { thrust: 'KeyW', rotateLeft: 'KeyA', rotateRight: 'KeyD', fire: 'ShiftLeft', shield: 'KeyS' }
        }
      };

      this.controlsSolo = this.loadControls('solo');
      this.controlsP1 = this.loadControls('p1');
      this.controlsP2 = this.loadControls('p2');
      this.listeningKeycap = null;

      this.domElements = {
        hud: document.getElementById('hud'),
        hudSolo: document.getElementById('hudSolo'),
        hudMultiplayer: document.getElementById('hudMultiplayer'),
        scoreDisplay: document.getElementById('scoreDisplay'),
        highScoreDisplay: document.getElementById('highScoreDisplay'),
        scoreDisplayMp: document.getElementById('scoreDisplayMp'),
        highScoreDisplayMp: document.getElementById('highScoreDisplayMp'),
        livesIcons: document.querySelectorAll('#hudSolo .life-icon'),
        p1LivesIcons: document.getElementById('p1LivesIcons'),
        p2LivesIcons: document.getElementById('p2LivesIcons'),
        pauseBtn: document.getElementById('pauseBtn'),
        pauseBtnMp: document.getElementById('pauseBtnMp'),
        soundToggleBtn: document.getElementById('soundToggleBtn'),
        soundToggleBtnMp: document.getElementById('soundToggleBtnMp'),
        touchControls: document.getElementById('touchControls'),

        energyHud: document.getElementById('energyHud'),
        energyLabel: document.getElementById('energyLabel') || document.querySelector('#energyHud .hud-label'),
        energyVal: document.getElementById('energyVal'),
        energyBarFill: document.getElementById('energyBarFill'),

        shieldHud: document.getElementById('shieldHud'),
        shieldLabel: document.getElementById('shieldLabel') || document.querySelector('#shieldHud .hud-label'),
        shieldVal: document.getElementById('shieldVal'),
        shieldBarFill: document.getElementById('shieldBarFill'),

        // Multiplayer Cockpit HUD elements
        p1EnergyHud: document.getElementById('p1EnergyHud'),
        p1EnergyVal: document.getElementById('p1EnergyVal'),
        p1EnergyBarFill: document.getElementById('p1EnergyBarFill'),
        p1ShieldHud: document.getElementById('p1ShieldHud'),
        p1ShieldVal: document.getElementById('p1ShieldVal'),
        p1ShieldBarFill: document.getElementById('p1ShieldBarFill'),

        p2EnergyHud: document.getElementById('p2EnergyHud'),
        p2EnergyVal: document.getElementById('p2EnergyVal'),
        p2EnergyBarFill: document.getElementById('p2EnergyBarFill'),
        p2ShieldHud: document.getElementById('p2ShieldHud'),
        p2ShieldVal: document.getElementById('p2ShieldVal'),
        p2ShieldBarFill: document.getElementById('p2ShieldBarFill'),

        // Buttons
        btnLeft: document.getElementById('btnLeft'),
        btnRight: document.getElementById('btnRight'),
        btnThrust: document.getElementById('btnThrust'),
        btnFire: document.getElementById('btnFire'),
        btnEmergencyShield: document.getElementById('btnEmergencyShield'),

        // Modals
        startScreen: document.getElementById('startScreen'),
        pauseModal: document.getElementById('pauseModal'),
        pauseModalTitle: document.getElementById('pauseModalTitle'),
        pauseOnlineBanner: document.getElementById('pauseOnlineBanner'),
        pauseOnlineDot: document.getElementById('pauseOnlineDot'),
        pauseOnlineBadge: document.getElementById('pauseOnlineBadge'),
        pauseOnlineRoleBadge: document.getElementById('pauseOnlineRoleBadge'),
        pauseOnlineStatusTitle: document.getElementById('pauseOnlineStatusTitle'),
        pauseOnlineStatusSub: document.getElementById('pauseOnlineStatusSub'),
        pauseOnlinePulseStatus: document.getElementById('pauseOnlinePulseStatus'),
        pauseOnlineActionHint: document.getElementById('pauseOnlineActionHint'),
        gameOverModal: document.getElementById('gameOverModal'),
        instructionsModal: document.getElementById('instructionsModal'),
        creditsModal: document.getElementById('creditsModal'),
        settingsModal: document.getElementById('settingsModal'),

        // Modal triggers
        playBtn: document.getElementById('playBtn'),
        multiplayerBtn: document.getElementById('multiplayerBtn'),
        settingsBtn: document.getElementById('settingsBtn'),
        instructionsBtn: document.getElementById('instructionsBtn'),
        creditsBtn: document.getElementById('creditsBtn'),
        resumeBtn: document.getElementById('resumeBtn'),
        restartBtn: document.getElementById('restartBtn'),
        quitBtn: document.getElementById('quitBtn'),
        retryBtn: document.getElementById('retryBtn'),
        gameOverQuitBtn: document.getElementById('gameOverQuitBtn'),
        pauseSettingsBtn: document.getElementById('pauseSettingsBtn'),

        closeInstructionsBtn: document.getElementById('closeInstructionsBtn'),
        closeCreditsBtn: document.getElementById('closeCreditsBtn'),
        closeSettingsBtn: document.getElementById('closeSettingsBtn'),

        // Settings inputs
        selectRedShip: document.getElementById('selectRedShip'),
        selectBlueShip: document.getElementById('selectBlueShip'),
        settingShipSize: document.getElementById('settingShipSize'),
        shipSizeVal: document.getElementById('shipSizeVal'),
        settingBtnSize: document.getElementById('settingBtnSize'),
        btnSizeVal: document.getElementById('btnSizeVal'),
        settingStars: document.getElementById('settingStars'),
        settingDifficulty: document.getElementById('settingDifficulty'),
        settingUFO: document.getElementById('settingUFO'),
        powerModeSelector: document.getElementById('powerModeSelector'),
        settingStatusBars: document.getElementById('settingStatusBars'),
        settingUnlimitedShield: document.getElementById('settingUnlimitedShield'),
        settingSound: document.getElementById('settingSound'),
        settingTouchControls: document.getElementById('settingTouchControls'),
        menuShipPreview: document.getElementById('menuShipPreview'),

        // Ship Hull Color Customization UI
        colorTargetP1Btn: document.getElementById('colorTargetP1Btn'),
        colorTargetP2Btn: document.getElementById('colorTargetP2Btn'),
        colorPresetsGrid: document.getElementById('colorPresetsGrid'),
        shipColorPicker: document.getElementById('shipColorPicker'),
        shipColorHexDisplay: document.getElementById('shipColorHexDisplay'),
        settingsShipPreviewImg: document.getElementById('settingsShipPreviewImg'),
        colorPreviewRoleLabel: document.getElementById('colorPreviewRoleLabel'),
        colorPreviewNameDisplay: document.getElementById('colorPreviewNameDisplay'),
        settingMatchLaserColor: document.getElementById('settingMatchLaserColor'),
        tab3P1ColorPicker: document.getElementById('tab3P1ColorPicker'),
        tab3P2ColorPicker: document.getElementById('tab3P2ColorPicker'),
        onlineColorStudio: document.getElementById('onlineColorStudio'),
        onlineShipColorPicker: document.getElementById('onlineShipColorPicker'),
        onlineColorHex: document.getElementById('onlineColorHex'),
        onlineShipPreviewImg: document.getElementById('onlineShipPreviewImg'),
        onlinePreviewRoleBadge: document.getElementById('onlinePreviewRoleBadge'),
        onlineColorNameDisplay: document.getElementById('onlineColorNameDisplay'),
        onlineColorSwatches: document.getElementById('onlineColorSwatches'),

        hostOnlineColorStudio: document.getElementById('hostOnlineColorStudio'),
        hostShipColorPicker: document.getElementById('hostShipColorPicker'),
        hostOnlineColorHex: document.getElementById('hostOnlineColorHex'),
        hostShipPreviewImg: document.getElementById('hostShipPreviewImg'),
        hostPreviewRoleBadge: document.getElementById('hostPreviewRoleBadge'),
        hostColorNameDisplay: document.getElementById('hostColorNameDisplay'),
        hostColorSwatches: document.getElementById('hostColorSwatches'),

        // Customizable Controls UI
        presetSoloSelect: document.getElementById('presetSoloSelect'),
        presetMpSelect: document.getElementById('presetMpSelect'),
        resetSoloControlsBtn: document.getElementById('resetSoloControlsBtn'),
        resetMpControlsBtn: document.getElementById('resetMpControlsBtn'),
        soloConflictBanner: document.getElementById('soloConflictBanner'),
        mpConflictBanner: document.getElementById('mpConflictBanner'),
        settingsTabBtns: document.querySelectorAll('.settings-tab-btn'),
        settingsTabPanes: document.querySelectorAll('.settings-tab-pane'),
        keycapBtns: document.querySelectorAll('.keycap-btn'),
        soloInstructionsList: document.getElementById('soloInstructionsList'),
        p1InstructionsList: document.getElementById('p1InstructionsList'),
        p2InstructionsList: document.getElementById('p2InstructionsList'),
        p1ControlsSub: document.getElementById('p1ControlsSub'),
        p2ControlsSub: document.getElementById('p2ControlsSub'),
        desktopHintsText: document.getElementById('desktopHintsText'),

        // Results
        finalScoreVal: document.getElementById('finalScoreVal'),
        bestScoreVal: document.getElementById('bestScoreVal'),
        newHighScoreBanner: document.getElementById('newHighScoreBanner'),
        multiplayerResultsStats: document.getElementById('multiplayerResultsStats'),
        p1ScoreVal: document.getElementById('p1ScoreVal'),
        p2ScoreVal: document.getElementById('p2ScoreVal'),

        // Reinforcement Learning & Autopilot Elements
        watchTrainedBtn: document.getElementById('watchTrainedBtn'),
        watchTrainBtn: document.getElementById('watchTrainBtn'),

        aiTelemetryHud: document.getElementById('aiTelemetryHud'),
        aiStatusVal: document.getElementById('aiStatusVal'),
        aiThreatDistVal: document.getElementById('aiThreatDistVal'),
        aiAimVal: document.getElementById('aiAimVal'),
        aiThreatDetailVal: document.getElementById('aiThreatDetailVal'),
        aiAimDetailVal: document.getElementById('aiAimDetailVal'),
        aiShieldDetailVal: document.getElementById('aiShieldDetailVal'),
        exitAiBtn: document.getElementById('exitAiBtn'),

        rlTrainingHud: document.getElementById('rlTrainingHud'),
        rlEpVal: document.getElementById('rlEpVal'),
        rlStepsVal: document.getElementById('rlStepsVal'),
        rlEpRewardVal: document.getElementById('rlEpRewardVal'),
        rlAvgRewardVal: document.getElementById('rlAvgRewardVal'),
        reseedRlBtn: document.getElementById('reseedRlBtn'),
        exitTrainBtn: document.getElementById('exitTrainBtn'),
        rlSpeedBtns: document.querySelectorAll('.rl-speed-btn'),

        // Online 2-Player Co-op Elements
        onlineMultiplayerBtn: document.getElementById('onlineMultiplayerBtn'),
        onlineLobbyModal: document.getElementById('onlineLobbyModal'),
        onlineTabCreateBtn: document.getElementById('onlineTabCreateBtn'),
        onlineTabJoinBtn: document.getElementById('onlineTabJoinBtn'),
        onlinePaneCreate: document.getElementById('onlinePaneCreate'),
        onlinePaneJoin: document.getElementById('onlinePaneJoin'),
        onlineRoomCodeDisplay: document.getElementById('onlineRoomCodeDisplay'),
        copyRoomCodeBtn: document.getElementById('copyRoomCodeBtn'),
        copyRoomLinkBtn: document.getElementById('copyRoomLinkBtn'),
        copyToastMessage: document.getElementById('copyToastMessage'),
        roleSelectRed: document.getElementById('roleSelectRed'),
        roleSelectBlue: document.getElementById('roleSelectBlue'),
        createRadarPulse: document.getElementById('createRadarPulse'),
        createStatusTitle: document.getElementById('createStatusTitle'),
        createStatusSub: document.getElementById('createStatusSub'),
        onlineStartGameBtn: document.getElementById('onlineStartGameBtn'),
        onlineGuestReadyBtn: document.getElementById('onlineGuestReadyBtn'),
        onlineCountdownOverlay: document.getElementById('onlineCountdownOverlay'),
        onlineCountdownNum: document.getElementById('onlineCountdownNum'),
        onlineCountdownText: document.getElementById('onlineCountdownText'),
        onlineJoinCodeInput: document.getElementById('onlineJoinCodeInput'),
        onlineConnectBtn: document.getElementById('onlineConnectBtn'),
        joinRadarPulse: document.getElementById('joinRadarPulse'),
        joinStatusTitle: document.getElementById('joinStatusTitle'),
        joinStatusSub: document.getElementById('joinStatusSub'),
        guestRoleNotice: document.getElementById('guestRoleNotice'),
        guestRoleShipName: document.getElementById('guestRoleShipName'),
        onlineLobbyCloseBtn: document.getElementById('onlineLobbyCloseBtn'),
        onlineStatusBadge: document.getElementById('onlineStatusBadge'),
        onlinePingText: document.getElementById('onlinePingText'),
        p1TagText: document.getElementById('p1TagText'),
        p2TagText: document.getElementById('p2TagText'),
        finalScoreLabel: document.getElementById('finalScoreLabel'),
        bestScoreLabel: document.getElementById('bestScoreLabel'),
        p1ResultLabel: document.getElementById('p1ResultLabel'),
        p2ResultLabel: document.getElementById('p2ResultLabel'),
        onlinePilotNameInput: document.getElementById('onlinePilotNameInput'),
        randomizePilotNameBtn: document.getElementById('randomizePilotNameBtn'),
        crewRoomStatusBadge: document.getElementById('crewRoomStatusBadge'),
        crewHostCard: document.getElementById('crewHostCard'),
        crewHostStatusBadge: document.getElementById('crewHostStatusBadge'),
        crewHostShipBadge: document.getElementById('crewHostShipBadge'),
        crewHostNameDisplay: document.getElementById('crewHostNameDisplay'),
        crewGuestCard: document.getElementById('crewGuestCard'),
        crewGuestAvatar: document.getElementById('crewGuestAvatar'),
        crewGuestShipBadge: document.getElementById('crewGuestShipBadge'),
        crewGuestNameDisplay: document.getElementById('crewGuestNameDisplay'),
        crewGuestStatusBadge: document.getElementById('crewGuestStatusBadge'),
        roleSelectRedSub: document.getElementById('roleSelectRedSub'),
        roleSelectBlueSub: document.getElementById('roleSelectBlueSub'),
        joinCrewManifestBox: document.getElementById('joinCrewManifestBox'),
        joinRoomStatusBadge: document.getElementById('joinRoomStatusBadge'),
        joinHostCard: document.getElementById('joinHostCard'),
        joinHostStatusBadge: document.getElementById('joinHostStatusBadge'),
        joinHostShipBadge: document.getElementById('joinHostShipBadge'),
        joinHostNameDisplay: document.getElementById('joinHostNameDisplay'),
        joinGuestCard: document.getElementById('joinGuestCard'),
        joinGuestStatusBadge: document.getElementById('joinGuestStatusBadge'),
        joinGuestShipBadge: document.getElementById('joinGuestShipBadge'),
        joinGuestNameDisplay: document.getElementById('joinGuestNameDisplay'),
        onlineRematchBox: document.getElementById('onlineRematchBox'),
        rematchHostBadge: document.getElementById('rematchHostBadge'),
        rematchGuestBadge: document.getElementById('rematchGuestBadge'),
        rematchHostName: document.getElementById('rematchHostName'),
        rematchGuestName: document.getElementById('rematchGuestName'),
        rematchReadyCountBadge: document.getElementById('rematchReadyCountBadge'),
        rematchCountdownNotice: document.getElementById('rematchCountdownNotice'),
        rematchCountdownNum: document.getElementById('rematchCountdownNum')
      };

      // Reinforcement Learning Controller
      this.rlAgent = (typeof RLSpaceship !== 'undefined' && RLSpaceship.RLAgent) ? new RLSpaceship.RLAgent() : null;
      this.rlMode = null; // null, 'trained', or 'training'
      this.trainingSpeed = 1;
      this.lastStepDecision = null;
      this.rlHudUpdateCounter = 0;

      let savedPowerMode = localStorage.getItem('spaceship_flight_power_mode');
      const hasExplicitChoice = localStorage.getItem('spaceship_flight_power_mode_explicit') === 'true';
      if (!savedPowerMode || (!hasExplicitChoice && savedPowerMode === 'shared')) {
        if (localStorage.getItem('spaceship_flight_unlimited_ammo') === 'true') {
          savedPowerMode = 'shield_only';
        } else {
          savedPowerMode = 'dual';
        }
      }
      this.powerMode = savedPowerMode;
      this.ship1.powerMode = this.powerMode;
      this.ship2.powerMode = this.powerMode;

      const savedUFO = localStorage.getItem('spaceship_flight_enable_ufo');
      this.enableUFO = savedUFO !== null ? savedUFO === 'true' : true;

      this.showStatusBars = localStorage.getItem('spaceship_flight_show_status_bars') === 'true';
      this.ship1.showStatusBars = this.showStatusBars;
      this.ship2.showStatusBars = this.showStatusBars;

      this.unlimitedShield = localStorage.getItem('spaceship_flight_unlimited_shield') === 'true';
      this.ship1.unlimitedShield = this.unlimitedShield;
      this.ship2.unlimitedShield = this.unlimitedShield;

      this.btnSize = parseInt(localStorage.getItem('spaceship_flight_btn_size') || '72', 10);
      this.applyBtnSize(this.btnSize);

      this.init();
    }

    applyBtnSize(size) {
      this.btnSize = Math.max(54, Math.min(96, size));
      document.documentElement.style.setProperty('--ctrl-btn-size', `${this.btnSize}px`);
      try {
        localStorage.setItem('spaceship_flight_btn_size', this.btnSize.toString());
      } catch (e) { }
    }

    applyDifficultySettings() {
      if (this.difficulty === 'easy') {
        this.rockSpawnInterval = 110; // ~1.8s
        this.maxRocks = 8;
        this.rockSpeedMultiplier = 1.0;
        this.ufoSpawnInterval = 2200; // ~36s
      } else if (this.difficulty === 'hard') {
        this.rockSpawnInterval = 38;  // ~0.63s
        this.maxRocks = 22;
        this.rockSpeedMultiplier = 1.75;
        this.ufoSpawnInterval = 1400; // ~23s
      } else {
        // medium (standard)
        this.rockSpawnInterval = 68;  // ~1.1s
        this.maxRocks = 14;
        this.rockSpeedMultiplier = 1.35;
        this.ufoSpawnInterval = 1800; // ~30s
      }
    }

    setDifficulty(level) {
      this.difficulty = level;
      this.applyDifficultySettings();
      if (this.ufo) {
        this.ufo.difficulty = level;
        this.ufo.shootInterval = level === 'hard' ? 121 : level === 'easy' ? 200 : 157;
        this.ufo.defenseInterval = level === 'hard' ? 32 : level === 'easy' ? 52 : 40;
        this.ufo.recalculateSize();
      }
      try {
        localStorage.setItem('spaceship_flight_difficulty', level);
      } catch (e) { }
    }

    setMatchLaserColor(enabled) {
      this.matchLaserColor = !!enabled;
      try {
        localStorage.setItem('spaceship_flight_match_laser_color', this.matchLaserColor.toString());
      } catch (_) {}
      for (const s of [this.ship, this.ship1, this.ship2]) {
        if (s) s.matchLaserColor = this.matchLaserColor;
      }
      if (this.domElements.settingMatchLaserColor) {
        this.domElements.settingMatchLaserColor.checked = this.matchLaserColor;
      }
    }

    setPowerMode(mode) {
      this.powerMode = mode;
      for (const s of this.ships) {
        s.powerMode = mode;
        if (mode === 'shield_only' || mode === 'dual') {
          if (s.energy < 0) s.energy = 0;
        }
      }
      this.updateEnergyDisplay();
      try {
        localStorage.setItem('spaceship_flight_power_mode', mode);
        localStorage.setItem('spaceship_flight_power_mode_explicit', 'true');
        localStorage.setItem('spaceship_flight_unlimited_ammo', (mode === 'shield_only').toString());
      } catch (err) { }
    }

    formatKeyLabel(code) {
      if (!code) return '???';
      if (code.startsWith('Key')) return code.slice(3).toUpperCase();
      if (code.startsWith('Digit')) return code.slice(5);
      if (code.startsWith('Numpad')) return 'NUM ' + code.slice(6);

      const map = {
        'ArrowUp': '↑',
        'ArrowDown': '↓',
        'ArrowLeft': '←',
        'ArrowRight': '→',
        'Space': 'SPACE',
        'ShiftLeft': 'L-SHIFT',
        'ShiftRight': 'R-SHIFT',
        'ControlLeft': 'L-CTRL',
        'ControlRight': 'R-CTRL',
        'AltLeft': 'L-ALT',
        'AltRight': 'R-ALT',
        'MetaLeft': 'L-CMD',
        'MetaRight': 'R-CMD',
        'Enter': 'ENTER',
        'Backspace': 'BACK',
        'Tab': 'TAB',
        'CapsLock': 'CAPS',
        'Semicolon': ';',
        'Quote': "'",
        'Comma': ',',
        'Period': '.',
        'Slash': '/',
        'Backslash': '\\',
        'BracketLeft': '[',
        'BracketRight': ']',
        'Minus': '-',
        'Equal': '=',
        'Backquote': '`'
      };
      return map[code] || code.toUpperCase();
    }

    loadControls(type) {
      let defaults = {};
      let storageKey = '';
      if (type === 'solo') {
        defaults = this.defaultControlsSolo;
        storageKey = 'spaceship_flight_controls_solo';
      } else if (type === 'p1') {
        defaults = this.defaultControlsP1;
        storageKey = 'spaceship_flight_controls_p1';
      } else if (type === 'p2') {
        defaults = this.defaultControlsP2;
        storageKey = 'spaceship_flight_controls_p2';
      }

      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          return { ...defaults, ...parsed };
        }
      } catch (err) {
        console.error('Error loading controls for', type, err);
      }
      return { ...defaults };
    }

    saveControls(type) {
      let controls = {};
      let storageKey = '';
      if (type === 'solo') {
        controls = this.controlsSolo;
        storageKey = 'spaceship_flight_controls_solo';
      } else if (type === 'p1') {
        controls = this.controlsP1;
        storageKey = 'spaceship_flight_controls_p1';
      } else if (type === 'p2') {
        controls = this.controlsP2;
        storageKey = 'spaceship_flight_controls_p2';
      }

      try {
        localStorage.setItem(storageKey, JSON.stringify(controls));
      } catch (err) {
        console.error('Error saving controls for', type, err);
      }
    }

    startKeyListening(btn, player, action) {
      if (this.listeningKeycap && this.listeningKeycap.btn) {
        this.listeningKeycap.btn.classList.remove('listening');
        const prevCode = this.listeningKeycap.btn.dataset.code;
        this.listeningKeycap.btn.textContent = this.formatKeyLabel(prevCode);
      }
      this.listeningKeycap = { btn, player, action };
      btn.classList.add('listening');
      btn.textContent = 'PRESS KEY...';
    }

    cancelKeyListening() {
      if (this.listeningKeycap && this.listeningKeycap.btn) {
        this.listeningKeycap.btn.classList.remove('listening');
        const code = this.listeningKeycap.btn.dataset.code;
        this.listeningKeycap.btn.textContent = this.formatKeyLabel(code);
      }
      this.listeningKeycap = null;
    }

    getControlsSummary(controls, player) {
      if (!controls) return '';
      const hand = (player === 'p1') ? 'Right Hand' : 'Left Hand';

      let movement = '';
      if (controls.thrust === 'ArrowUp' && controls.rotateLeft === 'ArrowLeft' && controls.rotateRight === 'ArrowRight') {
        movement = 'Arrows';
      } else if (controls.thrust === 'KeyW' && controls.rotateLeft === 'KeyA' && controls.rotateRight === 'KeyD') {
        movement = 'WASD';
      } else if (controls.thrust === 'KeyI' && controls.rotateLeft === 'KeyJ' && controls.rotateRight === 'KeyL') {
        movement = 'IJKL';
      } else if (controls.thrust === 'KeyO' && controls.rotateLeft === 'KeyK' && controls.rotateRight === 'Semicolon') {
        movement = 'OKL;';
      } else if (controls.thrust === 'Numpad8' && controls.rotateLeft === 'Numpad4' && controls.rotateRight === 'Numpad6') {
        movement = 'Numpad';
      } else {
        const t = this.formatKeyLabel(controls.thrust);
        const l = this.formatKeyLabel(controls.rotateLeft);
        const r = this.formatKeyLabel(controls.rotateRight);
        movement = `${t}, ${l}, ${r}`;
      }

      let fire = this.formatKeyLabel(controls.fire);
      if (fire === 'L-SHIFT') fire = 'Shift';

      return `${hand} (${movement} + ${fire})`;
    }

    updateControlsUI() {
      // 1. Update Keycap Buttons text and data-code
      if (this.domElements.keycapBtns) {
        this.domElements.keycapBtns.forEach(btn => {
          const player = btn.dataset.player;
          const action = btn.dataset.action;
          let code = '';
          if (player === 'solo') code = this.controlsSolo[action];
          else if (player === 'p1') code = this.controlsP1[action];
          else if (player === 'p2') code = this.controlsP2[action];

          if (code) {
            btn.dataset.code = code;
            if (!this.listeningKeycap || this.listeningKeycap.btn !== btn) {
              btn.textContent = this.formatKeyLabel(code);
            }
          }
        });
      }

      // 2. Conflict detection for Solo Controls
      const soloCodes = Object.values(this.controlsSolo);
      const soloDuplicates = new Set(soloCodes.filter((code, idx) => soloCodes.indexOf(code) !== idx));
      if (this.domElements.soloConflictBanner) {
        if (soloDuplicates.size > 0) {
          this.domElements.soloConflictBanner.classList.remove('hidden');
        } else {
          this.domElements.soloConflictBanner.classList.add('hidden');
        }
      }

      // 3. Conflict detection for Multiplayer Controls (P1 vs P2 or internal duplicates)
      const mpCodes = [...Object.values(this.controlsP1), ...Object.values(this.controlsP2)];
      const mpDuplicates = new Set(mpCodes.filter((code, idx) => mpCodes.indexOf(code) !== idx));
      if (this.domElements.mpConflictBanner) {
        if (mpDuplicates.size > 0) {
          this.domElements.mpConflictBanner.classList.remove('hidden');
        } else {
          this.domElements.mpConflictBanner.classList.add('hidden');
        }
      }

      // Mark individual keycap buttons with conflict style if needed
      if (this.domElements.keycapBtns) {
        this.domElements.keycapBtns.forEach(btn => {
          const player = btn.dataset.player;
          const code = btn.dataset.code;
          let isConflict = false;
          if (player === 'solo' && soloDuplicates.has(code)) {
            isConflict = true;
          } else if ((player === 'p1' || player === 'p2') && mpDuplicates.has(code)) {
            isConflict = true;
          }
          if (isConflict) {
            btn.classList.add('conflict');
          } else {
            btn.classList.remove('conflict');
          }
        });
      }

      // 4. Update Preset Dropdown values if matching a preset
      if (this.domElements.presetSoloSelect) {
        let matchedPreset = 'custom';
        for (const [presetKey, presetMap] of Object.entries(this.presetsSolo)) {
          const matches = Object.keys(presetMap).every(act => presetMap[act] === this.controlsSolo[act]);
          if (matches) {
            matchedPreset = presetKey;
            break;
          }
        }
        this.domElements.presetSoloSelect.value = matchedPreset;
      }

      if (this.domElements.presetMpSelect) {
        let matchedPreset = 'custom';
        for (const [presetKey, presetData] of Object.entries(this.presetsMp)) {
          const p1Match = Object.keys(presetData.p1).every(act => presetData.p1[act] === this.controlsP1[act]);
          const p2Match = Object.keys(presetData.p2).every(act => presetData.p2[act] === this.controlsP2[act]);
          if (p1Match && p2Match) {
            matchedPreset = presetKey;
            break;
          }
        }
        this.domElements.presetMpSelect.value = matchedPreset;
      }

      // 5. Update Dynamic Player Subtitles in 2-Player Controls Card
      const p1Summary = this.getControlsSummary(this.controlsP1, 'p1');
      const p2Summary = this.getControlsSummary(this.controlsP2, 'p2');
      if (this.domElements.p1ControlsSub) {
        this.domElements.p1ControlsSub.textContent = p1Summary;
      }
      if (this.domElements.p2ControlsSub) {
        this.domElements.p2ControlsSub.textContent = p2Summary;
      }

      // 6. Update Desktop Hints on Start Menu
      if (this.domElements.desktopHintsText) {
        const p1Clean = p1Summary.replace('Right Hand ', '');
        const p2Clean = p2Summary.replace('Left Hand ', '');
        this.domElements.desktopHintsText.innerHTML = `⌨️ Solo: <b>[${this.formatKeyLabel(this.controlsSolo.rotateLeft)}/${this.formatKeyLabel(this.controlsSolo.rotateRight)}]</b> Move &bull; <b>[${this.formatKeyLabel(this.controlsSolo.fire)}]</b> Fire &bull; <b>[${this.formatKeyLabel(this.controlsSolo.shield)}]</b> Shield | 👥 2-Player: <b>P2 (🔵) ${p2Clean}</b> vs <b>P1 (🔴) ${p1Clean}</b> (Customizable in Settings)`;
      }

      // 7. Update Dynamic Instruction Lists in Instructions Modal
      if (this.domElements.soloInstructionsList) {
        this.domElements.soloInstructionsList.innerHTML = `
          <li><b>Rotate:</b> [${this.formatKeyLabel(this.controlsSolo.rotateLeft)}] / [${this.formatKeyLabel(this.controlsSolo.rotateRight)}]</li>
          <li><b>Thrust Engine:</b> [${this.formatKeyLabel(this.controlsSolo.thrust)}]</li>
          <li><b>Fire Laser:</b> [${this.formatKeyLabel(this.controlsSolo.fire)}]</li>
          <li><b>Deploy Shield:</b> [${this.formatKeyLabel(this.controlsSolo.shield)}]</li>
          <li><b>Pause / Resume:</b> [P] or [ESC]</li>
        `;
      }

      if (this.domElements.p1InstructionsList) {
        this.domElements.p1InstructionsList.innerHTML = `
          <li><b>Rotate:</b> [${this.formatKeyLabel(this.controlsP1.rotateLeft)}] / [${this.formatKeyLabel(this.controlsP1.rotateRight)}]</li>
          <li><b>Thrust:</b> [${this.formatKeyLabel(this.controlsP1.thrust)}]</li>
          <li><b>Fire:</b> [${this.formatKeyLabel(this.controlsP1.fire)}]</li>
          <li><b>Shield:</b> [${this.formatKeyLabel(this.controlsP1.shield)}]</li>
        `;
      }

      if (this.domElements.p2InstructionsList) {
        this.domElements.p2InstructionsList.innerHTML = `
          <li><b>Rotate:</b> [${this.formatKeyLabel(this.controlsP2.rotateLeft)}] / [${this.formatKeyLabel(this.controlsP2.rotateRight)}]</li>
          <li><b>Thrust:</b> [${this.formatKeyLabel(this.controlsP2.thrust)}]</li>
          <li><b>Fire:</b> [${this.formatKeyLabel(this.controlsP2.fire)}]</li>
          <li><b>Shield:</b> [${this.formatKeyLabel(this.controlsP2.shield)}]</li>
        `;
      }
    }

    bindControlsUI() {
      // Tab switching in Settings
      if (this.domElements.settingsTabBtns) {
        this.domElements.settingsTabBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;
            this.cancelKeyListening();

            this.domElements.settingsTabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            if (this.domElements.settingsTabPanes) {
              this.domElements.settingsTabPanes.forEach(pane => {
                pane.classList.remove('active');
              });
            }

            if (targetTab === 'general' && document.getElementById('settingsPaneGeneral')) {
              document.getElementById('settingsPaneGeneral').classList.add('active');
            } else if (targetTab === 'solo' && document.getElementById('settingsPaneSolo')) {
              document.getElementById('settingsPaneSolo').classList.add('active');
            } else if (targetTab === 'multiplayer' && document.getElementById('settingsPaneMultiplayer')) {
              document.getElementById('settingsPaneMultiplayer').classList.add('active');
            }
          });
        });
      }

      // Preset dropdown listeners
      if (this.domElements.presetSoloSelect) {
        this.domElements.presetSoloSelect.addEventListener('change', (e) => {
          const val = e.target.value;
          if (this.presetsSolo[val]) {
            this.controlsSolo = { ...this.presetsSolo[val] };
            this.saveControls('solo');
            this.updateControlsUI();
          }
        });
      }

      if (this.domElements.presetMpSelect) {
        this.domElements.presetMpSelect.addEventListener('change', (e) => {
          const val = e.target.value;
          if (this.presetsMp[val]) {
            this.controlsP1 = { ...this.presetsMp[val].p1 };
            this.controlsP2 = { ...this.presetsMp[val].p2 };
            this.saveControls('p1');
            this.saveControls('p2');
            this.updateControlsUI();
          }
        });
      }

      // Reset buttons
      if (this.domElements.resetSoloControlsBtn) {
        this.domElements.resetSoloControlsBtn.addEventListener('click', () => {
          this.cancelKeyListening();
          this.controlsSolo = { ...this.defaultControlsSolo };
          this.saveControls('solo');
          this.updateControlsUI();
        });
      }

      if (this.domElements.resetMpControlsBtn) {
        this.domElements.resetMpControlsBtn.addEventListener('click', () => {
          this.cancelKeyListening();
          this.controlsP1 = { ...this.defaultControlsP1 };
          this.controlsP2 = { ...this.defaultControlsP2 };
          this.saveControls('p1');
          this.saveControls('p2');
          this.updateControlsUI();
        });
      }

      // Keycap click listener to start listening
      if (this.domElements.keycapBtns) {
        this.domElements.keycapBtns.forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const player = btn.dataset.player;
            const action = btn.dataset.action;
            if (this.listeningKeycap && this.listeningKeycap.btn === btn) {
              this.cancelKeyListening();
            } else {
              this.startKeyListening(btn, player, action);
            }
          });
        });
      }

      // Click outside keycap cancels listening
      window.addEventListener('click', (e) => {
        if (this.listeningKeycap && !e.target.closest('.keycap-btn')) {
          this.cancelKeyListening();
        }
      });
    }

    // ==========================================================================
    // 2-PLAYER ONLINE CO-OP (P2P WEBRTC VIA PEERJS)
    // ==========================================================================
    setupNetworkHandlers() {
      if (!this.network) return;

      this.network.onConnected = (info) => {
        console.log('[Game] Co-pilot peer connected!', info);
        if (info && info.hostName) this.onlineHostName = info.hostName;
        if (info && info.guestName) this.onlineGuestName = info.guestName;
        this.onlineHostReady = false;
        this.onlineGuestReady = false;
        if (this.isOnlineHost) {
          this.updateLobbyHostUI(true);
        } else {
          this.updateLobbyGuestUI(true);
        }
        this.updateCrewManifestUI();
      };

      this.network.onDisconnected = () => {
        console.log('[Game] Peer disconnected');
        if (this.isOnlineHost) {
          this.onlineGuestName = '';
          this.updateLobbyHostUI(false);
        } else {
          this.updateLobbyGuestUI(false);
        }
        this.updateCrewManifestUI();
        this.handlePeerDisconnected();
      };

      this.network.onPingUpdate = (ping) => {
        if (this.domElements.onlinePingText) {
          this.domElements.onlinePingText.innerHTML = `ONLINE &bull; ${ping}ms`;
        }
      };

      this.network.onPilotUpdate = (data) => {
        if (data.hostName) this.onlineHostName = data.hostName;
        if (data.guestName) this.onlineGuestName = data.guestName;
        if (data.hostColor || data.guestColor) {
          if (this.isOnlineHost) {
            if (data.guestColor) {
              const guestTarget = (this.onlineRole === 'red') ? 'p2' : 'p1';
              this.setShipColor(guestTarget, data.guestColor, false);
            }
          } else {
            if (data.hostColor) {
              const hostTarget = (this.onlineRole === 'red') ? 'p1' : 'p2';
              this.setShipColor(hostTarget, data.hostColor, false);
            }
          }
        }
        this.updateCrewManifestUI();
        if (this.isOnline && this.gameMode === 'multiplayer') {
          this.updateOnlineHudTags();
        }
      };

      this.network.onLobbyState = (data) => {
        const hostRole = data.hostRole || 'red';
        this.onlineRole = hostRole;
        const guestRole = (hostRole === 'red') ? 'blue' : 'red';
        if (data.hostName) this.onlineHostName = data.hostName;
        if (data.guestName) this.onlineGuestName = data.guestName;
        this.updateGuestRoleDisplay(guestRole);
        this.updateCrewManifestUI();
      };

      this.network.onStartGame = (data) => {
        console.log('[Game] Received START_GAME from host', data);
        if (data.hostName) this.onlineHostName = data.hostName;
        if (data.guestName) this.onlineGuestName = data.guestName;
        this.startOnlineGuestGame(data);
      };

      this.network.onRestartGame = () => {
        console.log('[Game] Received RESTART_GAME from host');
        if (!this.isOnlineHost) {
          this.restartOnlineGuestGame();
        }
      };

      this.network.onPause = (data) => {
        console.log('[Game] Received PAUSE from peer', data);
        this.handleRemotePause(data);
      };

      this.network.onResume = (data) => {
        console.log('[Game] Received RESUME from peer', data);
        this.handleRemoteResume(data);
      };

      this.network.onGameOver = (data) => {
        console.log('[Game] Received GAME_OVER from host', data);
        if (data) {
          if (typeof data.score === 'number') this.score = data.score;
          if (typeof data.highScore === 'number') this.highScore = data.highScore;
          if (typeof data.p1Kills === 'number') this.p1Kills = data.p1Kills;
          if (typeof data.p2Kills === 'number') this.p2Kills = data.p2Kills;
        }
        if (this.state !== 'GAMEOVER') {
          this.gameOver();
        }
      };

      this.network.onRequestRestart = (data) => {
        console.log('[Game] Guest requested restart', data);
        this.onlineGuestRematchReady = true;
        this.updateRematchReadyUI();
        if (this.isOnlineHost) {
          this.checkHostRematchReadiness();
        }
      };

      this.network.onPilotReady = (data) => {
        console.log('[Game] Received PILOT_READY', data);
        if (data.from === 'host') {
          this.onlineHostReady = !!data.isReady;
        } else {
          this.onlineGuestReady = !!data.isReady;
        }
        this.updateCrewManifestUI();
        if (this.isOnlineHost) {
          this.checkHostLobbyReadiness();
        }
      };

      this.network.onRematchReady = (data) => {
        console.log('[Game] Received REMATCH_READY', data);
        if (data.from === 'host') {
          this.onlineHostRematchReady = !!data.isReady;
        } else {
          this.onlineGuestRematchReady = !!data.isReady;
        }
        this.updateRematchReadyUI();
        if (this.isOnlineHost) {
          this.checkHostRematchReadiness();
        }
      };

      this.network.onCountdownStart = (data) => {
        console.log('[Game] Received COUNTDOWN_START', data);
        const seconds = (typeof data.seconds === 'number') ? data.seconds : 3;
        if (data.context === 'rematch') {
          this.startRematchCountdown(seconds);
        } else {
          this.startLobbyCountdown(seconds);
        }
      };

      this.network.onCountdownAbort = (data) => {
        console.log('[Game] Received COUNTDOWN_ABORT', data);
        if (data.context === 'rematch') {
          this.abortRematchCountdown(data.reason);
        } else {
          this.abortLobbyCountdown(data.reason);
        }
      };

      this.network.onGuestInput = (keys) => {
        this.applyGuestInput(keys);
      };

      this.network.onSnapshot = (snap) => {
        this.applySnapshot(snap);
      };
    }

    bindOnlineLobbyUI() {
      if (typeof SpaceshipNetwork !== 'undefined') {
        this.network = new SpaceshipNetwork();
        this.setupNetworkHandlers();
      }

      // Pilot Name Input (Optional - players can enter their name if they want)
      if (this.domElements.onlinePilotNameInput) {
        this.domElements.onlinePilotNameInput.value = this.pilotName || '';
        this.scalePilotNameInputFont();

        const saveAndSyncName = () => {
          const name = (this.domElements.onlinePilotNameInput.value || '').trim().slice(0, 30);
          this.pilotName = name;
          this.scalePilotNameInputFont();
          try {
            if (name) {
              localStorage.setItem('spaceship_flight_pilot_name', name);
            } else {
              localStorage.removeItem('spaceship_flight_pilot_name');
            }
          } catch (_) {}
          if (this.isOnlineHost) {
            this.onlineHostName = name;
          } else {
            this.onlineGuestName = name;
          }
          if (this.network) {
            this.network.updatePilotName(name);
          }
          this.updateCrewManifestUI();
          if (this.isOnline && this.gameMode === 'multiplayer') {
            this.updateOnlineHudTags();
          }
        };

        this.domElements.onlinePilotNameInput.addEventListener('input', () => {
          this.scalePilotNameInputFont();
          saveAndSyncName();
        });
        this.domElements.onlinePilotNameInput.addEventListener('blur', saveAndSyncName);
        this.domElements.onlinePilotNameInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            saveAndSyncName();
            this.domElements.onlinePilotNameInput.blur();
          }
        });
      }

      if (this.domElements.onlineMultiplayerBtn) {
        this.domElements.onlineMultiplayerBtn.addEventListener('click', () => {
          this.openOnlineLobby('create');
        });
      }

      // Lobby Tabs
      if (this.domElements.onlineTabCreateBtn) {
        this.domElements.onlineTabCreateBtn.addEventListener('click', () => {
          this.switchOnlineTab('create');
        });
      }

      if (this.domElements.onlineTabJoinBtn) {
        this.domElements.onlineTabJoinBtn.addEventListener('click', () => {
          this.switchOnlineTab('join');
        });
      }

      // Copy Code & Link
      if (this.domElements.copyRoomCodeBtn) {
        this.domElements.copyRoomCodeBtn.addEventListener('click', () => {
          if (!this.network || !this.network.roomCode) return;
          this.copyToClipboard(this.network.roomCode, 'ROOM CODE COPIED!');
        });
      }

      if (this.domElements.copyRoomLinkBtn) {
        this.domElements.copyRoomLinkBtn.addEventListener('click', () => {
          if (!this.network || !this.network.roomCode) return;
          const cleanBase = window.location.origin + window.location.pathname;
          const shareUrl = `${cleanBase}?room=${this.network.roomCode}`;
          this.copyToClipboard(shareUrl, 'INVITE LINK COPIED!');
        });
      }

      // Host Role Selection Cards (Host picks who flies Red and who flies Blue)
      if (this.domElements.roleSelectRed) {
        this.domElements.roleSelectRed.addEventListener('click', () => {
          this.setHostRoleSelection('red');
        });
      }

      if (this.domElements.roleSelectBlue) {
        this.domElements.roleSelectBlue.addEventListener('click', () => {
          this.setHostRoleSelection('blue');
        });
      }

      // Launch/Ready Buttons (Host & Guest)
      if (this.domElements.onlineStartGameBtn) {
        this.domElements.onlineStartGameBtn.addEventListener('click', () => {
          this.toggleHostReady();
        });
      }

      if (this.domElements.onlineGuestReadyBtn) {
        this.domElements.onlineGuestReadyBtn.addEventListener('click', () => {
          this.toggleGuestReady();
        });
      }

      // Join Room Button & Enter key
      if (this.domElements.onlineConnectBtn) {
        this.domElements.onlineConnectBtn.addEventListener('click', () => {
          const val = this.domElements.onlineJoinCodeInput ? this.domElements.onlineJoinCodeInput.value.trim() : '';
          if (val) {
            this.joinOnlineRoom(val);
          }
        });
      }

      if (this.domElements.onlineJoinCodeInput) {
        this.domElements.onlineJoinCodeInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            const val = this.domElements.onlineJoinCodeInput.value.trim();
            if (val) {
              this.joinOnlineRoom(val);
            }
          }
        });
      }

      // Close / Back Button
      if (this.domElements.onlineLobbyCloseBtn) {
        this.domElements.onlineLobbyCloseBtn.addEventListener('click', () => {
          this.onlineHostReady = false;
          this.onlineGuestReady = false;
          if (this.network && this.network.isConnected) {
            this.network.sendPilotReady(false, this.isOnlineHost ? 'host' : 'guest');
          }
          this.abortLobbyCountdown('Lobby closed');
          if (this.network && !this.isOnline) {
            this.network.disconnect();
          }
          this.hideModals();
        });
      }
    }

    switchOnlineTab(tab) {
      if (this.domElements.onlineTabCreateBtn) {
        this.domElements.onlineTabCreateBtn.classList.toggle('active', tab === 'create');
      }
      if (this.domElements.onlineTabJoinBtn) {
        this.domElements.onlineTabJoinBtn.classList.toggle('active', tab === 'join');
      }
      if (this.domElements.onlinePaneCreate) {
        this.domElements.onlinePaneCreate.style.display = (tab === 'create') ? 'block' : 'none';
        this.domElements.onlinePaneCreate.classList.toggle('active', tab === 'create');
      }
      if (this.domElements.onlinePaneJoin) {
        this.domElements.onlinePaneJoin.style.display = (tab === 'join') ? 'block' : 'none';
        this.domElements.onlinePaneJoin.classList.toggle('active', tab === 'join');
      }
      if (tab === 'join') {
        if (!this.network || !this.network.isConnected) {
          this.onlineLocalPlayerId = 2;
        }
      } else if (tab === 'create') {
        this.onlineLocalPlayerId = (this.onlineRole === 'blue') ? 2 : 1;
      }
      this.updateCrewManifestUI();
      this.updateShipColorStudioUI();
    }

    scalePilotNameInputFont() {
      const input = this.domElements.onlinePilotNameInput;
      if (!input) return;
      const len = (input.value || '').length;
      if (len <= 14) {
        input.style.fontSize = '13px';
        input.style.letterSpacing = '1px';
      } else if (len <= 20) {
        input.style.fontSize = '11.5px';
        input.style.letterSpacing = '0.7px';
      } else if (len <= 25) {
        input.style.fontSize = '10.5px';
        input.style.letterSpacing = '0.4px';
      } else {
        input.style.fontSize = '9.5px';
        input.style.letterSpacing = '0.2px';
      }
    }

    scaleCrewNameFont(el, name, isWaiting = false) {
      if (!el) return;
      el.textContent = name;
      el.style.textOverflow = 'clip';
      el.style.overflow = 'visible';
      if (isWaiting) {
        el.className = 'crew-name waiting';
        el.style.fontSize = '';
        el.style.letterSpacing = '';
        el.style.whiteSpace = 'nowrap';
        return;
      }
      el.className = 'crew-name';
      el.style.whiteSpace = 'normal';
      el.style.wordBreak = 'break-word';
      el.style.overflowWrap = 'anywhere';
      const len = (name || '').length;
      if (len <= 12) {
        el.style.fontSize = '13.5px';
        el.style.letterSpacing = '0.8px';
      } else if (len <= 18) {
        el.style.fontSize = '12px';
        el.style.letterSpacing = '0.5px';
      } else if (len <= 24) {
        el.style.fontSize = '10.5px';
        el.style.letterSpacing = '0.2px';
      } else {
        el.style.fontSize = '9.5px';
        el.style.letterSpacing = '0px';
      }
    }

    setShipColor(target, hexColor, notifyPeer = true) {
      const norm = Spaceship.normalizeHexColor(hexColor);
      if (target === 'p1' || target === 1) {
        this.shipColorP1 = norm;
        try { localStorage.setItem('spaceship_flight_ship_color_p1', norm); } catch (_) {}
        if (this.ship1) this.ship1.customColor = norm;
        if (this.gameMode === 'solo' && this.ship) this.ship.customColor = norm;
      } else if (target === 'p2' || target === 2) {
        this.shipColorP2 = norm;
        try { localStorage.setItem('spaceship_flight_ship_color_p2', norm); } catch (_) {}
        if (this.ship2) this.ship2.customColor = norm;
      }

      // If online and we are changing our local ship color:
      if (notifyPeer && this.network && this.network.isConnected) {
        const localTarget = (this.onlineLocalPlayerId === 2) ? 'p2' : 'p1';
        if (target === localTarget) {
          this.network.updatePilotColor(norm);
        }
      }

      this.updateShipColorStudioUI();
      this.updateLivesDisplay();
      this.updateOnlineHudTags();
    }

    updateShipColorStudioUI() {
      const currentTarget = this.colorStudioTarget || 'p1';
      const currentColor = (currentTarget === 'p1') ? (this.shipColorP1 || '#850101') : (this.shipColorP2 || '#0211d0');
      const colorName = Spaceship.getColorName(currentColor);

      // 1. Target toggle pills
      if (this.domElements.colorTargetP1Btn) {
        this.domElements.colorTargetP1Btn.classList.toggle('active', currentTarget === 'p1');
      }
      if (this.domElements.colorTargetP2Btn) {
        this.domElements.colorTargetP2Btn.classList.toggle('active', currentTarget === 'p2');
      }

      // 1b. Original Fleet (OG) Ship Selection Cards
      if (this.domElements.selectRedShip) {
        this.domElements.selectRedShip.classList.toggle('active', currentColor === '#850101');
      }
      if (this.domElements.selectBlueShip) {
        this.domElements.selectBlueShip.classList.toggle('active', currentColor === '#0211d0');
      }

      // 2. Preset grid chips
      if (this.domElements.colorPresetsGrid) {
        const chips = this.domElements.colorPresetsGrid.querySelectorAll('.color-preset-chip');
        chips.forEach(chip => {
          const chipColor = Spaceship.normalizeHexColor(chip.dataset.color);
          chip.classList.toggle('active', chipColor === currentColor);
        });
      }

      // 3. Custom color input & hex display
      if (this.domElements.shipColorPicker) {
        this.domElements.shipColorPicker.value = currentColor;
      }
      if (this.domElements.shipColorHexDisplay) {
        this.domElements.shipColorHexDisplay.textContent = currentColor.toUpperCase();
      }

      // 3b. Match Laser Color Toggle
      if (this.domElements.settingMatchLaserColor) {
        this.domElements.settingMatchLaserColor.checked = this.matchLaserColor;
      }

      // 4. Tab 3 mini header color pickers
      if (this.domElements.tab3P1ColorPicker) {
        this.domElements.tab3P1ColorPicker.value = this.shipColorP1 || '#850101';
      }
      if (this.domElements.tab3P2ColorPicker) {
        this.domElements.tab3P2ColorPicker.value = this.shipColorP2 || '#0211d0';
      }

      // Base sprite for tinting previews
      const baseSprite = (this.ship1 && this.ship1.sprites) ? this.ship1.sprites.redNormal : null;

      // 5. Online lobby color studio - Guest (Join Pane)
      const localOnlineColor = (this.onlineLocalPlayerId === 2) ? (this.shipColorP2 || '#0211d0') : (this.shipColorP1 || '#850101');
      const localOnlineDataUrl = (localOnlineColor === '#850101')
        ? 'images/newspaceship.png'
        : (localOnlineColor === '#0211d0' ? 'images/bluenewspaceship.png' : Spaceship.getRecoloredDataUrl(baseSprite, localOnlineColor));

      if (this.domElements.onlineShipColorPicker) {
        this.domElements.onlineShipColorPicker.value = localOnlineColor;
      }
      if (this.domElements.onlineColorHex) {
        this.domElements.onlineColorHex.textContent = localOnlineColor.toUpperCase();
      }
      if (this.domElements.onlineShipPreviewImg) {
        this.domElements.onlineShipPreviewImg.src = localOnlineDataUrl;
      }
      if (this.domElements.onlineColorNameDisplay) {
        this.domElements.onlineColorNameDisplay.textContent = Spaceship.getColorName(localOnlineColor);
      }
      if (this.domElements.onlinePreviewRoleBadge) {
        this.domElements.onlinePreviewRoleBadge.textContent = (this.onlineLocalPlayerId === 2) ? 'CO-PILOT (P2)' : 'PILOT (P1)';
      }
      if (this.domElements.onlineColorSwatches) {
        const swatches = this.domElements.onlineColorSwatches.querySelectorAll('.online-preset-chip');
        swatches.forEach(sw => {
          const swColor = Spaceship.normalizeHexColor(sw.dataset.color);
          sw.classList.toggle('active', swColor === localOnlineColor);
        });
      }

      // 5b. Online lobby color studio - Host (Create Pane)
      const hostRoleTarget = (this.onlineRole === 'blue') ? 'p2' : 'p1';
      const hostOnlineColor = (hostRoleTarget === 'p2') ? (this.shipColorP2 || '#0211d0') : (this.shipColorP1 || '#850101');
      const hostOnlineDataUrl = (hostOnlineColor === '#850101')
        ? 'images/newspaceship.png'
        : (hostOnlineColor === '#0211d0' ? 'images/bluenewspaceship.png' : Spaceship.getRecoloredDataUrl(baseSprite, hostOnlineColor));

      if (this.domElements.hostShipColorPicker) {
        this.domElements.hostShipColorPicker.value = hostOnlineColor;
      }
      if (this.domElements.hostOnlineColorHex) {
        this.domElements.hostOnlineColorHex.textContent = hostOnlineColor.toUpperCase();
      }
      if (this.domElements.hostShipPreviewImg) {
        this.domElements.hostShipPreviewImg.src = hostOnlineDataUrl;
      }
      if (this.domElements.hostColorNameDisplay) {
        this.domElements.hostColorNameDisplay.textContent = Spaceship.getColorName(hostOnlineColor);
      }
      if (this.domElements.hostPreviewRoleBadge) {
        this.domElements.hostPreviewRoleBadge.textContent = (this.onlineRole === 'blue') ? 'HOST: BLUE (P2)' : 'HOST: RED (P1)';
      }
      if (this.domElements.hostColorSwatches) {
        const hostChips = this.domElements.hostColorSwatches.querySelectorAll('.online-preset-chip');
        hostChips.forEach(sw => {
          const swColor = Spaceship.normalizeHexColor(sw.dataset.color);
          sw.classList.toggle('active', swColor === hostOnlineColor);
        });
      }

      // 6. Settings and Menu preview images
      const targetDataUrl = (currentColor === '#850101')
        ? 'images/newspaceship.png'
        : (currentColor === '#0211d0' ? 'images/bluenewspaceship.png' : Spaceship.getRecoloredDataUrl(baseSprite, currentColor));
      const soloDataUrl = (this.shipColorP1 === '#850101')
        ? 'images/newspaceship.png'
        : (this.shipColorP1 === '#0211d0' ? 'images/bluenewspaceship.png' : Spaceship.getRecoloredDataUrl(baseSprite, this.shipColorP1 || '#850101'));

      if (this.domElements.settingsShipPreviewImg) {
        this.domElements.settingsShipPreviewImg.src = targetDataUrl;
      }
      if (this.domElements.colorPreviewRoleLabel) {
        this.domElements.colorPreviewRoleLabel.textContent = (currentTarget === 'p1') ? 'SOLO / P1 HULL' : 'PLAYER 2 (CO-PILOT) HULL';
      }
      if (this.domElements.colorPreviewNameDisplay) {
        this.domElements.colorPreviewNameDisplay.textContent = colorName;
      }
      if (this.domElements.menuShipPreview) {
        this.domElements.menuShipPreview.src = soloDataUrl;
      }
    }

    openOnlineLobby(tab = 'create') {
      this.onlineHostReady = false;
      this.onlineGuestReady = false;
      this.abortLobbyCountdown();
      this.showModal('onlineLobby');
      if (this.domElements.onlinePilotNameInput) {
        this.domElements.onlinePilotNameInput.value = this.pilotName || '';
        this.scalePilotNameInputFont();
      }
      this.switchOnlineTab(tab);
      if (tab === 'create') {
        this.initHostRoom();
      }
    }

    updateCrewManifestUI() {
      const isConnected = !!(this.network && this.network.isConnected);
      const hostName = this.onlineHostName || (this.isOnlineHost ? this.pilotName : (this.network && this.network.peerPilotName)) || '';
      const guestName = this.onlineGuestName || (!this.isOnlineHost ? this.pilotName : (this.network && this.network.peerPilotName)) || '';

      // 1. Host Pane Manifest
      this.scaleCrewNameFont(this.domElements.crewHostNameDisplay, hostName || 'Host', false);

      if (this.domElements.crewHostShipBadge) {
        const isHostRed = (this.onlineRole === 'red');
        this.domElements.crewHostShipBadge.textContent = isHostRed ? 'RED (P1)' : 'BLUE (P2)';
        this.domElements.crewHostShipBadge.className = isHostRed ? 'crew-ship-badge red' : 'crew-ship-badge blue';
      }
      if (this.domElements.crewGuestShipBadge) {
        const isGuestBlue = (this.onlineRole === 'red');
        this.domElements.crewGuestShipBadge.textContent = isGuestBlue ? 'BLUE (P2)' : 'RED (P1)';
        this.domElements.crewGuestShipBadge.className = isGuestBlue ? 'crew-ship-badge blue' : 'crew-ship-badge red';
      }

      const guestLabel = guestName ? `CO-PILOT (${guestName})` : 'CO-PILOT';
      const guestSubFontSize = (guestName && guestName.length > 20) ? '8.5px' : ((guestName && guestName.length > 14) ? '9px' : '10px');
      if (this.domElements.roleSelectRedSub) {
        this.domElements.roleSelectRedSub.textContent = `${guestLabel}: BLUE (P2)`;
        this.domElements.roleSelectRedSub.style.fontSize = guestSubFontSize;
      }
      if (this.domElements.roleSelectBlueSub) {
        this.domElements.roleSelectBlueSub.textContent = `${guestLabel}: RED (P1)`;
        this.domElements.roleSelectBlueSub.style.fontSize = guestSubFontSize;
      }

      const readyCount = (this.onlineHostReady ? 1 : 0) + (this.onlineGuestReady ? 1 : 0);

      if (this.domElements.crewRoomStatusBadge) {
        if (isConnected) {
          this.domElements.crewRoomStatusBadge.textContent = (readyCount === 2) ? '2/2 PILOTS (ALL READY! 🚀)' : `2/2 PILOTS (${readyCount}/2 READY)`;
          this.domElements.crewRoomStatusBadge.className = (readyCount === 2) ? 'crew-status-dot ready' : 'crew-status-dot waiting';
        } else {
          this.domElements.crewRoomStatusBadge.textContent = '1/2 PILOTS (WAITING)';
          this.domElements.crewRoomStatusBadge.className = 'crew-status-dot waiting';
        }
      }

      if (this.domElements.crewHostStatusBadge) {
        if (isConnected) {
          this.domElements.crewHostStatusBadge.textContent = this.onlineHostReady ? 'READY ✅' : 'NOT READY ⏳';
          this.domElements.crewHostStatusBadge.className = this.onlineHostReady ? 'crew-badge ready-badge' : 'crew-badge not-ready-badge';
        } else {
          this.domElements.crewHostStatusBadge.textContent = 'HOST (YOU)';
          this.domElements.crewHostStatusBadge.className = 'crew-badge connected';
        }
      }

      if (this.domElements.crewGuestCard) {
        this.domElements.crewGuestCard.className = isConnected ? 'crew-member guest connected' : 'crew-member guest';
      }
      if (this.domElements.crewGuestAvatar) {
        this.domElements.crewGuestAvatar.textContent = isConnected ? '🚀' : '⏳';
      }
      if (this.domElements.crewGuestNameDisplay) {
        if (isConnected) {
          this.scaleCrewNameFont(this.domElements.crewGuestNameDisplay, guestName || 'Co-Pilot', false);
        } else {
          this.scaleCrewNameFont(this.domElements.crewGuestNameDisplay, 'Waiting to join...', true);
        }
      }
      if (this.domElements.crewGuestStatusBadge) {
        if (isConnected) {
          this.domElements.crewGuestStatusBadge.textContent = this.onlineGuestReady ? 'READY ✅' : 'NOT READY ⏳';
          this.domElements.crewGuestStatusBadge.className = this.onlineGuestReady ? 'crew-badge ready-badge' : 'crew-badge not-ready-badge';
        } else {
          this.domElements.crewGuestStatusBadge.textContent = 'WAITING';
          this.domElements.crewGuestStatusBadge.className = 'crew-badge waiting';
        }
      }

      // 2. Join Pane Manifest
      if (this.domElements.joinCrewManifestBox) {
        this.domElements.joinCrewManifestBox.style.display = isConnected ? 'block' : 'none';
      }
      this.scaleCrewNameFont(this.domElements.joinHostNameDisplay, hostName || 'Host', false);
      this.scaleCrewNameFont(this.domElements.joinGuestNameDisplay, this.pilotName || 'Co-Pilot', false);

      if (this.domElements.joinHostShipBadge && this.domElements.joinGuestShipBadge) {
        const isHostRed = (this.onlineRole === 'red');
        this.domElements.joinHostShipBadge.textContent = isHostRed ? 'RED (P1)' : 'BLUE (P2)';
        this.domElements.joinHostShipBadge.className = isHostRed ? 'crew-ship-badge red' : 'crew-ship-badge blue';
        this.domElements.joinGuestShipBadge.textContent = isHostRed ? 'BLUE (P2)' : 'RED (P1)';
        this.domElements.joinGuestShipBadge.className = isHostRed ? 'crew-ship-badge blue' : 'crew-ship-badge red';
      }

      if (this.domElements.joinHostStatusBadge) {
        this.domElements.joinHostStatusBadge.textContent = this.onlineHostReady ? 'READY ✅' : 'NOT READY ⏳';
        this.domElements.joinHostStatusBadge.className = this.onlineHostReady ? 'crew-badge ready-badge' : 'crew-badge not-ready-badge';
      }
      if (this.domElements.joinGuestStatusBadge) {
        this.domElements.joinGuestStatusBadge.textContent = this.onlineGuestReady ? 'READY ✅' : 'NOT READY ⏳';
        this.domElements.joinGuestStatusBadge.className = this.onlineGuestReady ? 'crew-badge ready-badge' : 'crew-badge not-ready-badge';
      }
      if (this.domElements.joinRoomStatusBadge) {
        if (isConnected) {
          this.domElements.joinRoomStatusBadge.textContent = (readyCount === 2) ? '2/2 PILOTS (ALL READY! 🚀)' : `2/2 PILOTS (${readyCount}/2 READY)`;
          this.domElements.joinRoomStatusBadge.className = (readyCount === 2) ? 'crew-status-dot ready' : 'crew-status-dot waiting';
        } else {
          this.domElements.joinRoomStatusBadge.textContent = 'WAITING';
          this.domElements.joinRoomStatusBadge.className = 'crew-status-dot waiting';
        }
      }

      // Buttons
      if (this.domElements.onlineStartGameBtn) {
        this.domElements.onlineStartGameBtn.disabled = !isConnected;
        this.domElements.onlineStartGameBtn.classList.toggle('disabled', !isConnected);
        if (!isConnected) {
          this.domElements.onlineStartGameBtn.textContent = 'WAITING FOR CO-PILOT...';
          this.domElements.onlineStartGameBtn.classList.remove('active-ready');
        } else {
          this.domElements.onlineStartGameBtn.textContent = this.onlineHostReady ? 'READY! (CLICK TO CANCEL) ⏳' : 'READY UP 🚀';
          this.domElements.onlineStartGameBtn.classList.toggle('active-ready', this.onlineHostReady);
        }
      }

      if (this.domElements.onlineGuestReadyBtn) {
        this.domElements.onlineGuestReadyBtn.disabled = !isConnected;
        this.domElements.onlineGuestReadyBtn.classList.toggle('disabled', !isConnected);
        if (!isConnected) {
          this.domElements.onlineGuestReadyBtn.textContent = 'READY UP 🚀';
          this.domElements.onlineGuestReadyBtn.classList.remove('active-ready');
        } else {
          this.domElements.onlineGuestReadyBtn.textContent = this.onlineGuestReady ? 'READY! (CLICK TO CANCEL) ⏳' : 'READY UP 🚀';
          this.domElements.onlineGuestReadyBtn.classList.toggle('active-ready', this.onlineGuestReady);
        }
      }
    }

    toggleHostReady() {
      if (!this.network || !this.network.isConnected) return;
      this.onlineHostReady = !this.onlineHostReady;
      if (this.soundFx) this.soundFx.playReadyToggle(this.onlineHostReady);
      this.network.sendPilotReady(this.onlineHostReady, 'host');
      this.updateCrewManifestUI();

      if (!this.onlineHostReady && this.onlineLobbyCountdownTimer) {
        this.abortLobbyCountdown('Host unreadied');
        this.network.sendCountdownAbort('lobby', 'Host unreadied');
      } else {
        this.checkHostLobbyReadiness();
      }
    }

    toggleGuestReady() {
      if (!this.network || !this.network.isConnected) return;
      this.onlineGuestReady = !this.onlineGuestReady;
      if (this.soundFx) this.soundFx.playReadyToggle(this.onlineGuestReady);
      this.network.sendPilotReady(this.onlineGuestReady, 'guest');
      this.updateCrewManifestUI();

      if (!this.onlineGuestReady && this.onlineLobbyCountdownTimer) {
        this.abortLobbyCountdown('Co-pilot unreadied');
        this.network.sendCountdownAbort('lobby', 'Co-pilot unreadied');
      }
    }

    checkHostLobbyReadiness() {
      if (!this.isOnlineHost) return;
      if (this.onlineHostReady && this.onlineGuestReady) {
        if (!this.onlineLobbyCountdownTimer) {
          this.startLobbyCountdown(3);
          if (this.network) this.network.sendCountdownStart(3, 'lobby');
        }
      } else {
        if (this.onlineLobbyCountdownTimer) {
          this.abortLobbyCountdown('A pilot unreadied');
          if (this.network) this.network.sendCountdownAbort('lobby', 'A pilot unreadied');
        }
      }
    }

    showLobbyCountdownOverlay(num) {
      if (this.domElements.onlineCountdownOverlay) {
        this.domElements.onlineCountdownOverlay.style.display = 'flex';
      }
      if (this.domElements.onlineCountdownNum) {
        this.domElements.onlineCountdownNum.textContent = num;
      }
      if (this.domElements.onlineCountdownText) {
        this.domElements.onlineCountdownText.textContent = `MISSION LAUNCHING IN ${num}...`;
      }
    }

    hideLobbyCountdownOverlay() {
      if (this.domElements.onlineCountdownOverlay) {
        this.domElements.onlineCountdownOverlay.style.display = 'none';
      }
    }

    startLobbyCountdown(seconds = 3) {
      if (this.onlineLobbyCountdownTimer) clearInterval(this.onlineLobbyCountdownTimer);
      this.onlineLobbyCountdown = seconds;
      this.showLobbyCountdownOverlay(this.onlineLobbyCountdown);

      if (this.soundFx) this.soundFx.playCountdownTick(false);

      this.onlineLobbyCountdownTimer = setInterval(() => {
        this.onlineLobbyCountdown--;
        if (this.onlineLobbyCountdown > 0) {
          this.showLobbyCountdownOverlay(this.onlineLobbyCountdown);
          if (this.soundFx) this.soundFx.playCountdownTick(this.onlineLobbyCountdown === 1);
        } else {
          clearInterval(this.onlineLobbyCountdownTimer);
          this.onlineLobbyCountdownTimer = null;
          this.onlineLobbyCountdown = null;
          this.hideLobbyCountdownOverlay();
          if (this.soundFx) this.soundFx.playCountdownTick(true);

          if (this.isOnlineHost) {
            this.startOnlineHostGame(this.onlineRole);
          }
        }
      }, 1000);
    }

    abortLobbyCountdown(reason = '') {
      if (this.onlineLobbyCountdownTimer) {
        clearInterval(this.onlineLobbyCountdownTimer);
        this.onlineLobbyCountdownTimer = null;
      }
      this.onlineLobbyCountdown = null;
      this.hideLobbyCountdownOverlay();
      this.updateCrewManifestUI();
      if (this.soundFx) this.soundFx.playEmptyBattery();
      if (this.domElements.createStatusTitle) {
        this.domElements.createStatusTitle.textContent = 'LAUNCH ABORTED';
      }
      if (this.domElements.createStatusSub) {
        this.domElements.createStatusSub.textContent = reason || 'A pilot cancelled ready. Waiting for all pilots to ready up...';
      }
      if (this.domElements.joinStatusTitle) {
        this.domElements.joinStatusTitle.textContent = 'LAUNCH ABORTED';
      }
      if (this.domElements.joinStatusSub) {
        this.domElements.joinStatusSub.textContent = reason || 'A pilot cancelled ready. Waiting for all pilots to ready up...';
      }
    }

    toggleRematchReady() {
      if (!this.network || !this.network.isConnected) return;
      if (this.isOnlineHost) {
        this.onlineHostRematchReady = !this.onlineHostRematchReady;
        if (this.soundFx) this.soundFx.playReadyToggle(this.onlineHostRematchReady);
        this.network.sendRematchReady(this.onlineHostRematchReady, 'host');
        this.updateRematchReadyUI();
        this.checkHostRematchReadiness();
      } else {
        this.onlineGuestRematchReady = !this.onlineGuestRematchReady;
        if (this.soundFx) this.soundFx.playReadyToggle(this.onlineGuestRematchReady);
        this.network.sendRematchReady(this.onlineGuestRematchReady, 'guest');
        this.updateRematchReadyUI();
        if (!this.onlineGuestRematchReady && this.onlineRematchCountdownTimer) {
          this.abortRematchCountdown('Co-pilot cancelled rematch ready');
          this.network.sendCountdownAbort('rematch', 'Co-pilot cancelled rematch ready');
        }
      }
    }

    checkHostRematchReadiness() {
      if (!this.isOnlineHost) return;
      if (this.onlineHostRematchReady && this.onlineGuestRematchReady) {
        if (!this.onlineRematchCountdownTimer) {
          this.startRematchCountdown(3);
          if (this.network) this.network.sendCountdownStart(3, 'rematch');
        }
      } else {
        if (this.onlineRematchCountdownTimer) {
          this.abortRematchCountdown('A pilot cancelled rematch ready');
          if (this.network) this.network.sendCountdownAbort('rematch', 'A pilot cancelled rematch ready');
        }
      }
    }

    updateRematchReadyUI() {
      if (!this.domElements.onlineRematchBox) return;
      const isOnlineActive = (this.isOnline && this.network && this.network.isConnected);
      this.domElements.onlineRematchBox.style.display = isOnlineActive ? 'flex' : 'none';
      if (!isOnlineActive) return;

      const hostReady = !!this.onlineHostRematchReady;
      const guestReady = !!this.onlineGuestRematchReady;
      const readyCount = (hostReady ? 1 : 0) + (guestReady ? 1 : 0);

      const hostName = this.onlineHostName || (this.isOnlineHost ? this.pilotName : (this.network && this.network.peerPilotName)) || 'Host';
      const guestName = this.onlineGuestName || (!this.isOnlineHost ? this.pilotName : (this.network && this.network.peerPilotName)) || 'Co-Pilot';

      if (this.domElements.rematchHostName) {
        this.domElements.rematchHostName.textContent = hostName;
      }
      if (this.domElements.rematchGuestName) {
        this.domElements.rematchGuestName.textContent = guestName;
      }
      if (this.domElements.rematchHostBadge) {
        this.domElements.rematchHostBadge.className = hostReady ? 'rematch-status-badge ready' : 'rematch-status-badge waiting';
        this.domElements.rematchHostBadge.textContent = hostReady ? 'READY ✅' : 'NOT READY ⏳';
      }
      if (this.domElements.rematchGuestBadge) {
        this.domElements.rematchGuestBadge.className = guestReady ? 'rematch-status-badge ready' : 'rematch-status-badge waiting';
        this.domElements.rematchGuestBadge.textContent = guestReady ? 'READY ✅' : 'NOT READY ⏳';
      }
      if (this.domElements.rematchReadyCountBadge) {
        this.domElements.rematchReadyCountBadge.textContent = (readyCount === 2) ? 'ALL READY! 🚀' : `${readyCount}/2 READY`;
      }

      const isLocalReady = this.isOnlineHost ? hostReady : guestReady;
      if (this.domElements.retryBtn) {
        this.domElements.retryBtn.classList.toggle('active-ready', isLocalReady);
        this.domElements.retryBtn.textContent = isLocalReady ? 'READY! (CLICK TO CANCEL) ⏳' : 'READY FOR REMATCH 🚀';
      }
    }

    showRematchCountdown(num) {
      if (this.domElements.rematchCountdownNotice) {
        this.domElements.rematchCountdownNotice.style.display = 'block';
      }
      if (this.domElements.rematchCountdownNum) {
        this.domElements.rematchCountdownNum.textContent = num;
      }
    }

    hideRematchCountdown() {
      if (this.domElements.rematchCountdownNotice) {
        this.domElements.rematchCountdownNotice.style.display = 'none';
      }
    }

    startRematchCountdown(seconds = 3) {
      if (this.onlineRematchCountdownTimer) clearInterval(this.onlineRematchCountdownTimer);
      this.onlineRematchCountdown = seconds;
      this.showRematchCountdown(this.onlineRematchCountdown);

      if (this.soundFx) this.soundFx.playCountdownTick(false);

      this.onlineRematchCountdownTimer = setInterval(() => {
        this.onlineRematchCountdown--;
        if (this.onlineRematchCountdown > 0) {
          this.showRematchCountdown(this.onlineRematchCountdown);
          if (this.soundFx) this.soundFx.playCountdownTick(this.onlineRematchCountdown === 1);
        } else {
          clearInterval(this.onlineRematchCountdownTimer);
          this.onlineRematchCountdownTimer = null;
          this.onlineRematchCountdown = null;
          this.hideRematchCountdown();
          if (this.soundFx) this.soundFx.playCountdownTick(true);

          if (this.isOnlineHost) {
            if (this.network) this.network.sendRestartGame();
            this.startGame('multiplayer');
          }
        }
      }, 1000);
    }

    abortRematchCountdown(reason = '') {
      if (this.onlineRematchCountdownTimer) {
        clearInterval(this.onlineRematchCountdownTimer);
        this.onlineRematchCountdownTimer = null;
      }
      this.onlineRematchCountdown = null;
      this.hideRematchCountdown();
      this.updateRematchReadyUI();
      if (this.soundFx) this.soundFx.playEmptyBattery();
    }

    initHostRoom() {
      if (!this.network) return;
      this.isOnlineHost = true;
      this.onlineHostName = this.pilotName;
      this.onlineGuestName = '';
      if (this.domElements.onlineRoomCodeDisplay) {
        this.domElements.onlineRoomCodeDisplay.textContent = 'GENERATING...';
      }
      this.updateLobbyHostUI(false);
      this.updateCrewManifestUI();

      const hostColor = (this.onlineRole === 'red') ? this.shipColorP1 : this.shipColorP2;
      this.network.createRoom(this.onlineRole, this.pilotName, hostColor).then(code => {
        if (this.domElements.onlineRoomCodeDisplay) {
          this.domElements.onlineRoomCodeDisplay.textContent = code;
        }
      }).catch(err => {
        console.error('[Game] Error creating room:', err);
        if (this.domElements.createStatusTitle) {
          this.domElements.createStatusTitle.textContent = 'CONNECTION ERROR';
        }
        if (this.domElements.createStatusSub) {
          this.domElements.createStatusSub.textContent = 'Could not reach WebRTC relay. Please retry.';
        }
      });
    }

    setHostRoleSelection(role) {
      this.onlineRole = role; // 'red' or 'blue'
      this.onlineLocalPlayerId = (role === 'blue') ? 2 : 1;
      if (this.domElements.roleSelectRed) {
        this.domElements.roleSelectRed.classList.toggle('active', role === 'red');
      }
      if (this.domElements.roleSelectBlue) {
        this.domElements.roleSelectBlue.classList.toggle('active', role === 'blue');
      }
      this.updateCrewManifestUI();
      this.updateShipColorStudioUI();
      if (this.network) {
        this.network.setHostRole(role);
      }
    }

    updateLobbyHostUI(connected) {
      if (this.domElements.createRadarPulse) {
        this.domElements.createRadarPulse.className = connected ? 'radar-pulse connected' : 'radar-pulse';
      }
      const coPilotName = this.onlineGuestName || (this.network && this.network.peerPilotName) || '';
      if (this.domElements.createStatusTitle) {
        const titleText = connected
          ? (coPilotName ? `${coPilotName.toUpperCase()} CONNECTED!` : 'CO-PILOT CONNECTED!')
          : 'WAITING FOR CO-PILOT...';
        this.domElements.createStatusTitle.textContent = titleText;
        this.domElements.createStatusTitle.style.fontSize = (titleText.length > 25) ? '10px' : ((titleText.length > 18) ? '11px' : '12px');
      }
      if (this.domElements.createStatusSub) {
        this.domElements.createStatusSub.textContent = connected
          ? `Cockpits synchronized with ${coPilotName || 'Co-Pilot'}! Click Launch when ready to fly.`
          : 'Share your room code or link. When your friend joins, their callsign will appear above!';
      }
      if (this.domElements.onlineStartGameBtn) {
        this.domElements.onlineStartGameBtn.disabled = !connected;
        this.domElements.onlineStartGameBtn.classList.toggle('disabled', !connected);
      }
      this.updateCrewManifestUI();
    }

    joinOnlineRoom(code) {
      if (!this.network || !code) return;
      this.isOnlineHost = false;
      this.onlineGuestName = this.pilotName;
      const cleanCode = code.trim().toUpperCase();

      if (this.domElements.joinRadarPulse) {
        this.domElements.joinRadarPulse.className = 'radar-pulse';
      }
      if (this.domElements.joinStatusTitle) {
        this.domElements.joinStatusTitle.textContent = 'CONNECTING TO HOST...';
      }
      if (this.domElements.joinStatusSub) {
        this.domElements.joinStatusSub.textContent = `Establishing P2P link with room ${cleanCode}...`;
      }
      if (this.domElements.onlineConnectBtn) {
        this.domElements.onlineConnectBtn.disabled = true;
      }
      this.updateCrewManifestUI();

      const guestColor = (this.onlineLocalPlayerId === 2) ? this.shipColorP2 : this.shipColorP1;
      this.network.joinRoom(cleanCode, this.pilotName, guestColor).then(() => {
        this.updateLobbyGuestUI(true);
        if (this.domElements.onlineConnectBtn) {
          this.domElements.onlineConnectBtn.disabled = false;
        }
      }).catch(err => {
        console.error('[Game] Error joining room:', err);
        if (this.domElements.joinRadarPulse) {
          this.domElements.joinRadarPulse.className = 'radar-pulse error';
        }
        if (this.domElements.joinStatusTitle) {
          this.domElements.joinStatusTitle.textContent = 'COULD NOT CONNECT';
        }
        if (this.domElements.joinStatusSub) {
          this.domElements.joinStatusSub.textContent = 'Room not found or host offline. Check the room code and try again.';
        }
        if (this.domElements.onlineConnectBtn) {
          this.domElements.onlineConnectBtn.disabled = false;
        }
      });
    }

    updateLobbyGuestUI(connected) {
      if (this.domElements.joinRadarPulse) {
        this.domElements.joinRadarPulse.className = connected ? 'radar-pulse connected' : 'radar-pulse';
      }
      const hostName = this.onlineHostName || (this.network && this.network.peerPilotName) || '';
      if (this.domElements.joinStatusTitle) {
        const titleText = connected
          ? (hostName ? `CONNECTED TO ${hostName.toUpperCase()}!` : 'CONNECTED TO HOST!')
          : 'READY TO CONNECT';
        this.domElements.joinStatusTitle.textContent = titleText;
        this.domElements.joinStatusTitle.style.fontSize = (titleText.length > 25) ? '10px' : ((titleText.length > 18) ? '11px' : '12px');
      }
      if (this.domElements.joinStatusSub) {
        this.domElements.joinStatusSub.textContent = connected
          ? `Cockpit link established! Waiting for ${hostName || 'Host'} to launch mission...`
          : 'Enter your host\'s room code to join their cockpit simulation.';
      }
      if (this.domElements.guestRoleNotice) {
        this.domElements.guestRoleNotice.style.display = connected ? 'block' : 'none';
      }
      this.updateCrewManifestUI();
    }

    updateGuestRoleDisplay(role) {
      this.onlineLocalPlayerId = (role === 'red') ? 1 : 2;
      if (this.domElements.guestRoleShipName) {
        this.domElements.guestRoleShipName.textContent = (role === 'red') ? 'CRIMSON (OG) (P1)' : 'COBALT BLUE (P2)';
        this.domElements.guestRoleShipName.style.color = (role === 'red') ? '#850101' : '#00f0ff';
      }
      if (this.domElements.guestRoleNotice) {
        this.domElements.guestRoleNotice.style.display = 'block';
      }
      this.updateCrewManifestUI();
      this.updateShipColorStudioUI();
    }

    copyToClipboard(text, message) {
      const showToast = () => {
        if (this.domElements.copyToastMessage) {
          this.domElements.copyToastMessage.textContent = message || 'COPIED TO CLIPBOARD!';
          this.domElements.copyToastMessage.style.display = 'block';
          this.domElements.copyToastMessage.style.opacity = '1';
          setTimeout(() => {
            if (this.domElements.copyToastMessage) {
              this.domElements.copyToastMessage.style.opacity = '0';
              setTimeout(() => {
                if (this.domElements.copyToastMessage) this.domElements.copyToastMessage.style.display = 'none';
              }, 300);
            }
          }, 2000);
        }
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(showToast).catch(() => {
          this.fallbackCopy(text, showToast);
        });
      } else {
        this.fallbackCopy(text, showToast);
      }
    }

    fallbackCopy(text, cb) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try {
        document.execCommand('copy');
        if (cb) cb();
      } catch (_) {}
      document.body.removeChild(ta);
    }

    checkUrlRoomParam() {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const roomParam = urlParams.get('room');
        if (roomParam) {
          const code = roomParam.trim().toUpperCase();
          const cleanUrl = window.location.origin + window.location.pathname;
          window.history.replaceState({}, document.title, cleanUrl);

          setTimeout(() => {
            this.openOnlineLobby('join');
            if (this.domElements.onlineJoinCodeInput) {
              this.domElements.onlineJoinCodeInput.value = code;
            }
            this.joinOnlineRoom(code);
          }, 350);
        }
      } catch (_) {}
    }

    startOnlineHostGame(hostRole = 'red') {
      this.isOnline = true;
      this.isOnlineHost = true;
      this.onlineRole = hostRole;
      this.onlineLocalPlayerId = (hostRole === 'red') ? 1 : 2;
      this.onlineLocalShip = (hostRole === 'red') ? this.ship1 : this.ship2;
      this.onlineRemoteShip = (hostRole === 'red') ? this.ship2 : this.ship1;
      this.onlineHostName = this.pilotName || '';
      this.onlineGuestName = (this.network && this.network.peerPilotName) ? this.network.peerPilotName : (this.onlineGuestName || '');

      if (this.network) {
        this.network.sendStartGame(hostRole, this.highScore);
      }
      this.hideModals();
      this.startGame('multiplayer');
      this.updateOnlineHudTags();
    }

    startOnlineGuestGame(data = {}) {
      this.isOnline = true;
      this.isOnlineHost = false;
      const hostRole = data.hostRole || 'red';
      this.onlineRole = hostRole;
      const guestRole = (hostRole === 'red') ? 'blue' : 'red';
      this.onlineLocalPlayerId = (guestRole === 'red') ? 1 : 2;
      this.onlineLocalShip = (guestRole === 'red') ? this.ship1 : this.ship2;
      this.onlineRemoteShip = (guestRole === 'red') ? this.ship2 : this.ship1;
      this.onlineGuestName = this.pilotName || (data.guestName || (this.network && this.network.peerPilotName) || this.onlineGuestName || '');
      if (data.hostName) this.onlineHostName = data.hostName;
      else if (this.network && this.network.peerPilotName) this.onlineHostName = this.network.peerPilotName;
      if (typeof data.highScore === 'number' && !isNaN(data.highScore)) {
        this.updateHighScoreDisplay(data.highScore);
      }

      this.hideModals();
      this.startGame('multiplayer');
      this.updateOnlineHudTags();
    }

    restartOnlineGuestGame() {
      this.startGame('multiplayer');
    }

    handlePeerDisconnected() {
      if (this.domElements.onlinePingText) {
        this.domElements.onlinePingText.innerHTML = 'DISCONNECTED 🔴';
      }
      this.onlineGuestReady = false;
      this.onlineHostReady = false;
      this.onlineHostRematchReady = false;
      this.onlineGuestRematchReady = false;
      this.abortLobbyCountdown('Peer disconnected');
      this.abortRematchCountdown('Peer disconnected');
      this.updateCrewManifestUI();
      this.updateRematchReadyUI();
      if (this.state === 'PLAYING') {
        alert('Co-Pilot has disconnected from the flight mission.');
      }
    }

    sendGuestInput() {
      if (!this.network || !this.network.isConnected) return;
      this.network.sendInput(this.guestInputState);
    }

    applyGuestInput(keys) {
      const guestShip = (this.onlineRole === 'red') ? this.ship2 : this.ship1;
      const guestKeys = (this.onlineRole === 'red') ? this.keysP2 : this.keys;

      guestKeys.left = !!keys.left;
      guestKeys.right = !!keys.right;
      guestKeys.up = !!keys.up;

      if (this.state === 'PLAYING' && guestShip.alive) {
        guestShip.setThrust(!!keys.up);
        if (keys.fire && !guestKeys.fire) {
          const fired = guestShip.fire(this.bullets);
          if (fired) {
            this.networkEvents.push({ type: 'fire', shooterId: guestShip.playerId });
          }
        }
        if (keys.shield && !guestKeys.shield) {
          guestShip.triggerEmergencyShield();
          this.updateEnergyDisplay();
        }
      }
      guestKeys.fire = !!keys.fire;
      guestKeys.shield = !!keys.shield;
    }

    sendHostSnapshot() {
      if (!this.ship1 || !this.ship2) return;
      const s1Angle = this.ship1.angle != null ? this.ship1.angle : (this.ship1.rotation || 0);
      const s2Angle = this.ship2.angle != null ? this.ship2.angle : (this.ship2.rotation || 0);

      const s1 = {
        x: +((this.ship1.x != null ? this.ship1.x : 0).toFixed(1)),
        y: +((this.ship1.y != null ? this.ship1.y : 0).toFixed(1)),
        rot: +(s1Angle.toFixed(2)),
        ang: +(s1Angle.toFixed(2)),
        dx: +((this.ship1.dx != null ? this.ship1.dx : 0).toFixed(2)),
        dy: +((this.ship1.dy != null ? this.ship1.dy : 0).toFixed(2)),
        t: !!(this.ship1.thrusting != null ? this.ship1.thrusting : this.ship1.thrust),
        sh: !!(this.ship1.invincible != null ? this.ship1.invincible : this.ship1.shield),
        she: +((this.ship1.shieldEnergy != null ? this.ship1.shieldEnergy : 100).toFixed(1)),
        e: +((this.ship1.energy != null ? this.ship1.energy : 100).toFixed(1)),
        l: this.ship1.lives != null ? this.ship1.lives : 3,
        al: !!this.ship1.alive,
        col: this.ship1.customColor || this.shipColorP1 || '#850101'
      };
      const s2 = {
        x: +((this.ship2.x != null ? this.ship2.x : 0).toFixed(1)),
        y: +((this.ship2.y != null ? this.ship2.y : 0).toFixed(1)),
        rot: +(s2Angle.toFixed(2)),
        ang: +(s2Angle.toFixed(2)),
        dx: +((this.ship2.dx != null ? this.ship2.dx : 0).toFixed(2)),
        dy: +((this.ship2.dy != null ? this.ship2.dy : 0).toFixed(2)),
        t: !!(this.ship2.thrusting != null ? this.ship2.thrusting : this.ship2.thrust),
        sh: !!(this.ship2.invincible != null ? this.ship2.invincible : this.ship2.shield),
        she: +((this.ship2.shieldEnergy != null ? this.ship2.shieldEnergy : 100).toFixed(1)),
        e: +((this.ship2.energy != null ? this.ship2.energy : 100).toFixed(1)),
        l: this.ship2.lives != null ? this.ship2.lives : 3,
        al: !!this.ship2.alive,
        col: this.ship2.customColor || this.shipColorP2 || '#00f0ff'
      };

      const rocks = (this.rocks || []).filter(r => r && !r.popped).map(r => ({
        id: r.id || (r.id = ++this.rockIdSeq),
        x: +((r.x != null ? r.x : 0).toFixed(1)),
        y: +((r.y != null ? r.y : 0).toFixed(1)),
        dx: +((r.dx != null ? r.dx : 0).toFixed(2)),
        dy: +((r.dy != null ? r.dy : 0).toFixed(2)),
        rot: +((r.rotation != null ? r.rotation : 0).toFixed(2)),
        rotS: +((r.rotSpeed != null ? r.rotSpeed : 0).toFixed(3)),
        rad: +((r.radius != null ? r.radius : 20).toFixed(1)),
        sc: +((r.scale != null ? r.scale : 1).toFixed(2)),
        shp: r.shapeIndex || 0
      }));

      const bullets = (this.bullets || []).filter(b => b && !b.hit).map(b => ({
        id: b.id || (b.id = ++this.bulletIdSeq),
        x: +((b.x != null ? b.x : 0).toFixed(1)),
        y: +((b.y != null ? b.y : 0).toFixed(1)),
        dx: +((b.dx != null ? b.dx : 0).toFixed(2)),
        dy: +((b.dy != null ? b.dy : 0).toFixed(2)),
        sId: b.shooterId || 1,
        col: b.color || 'gold'
      }));

      let ufoData = null;
      if (this.ufo && this.ufo.alive) {
        ufoData = {
          x: +((this.ufo.x != null ? this.ufo.x : 0).toFixed(1)),
          y: +((this.ufo.y != null ? this.ufo.y : 0).toFixed(1)),
          dx: +((this.ufo.dx != null ? this.ufo.dx : 0).toFixed(2)),
          dy: +((this.ufo.dy != null ? this.ufo.dy : 0).toFixed(2)),
          w: +((this.ufo.width != null ? this.ufo.width : 40).toFixed(1)),
          h: +((this.ufo.height != null ? this.ufo.height : 40).toFixed(1))
        };
      }

      const ufoBullets = (this.ufoBullets || []).filter(ub => ub && !ub.hit).map(ub => ({
        id: ub.id || (ub.id = ++this.ufoBulletIdSeq),
        x: +((ub.x != null ? ub.x : 0).toFixed(1)),
        y: +((ub.y != null ? ub.y : 0).toFixed(1)),
        dx: +((ub.dx != null ? ub.dx : 0).toFixed(2)),
        dy: +((ub.dy != null ? ub.dy : 0).toFixed(2)),
        aim: ub.aimMode || 'linear',
        tgt: ub.targetType || 'p1',
        col: ub.defensiveColor || null
      }));

      const packet = {
        cw: this.canvas.width,
        ch: this.canvas.height,
        s1,
        s2,
        r: rocks,
        b: bullets,
        u: ufoData,
        ub: ufoBullets,
        sc: this.score,
        hs: Math.max(this.highScore, this.score),
        p1k: this.p1Kills,
        p2k: this.p2Kills,
        st: this.state,
        ev: this.networkEvents
      };

      if (this.network && this.network.isConnected) {
        this.network.sendSnapshot(packet);
      }
      this.networkEvents = [];
    }

    applySnapshot(snap) {
      if (!snap) return;

      if (snap.cw && snap.ch) {
        if (this.hostCanvasWidth !== snap.cw || this.hostCanvasHeight !== snap.ch) {
          this.hostCanvasWidth = snap.cw;
          this.hostCanvasHeight = snap.ch;
          if (this.particles) {
            this.particles.customReferenceDimension = { width: snap.cw, height: snap.ch };
          }
          for (const s of [this.ship1, this.ship2]) {
            if (s && typeof s.recalculateSize === 'function') s.recalculateSize(snap.cw, snap.ch);
          }
          if (this.ufo && typeof this.ufo.recalculateSize === 'function') {
            this.ufo.recalculateSize(snap.cw, snap.ch);
          }
        }
      }

      const reconcileShip = (ship, sSnap) => {
        if (!ship || !sSnap) return;
        const isLocal = (!this.isOnlineHost && ship === this.onlineLocalShip && ship.alive && sSnap.al !== false);
        const snapAngle = (sSnap.ang !== undefined ? sSnap.ang : (sSnap.rot !== undefined ? sSnap.rot : 0));
        if (isLocal) {
          const errDist = Math.hypot(sSnap.x - ship.x, sSnap.y - ship.y);
          if (errDist > 0 && errDist < 90) {
            ship.x += (sSnap.x - ship.x) * 0.35;
            ship.y += (sSnap.y - ship.y) * 0.35;
          } else {
            ship.x = sSnap.x;
            ship.y = sSnap.y;
          }
          let angDiff = ((snapAngle - ship.angle + 540) % 360) - 180;
          if (Math.abs(angDiff) < 35) {
            ship.angle = (((ship.angle + angDiff * 0.35) % 360) + 360) % 360;
          } else {
            ship.angle = snapAngle;
          }
          ship.rotation = ship.angle;
          ship.dx = ship.dx * 0.4 + (sSnap.dx || 0) * 0.6;
          ship.dy = ship.dy * 0.4 + (sSnap.dy || 0) * 0.6;
        } else {
          ship.x = sSnap.x;
          ship.y = sSnap.y;
          ship.angle = snapAngle;
          ship.rotation = snapAngle;
          ship.dx = sSnap.dx || 0;
          ship.dy = sSnap.dy || 0;
          ship.thrusting = !!sSnap.t;
          ship.thrust = !!sSnap.t;
        }
        ship.invincible = !!sSnap.sh;
        ship.shield = !!sSnap.sh;
        ship.shieldEnergy = sSnap.she !== undefined ? sSnap.she : 100;
        ship.energy = sSnap.e !== undefined ? sSnap.e : 100;
        ship.lives = sSnap.l !== undefined ? sSnap.l : 3;
        ship.alive = sSnap.al !== undefined ? sSnap.al : true;
        if (sSnap.col) {
          ship.customColor = sSnap.col;
        }
      };

      if (snap.s1 && this.ship1) reconcileShip(this.ship1, snap.s1);
      if (snap.s2 && this.ship2) reconcileShip(this.ship2, snap.s2);

      if (Array.isArray(snap.r)) {
        const existingMap = new Map();
        for (const r of this.rocks) {
          if (r && r.id) existingMap.set(r.id, r);
        }
        const newRocks = [];
        for (const rData of snap.r) {
          let rock = existingMap.get(rData.id);
          if (!rock) {
            rock = this.createNetworkRock(rData);
          } else {
            rock.x = rData.x;
            rock.y = rData.y;
            rock.dx = rData.dx;
            rock.dy = rData.dy;
            rock.rotation = rData.rot;
            rock.rotSpeed = rData.rotS;
          }
          newRocks.push(rock);
        }
        this.rocks = newRocks;
      }

      if (Array.isArray(snap.b)) {
        const BulletClass = (typeof Bullet !== 'undefined' ? Bullet : (window.SpaceshipCore && window.SpaceshipCore.Bullet));
        const existingBullets = new Map();
        for (const b of this.bullets) {
          if (b && b.id) existingBullets.set(b.id, b);
        }
        const newBullets = [];
        for (const bData of snap.b) {
          let b = existingBullets.get(bData.id);
          if (!b) {
            b = new BulletClass(bData.x, bData.y, 0, 0, 0, 1.0, bData.sId, bData.col);
            b.id = bData.id;
          }
          b.x = bData.x;
          b.y = bData.y;
          b.dx = (typeof bData.dx === 'number') ? bData.dx : 0;
          b.dy = (typeof bData.dy === 'number') ? bData.dy : -14;
          b.shooterId = bData.sId || 1;
          b.color = bData.col || (b.shooterId === 2 ? 'cyan' : 'gold');
          newBullets.push(b);
        }
        this.bullets = newBullets;
      }

      if (snap.u) {
        if (!this.ufo) {
          this.ufo = new UFO(this.canvas, this.soundFx, this.particles, this.difficulty, this.ship1, this.rocks);
        }
        this.ufo.alive = true;
        this.ufo.x = snap.u.x;
        this.ufo.y = snap.u.y;
        this.ufo.dx = snap.u.dx;
        this.ufo.dy = snap.u.dy;
      } else {
        if (this.ufo) this.ufo.alive = false;
      }

      if (Array.isArray(snap.ub)) {
        const existingUfoBullets = new Map();
        for (const ub of this.ufoBullets) {
          if (ub && ub.id) existingUfoBullets.set(ub.id, ub);
        }
        const newUfoBullets = [];
        for (const ubData of snap.ub) {
          let ub = existingUfoBullets.get(ubData.id);
          if (!ub) {
            ub = new UFOBullet(ubData.x, ubData.y, ubData.dx || 0, ubData.dy || 0, ubData.tgt, ubData.aim, ubData.col);
            ub.id = ubData.id;
          }
          ub.x = ubData.x;
          ub.y = ubData.y;
          ub.dx = (typeof ubData.dx === 'number') ? ubData.dx : 0;
          ub.dy = (typeof ubData.dy === 'number') ? ubData.dy : 0;
          newUfoBullets.push(ub);
        }
        this.ufoBullets = newUfoBullets;
      }

      if (typeof snap.sc === 'number') this.score = snap.sc;
      if (typeof snap.hs === 'number' && !isNaN(snap.hs)) {
        if (snap.hs > this.highScore) {
          this.highScore = snap.hs;
          try {
            localStorage.setItem('spaceship_flight_high_score', this.highScore.toString());
          } catch (_) {}
        }
      }
      if (typeof snap.p1k === 'number') this.p1Kills = snap.p1k;
      if (typeof snap.p2k === 'number') this.p2Kills = snap.p2k;
      this.updateScore(this.score);
      this.updateHighScoreDisplay(this.highScore);
      this.updateLivesDisplay();
      this.updateEnergyDisplay();

      if (Array.isArray(snap.ev)) {
        for (const ev of snap.ev) {
          this.handleNetworkEvent(ev);
        }
      }

      if (snap.st === 'GAMEOVER' && this.state !== 'GAMEOVER') {
        this.gameOver();
      } else if (snap.st === 'PAUSED' && this.state === 'PLAYING') {
        this.handleRemotePause({ pausedBy: this.onlineHostName || 'Host' });
      } else if (snap.st === 'PLAYING' && this.state === 'PAUSED') {
        const justPausedLocally = (this.onlinePausedBy === 'local') && (Date.now() - (this.localPauseTime || 0) < 300);
        if (!justPausedLocally) {
          this.handleRemoteResume();
        }
      }
    }

    createNetworkRock(rData) {
      const rock = new Rock(this.canvas.width, this.canvas.height, 1.0, 0);
      rock.id = rData.id;
      rock.x = rData.x;
      rock.y = rData.y;
      rock.dx = rData.dx;
      rock.dy = rData.dy;
      rock.rotation = rData.rot;
      rock.rotSpeed = rData.rotS;
      rock.radius = rData.rad;
      rock.scale = rData.sc;
      rock.shapeIndex = rData.shp || 0;

      const chosen = ROCK_SHAPES[rock.shapeIndex] || ROCK_SHAPES[0];
      let sumX = 0, sumY = 0;
      for (let i = 0; i < chosen.x.length; i++) {
        sumX += chosen.x[i];
        sumY += chosen.y[i];
      }
      const avgX = sumX / chosen.x.length;
      const avgY = sumY / chosen.y.length;
      rock.localPoints = [];
      for (let i = 0; i < chosen.x.length; i++) {
        rock.localPoints.push({
          x: (chosen.x[i] - avgX) * rock.scale * 1.5,
          y: (chosen.y[i] - avgY) * rock.scale * 1.5
        });
      }
      return rock;
    }

    handleNetworkEvent(ev) {
      if (!ev) return;
      if (ev.type === 'rock_hit') {
        const popColor = ev.shooterId === 2 ? '#00f0ff' : '#38bdf8';
        this.particles.addExplosion(ev.x, ev.y, popColor, 20);
        this.soundFx.playExplosion(false);
      } else if (ev.type === 'ufo_hit') {
        this.particles.addExplosion(ev.x, ev.y, '#c084fc', 32);
        this.particles.addExplosion(ev.x, ev.y, '#38bdf8', 18);
        this.particles.addExplosion(ev.x, ev.y, '#f43f5e', 12);
        this.soundFx.playUFOExplosion();
      } else if (ev.type === 'ship_hit') {
        this.particles.addExplosion(ev.x, ev.y, '#f43f5e', 35);
        this.soundFx.playExplosion();
        this.screenShake = 16;
      } else if (ev.type === 'fire') {
        this.soundFx.playLaser();
      }
    }

    updateGuestSimulation(dtSeconds = 1 / 60) {
      const refW = this.hostCanvasWidth || this.canvas.width;
      const refH = this.hostCanvasHeight || this.canvas.height;
      const step = (dtSeconds > 0 ? dtSeconds : (1 / 60)) * 60;
      const scale = Math.max(0.42, Math.min(1.2, (refH || 720) / 720));

      for (const s of this.ships) {
        if (s && s.alive) {
          if (s === this.onlineLocalShip && this.guestInputState) {
            if (this.guestInputState.left) {
              s.angle = (((s.angle - 4.5 * step) % 360) + 360) % 360;
            }
            if (this.guestInputState.right) {
              s.angle = (s.angle + 4.5 * step) % 360;
            }
            s.rotation = s.angle;
            s.thrusting = !!this.guestInputState.up;
            s.thrust = s.thrusting;
            if (s.thrusting) {
              const rad = ((s.angle - 90) * Math.PI) / 180;
              const accel = 0.16 * scale * step;
              s.dx += Math.cos(rad) * accel;
              s.dy += Math.sin(rad) * accel;
              if (this.particles && Math.random() < 0.65) {
                const tailDist = s.height * 0.42;
                this.particles.addExhaust(
                  s.x - Math.cos(rad) * tailDist,
                  s.y - Math.sin(rad) * tailDist,
                  s.angle,
                  s.dx,
                  s.dy
                );
              }
            }
            const drag = Math.pow(0.992, step);
            s.dx *= drag;
            s.dy *= drag;
          }
          s.x += s.dx * step;
          s.y += s.dy * step;
          if (s.x < -s.width) s.x = refW + s.width;
          else if (s.x > refW + s.width) s.x = -s.width;
          if (s.y < -s.height) s.y = refH + s.height;
          else if (s.y > refH + s.height) s.y = -s.height;
        }
      }

      if (this.ufo && this.ufo.alive) {
        this.ufo.x += (this.ufo.dx || 0) * step;
        this.ufo.y += (this.ufo.dy || 0) * step;
      }

      for (const r of this.rocks) {
        if (r && !r.popped) {
          r.x += r.dx * step;
          r.y += r.dy * step;
          r.rotation += r.rotSpeed * step;
        }
      }

      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        if (!b || b.hit || b.x < -80 || b.x > refW + 80 || b.y < -80 || b.y > refH + 80) {
          this.bullets.splice(i, 1);
          continue;
        }
        b.x += b.dx * step;
        b.y += b.dy * step;
      }

      for (let i = this.ufoBullets.length - 1; i >= 0; i--) {
        const ub = this.ufoBullets[i];
        if (!ub || ub.hit || ub.x < -80 || ub.x > refW + 80 || ub.y < -80 || ub.y > refH + 80) {
          this.ufoBullets.splice(i, 1);
          continue;
        }
        ub.x += ub.dx * step;
        ub.y += ub.dy * step;
      }

      this.sendGuestInput();

      const leadShip = this.ships.find(s => s && s.alive) || this.ship1;
      this.starfield.update(
        this.state === 'PLAYING' ? leadShip.dx : 0.2,
        this.state === 'PLAYING' ? leadShip.dy : 0
      );
      this.particles.update();
    }

    init() {
      this.resizeCanvas();
      window.addEventListener('resize', () => this.resizeCanvas());
      window.addEventListener('orientationchange', () => {
        setTimeout(() => this.resizeCanvas(), 100);
      });
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', () => this.resizeCanvas());
      }

      this.highScore = parseInt(localStorage.getItem('spaceship_flight_high_score') || '0', 10);
      this.updateHighScoreDisplay(this.highScore);
      this.updateSoundButtons(this.soundFx.enabled);
      this.setHudMode('solo');
      if (this.domElements.settingSound) {
        this.domElements.settingSound.checked = this.soundFx.enabled;
      }
      this.bindInputs();
      this.bindControlsUI();
      this.updateControlsUI();
      this.bindUI();
      this.bindOnlineLobbyUI();
      this.checkUrlRoomParam();
      this.updateShipColorStudioUI();
      if (this.ship1 && this.ship1.sprites && this.ship1.sprites.redNormal) {
        this.ship1.sprites.redNormal.addEventListener('load', () => {
          this.updateShipColorStudioUI();
        });
      }

      // Main Loop with Fixed Timestep Accumulator (Decoupled 60 FPS Physics)
      let lastTime = performance.now();
      let accumulator = 0;
      const FIXED_TIMESTEP = 1000 / 60; // 16.667ms per physics tick (matching original 60Hz physics clock)

      const loop = (currentTime) => {
        let frameTime = currentTime - lastTime;
        lastTime = currentTime;

        // Spiral of death prevention: cap frameTime to at most 100ms (e.g. background tab or major hitch)
        if (frameTime > 100) frameTime = 100;
        if (frameTime < 0) frameTime = 0;

        accumulator += frameTime;

        // Run fixed 60Hz physics updates (with multi-tick turbo speed during RL training and a 12ms frame budget)
        const dtSeconds = FIXED_TIMESTEP / 1000; // Exact seconds per physics step (e.g. 0.016667s)
        const stepStart = performance.now();
        const suppressFX = (this.state === 'PLAYING' && this.rlMode === 'training' && this.trainingSpeed > 2);
        if (this.particles) this.particles.suppress = suppressFX;
        if (this.ship) this.ship.suppressParticles = suppressFX;

        const isTraining = (this.state === 'PLAYING' && this.rlMode === 'training');
        while (accumulator >= FIXED_TIMESTEP) {
          const ticks = isTraining ? this.trainingSpeed : 1;
          for (let s = 0; s < ticks; s++) {
            this.update(dtSeconds);
            if (ticks > 1 && (performance.now() - stepStart) > 12) {
              break;
            }
          }
          accumulator -= FIXED_TIMESTEP;
          if (isTraining && (performance.now() - stepStart) > 12) {
            accumulator = 0;
            break;
          }
        }

        // Render at screen refresh rate
        this.render();

        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    resizeCanvas() {
      const screenW = window.visualViewport ? window.visualViewport.width : window.innerWidth;
      const screenH = window.visualViewport ? window.visualViewport.height : window.innerHeight;

      const isPortrait = screenH > screenW;
      let targetW, targetH;

      if (isPortrait) {
        // Enforce 16:9 widescreen canvas horizontally with letterbox padding
        targetW = Math.floor(screenW);
        targetH = Math.floor(screenW * (9 / 16));
      } else {
        // Fullscreen widescreen in landscape / desktop
        targetW = Math.floor(screenW);
        targetH = Math.floor(screenH);
      }

      setCanvasLogicalSize(this.canvas, this.ctx, targetW, targetH);

      if (this.particles) this.particles.canvas = this.canvas;

      for (const s of [this.ship1, this.ship2]) {
        if (s) s.recalculateSize(this.canvas.width, this.canvas.height);
      }
      if (this.ufo) {
        this.ufo.recalculateSize(this.canvas.width, this.canvas.height);
      }

      if (this.starfield) this.starfield.resize();

      if (this.isOnline && this.gameMode === 'multiplayer') {
        this.updateOnlineHudTags();
      }
    }

    bindInputs() {
      // Keyboard input
      window.addEventListener('keydown', (e) => {
        // If rebinding a key in Settings, intercept immediately
        if (this.listeningKeycap) {
          e.preventDefault();
          e.stopPropagation();
          if (e.code === 'Escape') {
            this.cancelKeyListening();
            return;
          }
          const { player, action } = this.listeningKeycap;
          if (player === 'solo') {
            this.controlsSolo[action] = e.code;
            this.saveControls('solo');
          } else if (player === 'p1') {
            this.controlsP1[action] = e.code;
            this.saveControls('p1');
          } else if (player === 'p2') {
            this.controlsP2[action] = e.code;
            this.saveControls('p2');
          }
          this.cancelKeyListening();
          this.updateControlsUI();
          return;
        }

        const isActionFireOrShield = (
          e.code === this.controlsSolo.fire ||
          e.code === this.controlsSolo.shield ||
          e.code === this.controlsP1.fire ||
          e.code === this.controlsP1.shield ||
          e.code === this.controlsP2.fire ||
          e.code === this.controlsP2.shield ||
          e.code === 'Space' ||
          e.code === 'Enter' ||
          e.code === 'ShiftLeft' ||
          e.code === 'ShiftRight'
        );
        if (this.state === 'PLAYING' && (isActionFireOrShield || e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD')) {
          e.preventDefault();
        }
        if (e.repeat && isActionFireOrShield) return;

        if (this.isOnline) {
          // --- ONLINE CO-OP (Each player uses their personal solo controls on their own device) ---
          const isSoloLeft = (e.code === this.controlsSolo.rotateLeft) || (this.controlsSolo.rotateLeft === 'ArrowLeft' && e.code === 'KeyA');
          const isSoloRight = (e.code === this.controlsSolo.rotateRight) || (this.controlsSolo.rotateRight === 'ArrowRight' && e.code === 'KeyD');
          const isSoloThrust = (e.code === this.controlsSolo.thrust) || (this.controlsSolo.thrust === 'ArrowUp' && e.code === 'KeyW');
          const isSoloFire = (e.code === this.controlsSolo.fire);
          const isSoloShield = (e.code === this.controlsSolo.shield) || (this.controlsSolo.shield === 'ArrowDown' && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyS' || e.code === 'KeyE'));

          if (this.isOnlineHost) {
            const hostShip = (this.onlineRole === 'red') ? this.ship1 : this.ship2;
            const hostKeys = (this.onlineRole === 'red') ? this.keys : this.keysP2;

            if (isSoloLeft) hostKeys.left = true;
            if (isSoloRight) hostKeys.right = true;
            if (isSoloThrust) {
              hostKeys.up = true;
              if (this.state === 'PLAYING' && hostShip.alive) hostShip.setThrust(true);
            }
            if (isSoloFire) {
              hostKeys.fire = true;
              if (this.state === 'PLAYING' && hostShip.alive) {
                const fired = hostShip.fire(this.bullets);
                if (fired) this.networkEvents.push({ type: 'fire', shooterId: hostShip.playerId });
              }
            }
            if (isSoloShield) {
              if (this.state === 'PLAYING' && hostShip.alive) {
                hostShip.triggerEmergencyShield();
                this.updateEnergyDisplay();
              }
            }
          } else {
            // Guest client transmits key states to host
            let inputChanged = false;
            if (isSoloLeft && !this.guestInputState.left) { this.guestInputState.left = true; inputChanged = true; }
            if (isSoloRight && !this.guestInputState.right) { this.guestInputState.right = true; inputChanged = true; }
            if (isSoloThrust && !this.guestInputState.up) {
              this.guestInputState.up = true;
              inputChanged = true;
              if (this.onlineLocalShip && this.onlineLocalShip.alive) this.onlineLocalShip.setThrust(true);
            }
            if (isSoloFire) {
              if (!this.guestInputState.fire) {
                this.guestInputState.fire = true;
                inputChanged = true;
              }
            }
            if (isSoloShield) {
              if (!this.guestInputState.shield) {
                this.guestInputState.shield = true;
                inputChanged = true;
              }
            }
            if (inputChanged) {
              this.sendGuestInput();
            }
          }
        } else if (this.gameMode === 'multiplayer') {
          // --- LOCAL PLAYER 1 (Customizable, default OKL; + M) ---
          if (e.code === this.controlsP1.rotateLeft) this.keys.left = true;
          if (e.code === this.controlsP1.rotateRight) this.keys.right = true;
          if (e.code === this.controlsP1.thrust) {
            this.keys.up = true;
            if (this.state === 'PLAYING' && this.ship1.alive) this.ship1.setThrust(true);
          }
          if (e.code === this.controlsP1.fire) {
            this.keys.fire = true;
            if (this.state === 'PLAYING' && this.ship1.alive) this.ship1.fire(this.bullets);
          }
          if (e.code === this.controlsP1.shield) {
            if (this.state === 'PLAYING' && this.ship1.alive) {
              this.ship1.triggerEmergencyShield();
              this.updateEnergyDisplay();
            }
          }

          // --- LOCAL PLAYER 2 (Customizable, default WASD + Shift) ---
          if (e.code === this.controlsP2.rotateLeft) this.keysP2.left = true;
          if (e.code === this.controlsP2.rotateRight) this.keysP2.right = true;
          if (e.code === this.controlsP2.thrust) {
            this.keysP2.up = true;
            if (this.state === 'PLAYING' && this.ship2.alive) this.ship2.setThrust(true);
          }
          if (e.code === this.controlsP2.fire) {
            this.keysP2.fire = true;
            if (this.state === 'PLAYING' && this.ship2.alive) this.ship2.fire(this.bullets);
          }
          if (e.code === this.controlsP2.shield) {
            if (this.state === 'PLAYING' && this.ship2.alive) {
              this.ship2.triggerEmergencyShield();
              this.updateEnergyDisplay();
            }
          }
        } else {
          // --- SOLO MODE (Customizable, with classic WASD/Arrow secondary fallbacks) ---
          const isSoloLeft = (e.code === this.controlsSolo.rotateLeft) || (this.controlsSolo.rotateLeft === 'ArrowLeft' && e.code === 'KeyA');
          const isSoloRight = (e.code === this.controlsSolo.rotateRight) || (this.controlsSolo.rotateRight === 'ArrowRight' && e.code === 'KeyD');
          const isSoloThrust = (e.code === this.controlsSolo.thrust) || (this.controlsSolo.thrust === 'ArrowUp' && e.code === 'KeyW');
          const isSoloFire = (e.code === this.controlsSolo.fire);
          const isSoloShield = (e.code === this.controlsSolo.shield) || (this.controlsSolo.shield === 'ArrowDown' && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyS' || e.code === 'KeyE'));

          if (isSoloLeft) this.keys.left = true;
          if (isSoloRight) this.keys.right = true;
          if (isSoloThrust) {
            this.keys.up = true;
            if (this.state === 'PLAYING' && this.ship.alive) this.ship.setThrust(true);
          }
          if (isSoloFire) {
            this.keys.fire = true;
            if (this.state === 'PLAYING' && this.ship.alive) this.ship.fire(this.bullets);
          }
          if (isSoloShield) {
            if (this.state === 'PLAYING' && this.ship.alive) {
              this.ship.triggerEmergencyShield();
              this.updateEnergyDisplay();
            }
          }
        }

        if (e.code === 'KeyP' || e.code === 'Escape') {
          if (this.domElements.settingsModal && this.domElements.settingsModal.classList.contains('active')) {
            this.hideModals();
            return;
          }
          if (this.domElements.instructionsModal && this.domElements.instructionsModal.classList.contains('active')) {
            this.hideModals();
            return;
          }
          if (this.domElements.creditsModal && this.domElements.creditsModal.classList.contains('active')) {
            this.hideModals();
            return;
          }

          if (this.rlMode) {
            this.exitRLMode();
          } else {
            this.togglePause();
          }
        }
        if (e.code === 'KeyU') {
          if (this.state === 'PLAYING') {
            this.spawnUFO();
          }
        }
        if (e.code === 'KeyG') {
          this.unlimitedShield = !this.unlimitedShield;
          for (const s of this.ships) {
            s.unlimitedShield = this.unlimitedShield;
            s.invincible = this.unlimitedShield;
            s.unlimitedAmmo = this.unlimitedShield;
            if (this.unlimitedShield) {
              s.energy = s.maxEnergy;
              s.shieldEnergy = s.maxShieldEnergy;
            }
          }
          if (this.domElements.settingUnlimitedShield) {
            this.domElements.settingUnlimitedShield.checked = this.unlimitedShield;
          }
          this.updateEnergyDisplay();
          console.log('God Mode toggled:', this.unlimitedShield);
        }
      });

      window.addEventListener('keyup', (e) => {
        if (this.isOnline) {
          const isSoloLeft = (e.code === this.controlsSolo.rotateLeft) || (this.controlsSolo.rotateLeft === 'ArrowLeft' && e.code === 'KeyA');
          const isSoloRight = (e.code === this.controlsSolo.rotateRight) || (this.controlsSolo.rotateRight === 'ArrowRight' && e.code === 'KeyD');
          const isSoloThrust = (e.code === this.controlsSolo.thrust) || (this.controlsSolo.thrust === 'ArrowUp' && e.code === 'KeyW');
          const isSoloFire = (e.code === this.controlsSolo.fire);

          if (this.isOnlineHost) {
            const hostShip = (this.onlineRole === 'red') ? this.ship1 : this.ship2;
            const hostKeys = (this.onlineRole === 'red') ? this.keys : this.keysP2;
            if (isSoloLeft) hostKeys.left = false;
            if (isSoloRight) hostKeys.right = false;
            if (isSoloThrust) {
              hostKeys.up = false;
              if (this.state === 'PLAYING' && hostShip.alive) hostShip.setThrust(false);
            }
            if (isSoloFire) hostKeys.fire = false;
          } else {
            let inputChanged = false;
            if (isSoloLeft && this.guestInputState.left) { this.guestInputState.left = false; inputChanged = true; }
            if (isSoloRight && this.guestInputState.right) { this.guestInputState.right = false; inputChanged = true; }
            if (isSoloThrust && this.guestInputState.up) {
              this.guestInputState.up = false;
              inputChanged = true;
              if (this.onlineLocalShip && this.onlineLocalShip.alive) this.onlineLocalShip.setThrust(false);
            }
            if (isSoloFire && this.guestInputState.fire) { this.guestInputState.fire = false; inputChanged = true; }
            if (this.guestInputState.shield) { this.guestInputState.shield = false; inputChanged = true; }
            if (inputChanged) {
              this.sendGuestInput();
            }
          }
        } else if (this.gameMode === 'multiplayer') {
          // --- PLAYER 1 ---
          if (e.code === this.controlsP1.rotateLeft) this.keys.left = false;
          if (e.code === this.controlsP1.rotateRight) this.keys.right = false;
          if (e.code === this.controlsP1.thrust) {
            this.keys.up = false;
            if (this.state === 'PLAYING' && this.ship1.alive) this.ship1.setThrust(false);
          }
          if (e.code === this.controlsP1.fire) this.keys.fire = false;

          // --- PLAYER 2 ---
          if (e.code === this.controlsP2.rotateLeft) this.keysP2.left = false;
          if (e.code === this.controlsP2.rotateRight) this.keysP2.right = false;
          if (e.code === this.controlsP2.thrust) {
            this.keysP2.up = false;
            if (this.state === 'PLAYING' && this.ship2.alive) this.ship2.setThrust(false);
          }
          if (e.code === this.controlsP2.fire) this.keysP2.fire = false;
        } else {
          // --- SOLO MODE ---
          const isSoloLeft = (e.code === this.controlsSolo.rotateLeft) || (this.controlsSolo.rotateLeft === 'ArrowLeft' && e.code === 'KeyA');
          const isSoloRight = (e.code === this.controlsSolo.rotateRight) || (this.controlsSolo.rotateRight === 'ArrowRight' && e.code === 'KeyD');
          const isSoloThrust = (e.code === this.controlsSolo.thrust) || (this.controlsSolo.thrust === 'ArrowUp' && e.code === 'KeyW');
          const isSoloFire = (e.code === this.controlsSolo.fire);

          if (isSoloLeft) this.keys.left = false;
          if (isSoloRight) this.keys.right = false;
          if (isSoloThrust) {
            this.keys.up = false;
            if (this.state === 'PLAYING' && this.ship.alive) this.ship.setThrust(false);
          }
          if (isSoloFire) this.keys.fire = false;
        }
      });

      // On-screen touch buttons
      const bindTouchBtn = (btn, onDown, onUp) => {
        if (!btn) return;
        const handleDown = (e) => {
          e.preventDefault();
          btn.classList.add('pressed');
          onDown();
        };
        const handleUp = (e) => {
          e.preventDefault();
          btn.classList.remove('pressed');
          onUp();
        };
        btn.addEventListener('pointerdown', handleDown);
        btn.addEventListener('pointerup', handleUp);
        btn.addEventListener('pointercancel', handleUp);
      };

      bindTouchBtn(
        this.domElements.btnLeft,
        () => {
          if (this.isOnline && !this.isOnlineHost) {
            this.guestInputState.left = true;
            this.sendGuestInput();
          } else if (this.isOnline && this.isOnlineHost) {
            const hostKeys = (this.onlineRole === 'red') ? this.keys : this.keysP2;
            hostKeys.left = true;
          } else {
            this.keys.left = true;
          }
        },
        () => {
          if (this.isOnline && !this.isOnlineHost) {
            this.guestInputState.left = false;
            this.sendGuestInput();
          } else if (this.isOnline && this.isOnlineHost) {
            const hostKeys = (this.onlineRole === 'red') ? this.keys : this.keysP2;
            hostKeys.left = false;
          } else {
            this.keys.left = false;
          }
        }
      );

      bindTouchBtn(
        this.domElements.btnRight,
        () => {
          if (this.isOnline && !this.isOnlineHost) {
            this.guestInputState.right = true;
            this.sendGuestInput();
          } else if (this.isOnline && this.isOnlineHost) {
            const hostKeys = (this.onlineRole === 'red') ? this.keys : this.keysP2;
            hostKeys.right = true;
          } else {
            this.keys.right = true;
          }
        },
        () => {
          if (this.isOnline && !this.isOnlineHost) {
            this.guestInputState.right = false;
            this.sendGuestInput();
          } else if (this.isOnline && this.isOnlineHost) {
            const hostKeys = (this.onlineRole === 'red') ? this.keys : this.keysP2;
            hostKeys.right = false;
          } else {
            this.keys.right = false;
          }
        }
      );

      bindTouchBtn(
        this.domElements.btnEmergencyShield,
        () => {
          if (this.isOnline && !this.isOnlineHost) {
            this.guestInputState.shield = true;
            this.sendGuestInput();
            this.guestInputState.shield = false;
          } else {
            if (this.state === 'PLAYING') {
              this.ship.triggerEmergencyShield();
              this.updateEnergyDisplay();
            }
          }
        },
        () => { }
      );

      bindTouchBtn(
        this.domElements.btnThrust,
        () => {
          if (this.isOnline && !this.isOnlineHost) {
            this.guestInputState.up = true;
            this.sendGuestInput();
            if (this.onlineLocalShip && this.onlineLocalShip.alive) this.onlineLocalShip.setThrust(true);
          } else if (this.isOnline && this.isOnlineHost) {
            const hostKeys = (this.onlineRole === 'red') ? this.keys : this.keysP2;
            hostKeys.up = true;
            if (this.state === 'PLAYING') this.ship.setThrust(true);
          } else {
            this.keys.up = true;
            if (this.state === 'PLAYING') this.ship.setThrust(true);
          }
        },
        () => {
          if (this.isOnline && !this.isOnlineHost) {
            this.guestInputState.up = false;
            this.sendGuestInput();
            if (this.onlineLocalShip && this.onlineLocalShip.alive) this.onlineLocalShip.setThrust(false);
          } else if (this.isOnline && this.isOnlineHost) {
            const hostKeys = (this.onlineRole === 'red') ? this.keys : this.keysP2;
            hostKeys.up = false;
            if (this.state === 'PLAYING') this.ship.setThrust(false);
          } else {
            this.keys.up = false;
            if (this.state === 'PLAYING') this.ship.setThrust(false);
          }
        }
      );

      bindTouchBtn(
        this.domElements.btnFire,
        () => {
          if (this.isOnline && !this.isOnlineHost) {
            this.guestInputState.fire = true;
            this.sendGuestInput();
          } else if (this.isOnline && this.isOnlineHost) {
            const hostShip = (this.onlineRole === 'red') ? this.ship1 : this.ship2;
            if (this.state === 'PLAYING' && hostShip.alive) {
              const fired = hostShip.fire(this.bullets);
              if (fired) this.networkEvents.push({ type: 'fire', shooterId: hostShip.playerId });
            }
          } else {
            if (this.state === 'PLAYING') this.ship.fire(this.bullets);
          }
        },
        () => {
          if (this.isOnline && !this.isOnlineHost) {
            this.guestInputState.fire = false;
            this.sendGuestInput();
          }
        }
      );

      // Direct canvas interactions (Tap = fire, Hold = thrust)
      let canvasTouchHold = null;
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.state !== 'PLAYING') return;
        // Skip direct canvas tap/hold if on-screen D-pad touch controls are actively visible
        if (
          this.domElements.touchControls &&
          !this.domElements.touchControls.classList.contains('hidden') &&
          !this.domElements.touchControls.classList.contains('auto-hide')
        ) {
          return;
        }
        // Normalize pointer Y against canvas bounding box
        const rect = this.canvas.getBoundingClientRect();
        if (e.clientY - rect.top < 70) return;

        this.soundFx.init();
        this.soundFx.resume();

        if (canvasTouchHold) clearTimeout(canvasTouchHold);
        canvasTouchHold = setTimeout(() => {
          if (this.isOnline && !this.isOnlineHost) {
            this.guestInputState.up = true;
            this.sendGuestInput();
            if (this.onlineLocalShip && this.onlineLocalShip.alive) this.onlineLocalShip.setThrust(true);
          } else {
            this.ship.setThrust(true);
          }
        }, 180);
      });

      this.canvas.addEventListener('pointerup', (e) => {
        if (this.state !== 'PLAYING') return;
        if (this.isOnline && !this.isOnlineHost) {
          if (canvasTouchHold) {
            clearTimeout(canvasTouchHold);
            canvasTouchHold = null;
            // Tap to fire streamed to authoritative host (never spawn rogue local bullet)
            this.guestInputState.fire = true;
            this.sendGuestInput();
            setTimeout(() => {
              this.guestInputState.fire = false;
              this.sendGuestInput();
            }, 50);
          }
          this.guestInputState.up = false;
          this.sendGuestInput();
          if (this.onlineLocalShip && this.onlineLocalShip.alive) this.onlineLocalShip.setThrust(false);
          return;
        }
        if (canvasTouchHold) {
          clearTimeout(canvasTouchHold);
          canvasTouchHold = null;
          // Tap fired
          this.ship.fire(this.bullets);
        }
        this.ship.setThrust(false);
      });

      const cancelCanvasTouchHold = () => {
        if (canvasTouchHold) {
          clearTimeout(canvasTouchHold);
          canvasTouchHold = null;
        }
        if (this.isOnline && !this.isOnlineHost) {
          this.guestInputState.up = false;
          this.sendGuestInput();
          if (this.onlineLocalShip && this.onlineLocalShip.alive) this.onlineLocalShip.setThrust(false);
        } else if (this.ship) {
          this.ship.setThrust(false);
        }
      };

      this.canvas.addEventListener('pointercancel', cancelCanvasTouchHold);
      this.canvas.addEventListener('pointerleave', cancelCanvasTouchHold);
    }

    bindUI() {
      // Menu Navigation
      this.domElements.playBtn.addEventListener('click', () => this.startGame('solo'));
      if (this.domElements.multiplayerBtn) {
        this.domElements.multiplayerBtn.addEventListener('click', () => this.startMultiplayer());
      }
      if (this.domElements.watchTrainedBtn) {
        this.domElements.watchTrainedBtn.addEventListener('click', () => this.startWatchTrainedAI());
      }
      if (this.domElements.watchTrainBtn) {
        this.domElements.watchTrainBtn.addEventListener('click', () => this.startWatchAITraining());
      }
      this.domElements.settingsBtn.addEventListener('click', () => this.showModal('settings'));
      this.domElements.instructionsBtn.addEventListener('click', () => this.showModal('instructions'));
      this.domElements.creditsBtn.addEventListener('click', () => this.showModal('credits'));

      // AI & Training HUD Controls
      if (this.domElements.exitAiBtn) {
        this.domElements.exitAiBtn.addEventListener('click', () => this.exitRLMode());
      }
      if (this.domElements.exitTrainBtn) {
        this.domElements.exitTrainBtn.addEventListener('click', () => this.exitRLMode());
      }
      if (this.domElements.reseedRlBtn) {
        this.domElements.reseedRlBtn.addEventListener('click', () => {
          if (this.rlAgent) {
            this.rlAgent.resetForNewTraining();
            this.finishTrainingEpisode(0);
          }
        });
      }
      if (this.domElements.rlSpeedBtns) {
        this.domElements.rlSpeedBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            this.domElements.rlSpeedBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            this.trainingSpeed = parseInt(btn.dataset.speed, 10) || 1;
          });
        });
      }

      // Modals Close
      this.domElements.closeInstructionsBtn.addEventListener('click', () => this.hideModals());
      this.domElements.closeCreditsBtn.addEventListener('click', () => this.hideModals());
      this.domElements.closeSettingsBtn.addEventListener('click', () => {
        if (this.state === 'PAUSED') {
          this.showModal('pause');
        } else {
          this.hideModals();
        }
      });

      // Pause Menu
      this.domElements.pauseBtn.addEventListener('click', () => this.togglePause());
      if (this.domElements.pauseBtnMp) {
        this.domElements.pauseBtnMp.addEventListener('click', () => this.togglePause());
      }
      this.domElements.resumeBtn.addEventListener('click', () => this.resumeGame());
      this.domElements.restartBtn.addEventListener('click', () => this.restartGame());
      this.domElements.pauseSettingsBtn.addEventListener('click', () => this.showModal('settings'));
      this.domElements.quitBtn.addEventListener('click', () => this.quitToMainMenu());

      // Game Over
      this.domElements.retryBtn.addEventListener('click', () => {
        if (this.isOnline) {
          this.toggleRematchReady();
          return;
        }
        if (this.rlMode === 'trained') {
          this.startWatchTrainedAI();
        } else if (this.rlMode === 'training') {
          this.startWatchAITraining();
        } else {
          this.startGame(this.gameMode);
        }
      });
      this.domElements.gameOverQuitBtn.addEventListener('click', () => {
        if (this.isOnline) {
          if (this.isOnlineHost) {
            this.onlineHostRematchReady = false;
            if (this.network) this.network.sendRematchReady(false, 'host');
            this.checkHostRematchReadiness();
          } else {
            this.onlineGuestRematchReady = false;
            if (this.network) this.network.sendRematchReady(false, 'guest');
          }
          this.abortRematchCountdown('A pilot left the match');
        }
        this.quitToMainMenu();
      });

      // Sound Toggle
      const toggleSoundAction = () => {
        this.soundFx.enabled = !this.soundFx.enabled;
        this.updateSoundButtons(this.soundFx.enabled);
        if (this.domElements.settingSound) this.domElements.settingSound.checked = this.soundFx.enabled;
        try {
          localStorage.setItem('spaceship_flight_sound', this.soundFx.enabled.toString());
        } catch (e) { }
      };

      this.domElements.soundToggleBtn.addEventListener('click', toggleSoundAction);
      if (this.domElements.soundToggleBtnMp) {
        this.domElements.soundToggleBtnMp.addEventListener('click', toggleSoundAction);
      }

      if (this.domElements.settingSound) {
        this.domElements.settingSound.addEventListener('change', (e) => {
          this.soundFx.enabled = e.target.checked;
          this.updateSoundButtons(this.soundFx.enabled);
          try {
            localStorage.setItem('spaceship_flight_sound', this.soundFx.enabled.toString());
          } catch (e) { }
        });
      }

      // Ship Color Studio UI Wiring (Solo, 2-Player Local, & Online Co-op)
      if (this.domElements.colorTargetP1Btn) {
        this.domElements.colorTargetP1Btn.addEventListener('click', () => {
          this.colorStudioTarget = 'p1';
          this.updateShipColorStudioUI();
        });
      }
      if (this.domElements.colorTargetP2Btn) {
        this.domElements.colorTargetP2Btn.addEventListener('click', () => {
          this.colorStudioTarget = 'p2';
          this.updateShipColorStudioUI();
        });
      }

      if (this.domElements.colorPresetsGrid) {
        this.domElements.colorPresetsGrid.addEventListener('click', (e) => {
          const chip = e.target.closest('.color-preset-chip');
          if (!chip || !chip.dataset.color) return;
          this.setShipColor(this.colorStudioTarget || 'p1', chip.dataset.color);
        });
      }

      if (this.domElements.shipColorPicker) {
        const handleCustomColorInput = (e) => {
          this.setShipColor(this.colorStudioTarget || 'p1', e.target.value);
        };
        this.domElements.shipColorPicker.addEventListener('input', handleCustomColorInput);
        this.domElements.shipColorPicker.addEventListener('change', handleCustomColorInput);
      }

      // Tab 3 Mini Header Color Pickers
      if (this.domElements.tab3P1ColorPicker) {
        const handleP1MiniColor = (e) => {
          this.setShipColor('p1', e.target.value);
        };
        this.domElements.tab3P1ColorPicker.addEventListener('input', handleP1MiniColor);
        this.domElements.tab3P1ColorPicker.addEventListener('change', handleP1MiniColor);
      }
      if (this.domElements.tab3P2ColorPicker) {
        const handleP2MiniColor = (e) => {
          this.setShipColor('p2', e.target.value);
        };
        this.domElements.tab3P2ColorPicker.addEventListener('input', handleP2MiniColor);
        this.domElements.tab3P2ColorPicker.addEventListener('change', handleP2MiniColor);
      }

      // Online Lobby Color Studio Wiring - Guest
      if (this.domElements.onlineColorSwatches) {
        this.domElements.onlineColorSwatches.addEventListener('click', (e) => {
          const chip = e.target.closest('.online-preset-chip');
          if (!chip || !chip.dataset.color) return;
          const target = (this.onlineLocalPlayerId === 2) ? 'p2' : 'p1';
          this.setShipColor(target, chip.dataset.color);
        });
      }
      if (this.domElements.onlineShipColorPicker) {
        const handleOnlinePicker = (e) => {
          const target = (this.onlineLocalPlayerId === 2) ? 'p2' : 'p1';
          this.setShipColor(target, e.target.value);
        };
        this.domElements.onlineShipColorPicker.addEventListener('input', handleOnlinePicker);
        this.domElements.onlineShipColorPicker.addEventListener('change', handleOnlinePicker);
      }

      // Online Lobby Color Studio Wiring - Host
      if (this.domElements.hostColorSwatches) {
        this.domElements.hostColorSwatches.addEventListener('click', (e) => {
          const chip = e.target.closest('.online-preset-chip');
          if (!chip || !chip.dataset.color) return;
          const target = (this.onlineRole === 'blue') ? 'p2' : 'p1';
          this.setShipColor(target, chip.dataset.color);
        });
      }
      if (this.domElements.hostShipColorPicker) {
        const handleHostPicker = (e) => {
          const target = (this.onlineRole === 'blue') ? 'p2' : 'p1';
          this.setShipColor(target, e.target.value);
        };
        this.domElements.hostShipColorPicker.addEventListener('input', handleHostPicker);
        this.domElements.hostShipColorPicker.addEventListener('change', handleHostPicker);
      }

      // Match Laser to Ship Color setting
      if (this.domElements.settingMatchLaserColor) {
        this.domElements.settingMatchLaserColor.checked = this.matchLaserColor;
        this.domElements.settingMatchLaserColor.addEventListener('change', (e) => {
          this.setMatchLaserColor(e.target.checked);
        });
      }

      // Visual OG Ship Selection Buttons
      if (this.domElements.selectRedShip) {
        this.domElements.selectRedShip.addEventListener('click', () => {
          const target = this.colorStudioTarget || 'p1';
          this.setShipColor(target, '#850101');
          if (target === 'p1') {
            this.ship1.selectedSkin = 'red';
            if (this.ship) this.ship.selectedSkin = 'red';
          }
        });
      }
      if (this.domElements.selectBlueShip) {
        this.domElements.selectBlueShip.addEventListener('click', () => {
          const target = this.colorStudioTarget || 'p1';
          this.setShipColor(target, '#0211d0');
          if (target === 'p1') {
            this.ship1.selectedSkin = 'blue';
            if (this.ship) this.ship.selectedSkin = 'blue';
          }
        });
      }

      // Ship size slider
      if (this.domElements.settingShipSize) {
        this.domElements.settingShipSize.value = this.ship.scalePercent;
        if (this.domElements.shipSizeVal) {
          this.domElements.shipSizeVal.textContent = `${this.ship.scalePercent}%`;
        }
        this.domElements.settingShipSize.addEventListener('input', (e) => {
          const val = parseInt(e.target.value, 10);
          for (const s of [this.ship1, this.ship2]) {
            if (s) s.setScalePercent(val);
          }
          if (this.ufo) {
            this.ufo.recalculateSize();
          }
          if (this.domElements.shipSizeVal) {
            this.domElements.shipSizeVal.textContent = `${val}%`;
          }
        });
      }

      // Button size slider
      if (this.domElements.settingBtnSize) {
        this.domElements.settingBtnSize.value = this.btnSize;
        if (this.domElements.btnSizeVal) {
          this.domElements.btnSizeVal.textContent = `${this.btnSize}px`;
        }
        this.domElements.settingBtnSize.addEventListener('input', (e) => {
          const val = parseInt(e.target.value, 10);
          this.applyBtnSize(val);
          if (this.domElements.btnSizeVal) {
            this.domElements.btnSizeVal.textContent = `${val}px`;
          }
        });
      }

      // Background stars toggle
      if (this.domElements.settingStars) {
        this.domElements.settingStars.checked = this.showStars;
        this.domElements.settingStars.addEventListener('change', (e) => {
          this.showStars = e.target.checked;
          try {
            localStorage.setItem('spaceship_flight_show_stars', this.showStars.toString());
          } catch (err) { }
        });
      }

      // Difficulty setting
      if (this.domElements.settingDifficulty) {
        this.domElements.settingDifficulty.value = this.difficulty;
        this.domElements.settingDifficulty.addEventListener('change', (e) => {
          this.setDifficulty(e.target.value);
        });
      }

      // Alien UFO / Saucer toggle
      if (this.domElements.settingUFO) {
        this.domElements.settingUFO.checked = this.enableUFO;
        this.domElements.settingUFO.addEventListener('change', (e) => {
          this.enableUFO = e.target.checked;
          if (!this.enableUFO && this.ufo) {
            this.ufo = null;
          }
          try {
            localStorage.setItem('spaceship_flight_enable_ufo', this.enableUFO.toString());
          } catch (err) { }
        });
      }

      // Power Mode / Energy System Selector
      if (this.domElements.powerModeSelector) {
        const cards = this.domElements.powerModeSelector.querySelectorAll('.power-mode-card');
        cards.forEach((card) => {
          if (card.dataset.mode === this.powerMode) {
            card.classList.add('active');
          } else {
            card.classList.remove('active');
          }

          card.addEventListener('click', () => {
            cards.forEach((c) => c.classList.remove('active'));
            card.classList.add('active');
            this.setPowerMode(card.dataset.mode);
          });
        });
      }

      // On-ship status bars setting
      if (this.domElements.settingStatusBars) {
        this.domElements.settingStatusBars.checked = this.showStatusBars;
        this.domElements.settingStatusBars.addEventListener('change', (e) => {
          this.showStatusBars = e.target.checked;
          for (const s of this.ships) {
            s.showStatusBars = this.showStatusBars;
          }
          try {
            localStorage.setItem('spaceship_flight_show_status_bars', this.showStatusBars.toString());
          } catch (err) { }
        });
      }

      // Unlimited Shield setting (God Mode)
      if (this.domElements.settingUnlimitedShield) {
        this.domElements.settingUnlimitedShield.checked = this.unlimitedShield;
        this.domElements.settingUnlimitedShield.addEventListener('change', (e) => {
          this.unlimitedShield = e.target.checked;
          for (const s of this.ships) {
            s.unlimitedShield = this.unlimitedShield;
            s.unlimitedAmmo = this.unlimitedShield;
            s.invincible = this.unlimitedShield;
            if (this.unlimitedShield) {
              s.energy = s.maxEnergy;
              s.shieldEnergy = s.maxShieldEnergy;
            }
          }
          this.updateEnergyDisplay();
          try {
            localStorage.setItem('spaceship_flight_unlimited_shield', this.unlimitedShield.toString());
          } catch (err) { }
        });
      }

      // Touch controls visibility setting
      this.domElements.settingTouchControls.addEventListener('change', (e) => {
        const val = e.target.value;
        this.domElements.touchControls.classList.remove('hidden', 'auto-hide');
        if (val === 'hidden') {
          this.domElements.touchControls.classList.add('hidden');
        } else if (val === 'auto') {
          this.domElements.touchControls.classList.add('auto-hide');
        }
      });
    }

    showModal(modalName) {
      this.hideModals();
      if (modalName === 'settings') {
        this.domElements.settingsModal.classList.add('active');
        if (this.domElements.settingStatusBars) {
          this.domElements.settingStatusBars.checked = this.showStatusBars;
        }
        if (this.domElements.powerModeSelector) {
          const cards = this.domElements.powerModeSelector.querySelectorAll('.power-mode-card');
          cards.forEach((c) => {
            if (c.dataset.mode === this.powerMode) {
              c.classList.add('active');
            } else {
              c.classList.remove('active');
            }
          });
        }
      }
      if (modalName === 'instructions') this.domElements.instructionsModal.classList.add('active');
      if (modalName === 'credits') this.domElements.creditsModal.classList.add('active');
      if (modalName === 'pause') this.domElements.pauseModal.classList.add('active');
      if (modalName === 'gameover') this.domElements.gameOverModal.classList.add('active');
      if (modalName === 'onlineLobby' && this.domElements.onlineLobbyModal) {
        this.domElements.onlineLobbyModal.classList.add('active');
      }
    }

    hideModals() {
      this.cancelKeyListening();
      this.domElements.settingsModal.classList.remove('active');
      this.domElements.instructionsModal.classList.remove('active');
      this.domElements.creditsModal.classList.remove('active');
      this.domElements.pauseModal.classList.remove('active');
      this.domElements.gameOverModal.classList.remove('active');
      if (this.domElements.onlineLobbyModal) {
        this.domElements.onlineLobbyModal.classList.remove('active');
      }
      if (this.state === 'START') {
        this.domElements.startScreen.classList.add('active');
      }
    }

    startMultiplayer() {
      this.startGame('multiplayer');
    }

    startGame(mode = 'solo') {
      this.gameMode = mode;
      this.p1Kills = 0;
      this.p2Kills = 0;
      this.rlMode = null;
      if (this.rlAgent) this.rlAgent.mode = 'idle';
      this.lastStepDecision = null;
      if (this.domElements.aiTelemetryHud) this.domElements.aiTelemetryHud.classList.add('hidden');
      if (this.domElements.rlTrainingHud) this.domElements.rlTrainingHud.classList.add('hidden');

      this.soundFx.init();
      this.soundFx.resume();
      this.soundFx.stopThrust(true);
      this.keys.left = false;
      this.keys.right = false;
      this.keys.up = false;
      this.keys.fire = false;
      if (this.keysP2) {
        this.keysP2.left = false;
        this.keysP2.right = false;
        this.keysP2.up = false;
        this.keysP2.fire = false;
      }
      this.hideModals();
      this.domElements.startScreen.classList.remove('active');

      if (this.onlineLobbyCountdownTimer) {
        clearInterval(this.onlineLobbyCountdownTimer);
        this.onlineLobbyCountdownTimer = null;
      }
      this.onlineLobbyCountdown = null;
      this.hideLobbyCountdownOverlay();

      if (this.onlineRematchCountdownTimer) {
        clearInterval(this.onlineRematchCountdownTimer);
        this.onlineRematchCountdownTimer = null;
      }
      this.onlineRematchCountdown = null;
      this.hideRematchCountdown();

      this.score = 0;
      this.updateScore(0);
      this.updateHighScoreDisplay(this.highScore);
      this.bullets = [];
      this.bulletIdSeq = 0;
      this.ufoBulletIdSeq = 0;
      this.rocks = [];
      this.rockSpawnTimer = -150; // Grace period: ~2.5s before continuous spawning kicks in
      this.ufo = null;
      this.ufoBullets = [];
      this.ufoSpawnTimer = 0;
      this.ufoTargetShip = null;
      this.ufoTargetTimer = 0;
      this.particles.clear();

      this.setHudMode(this.gameMode);

      if (this.gameMode === 'multiplayer' && !this.isOnline) {
        const isCoarsePointer = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window);
        if (isCoarsePointer) {
          this.showCoopHardwareKeyboardNotice();
        }
      }

      if (this.gameMode === 'multiplayer') {
        const w = this.canvas.width;
        const h = this.canvas.height;
        this.ship1.selectedSkin = 'red';
        this.ship1.customColor = this.shipColorP1;
        this.ship1.matchLaserColor = this.matchLaserColor;
        this.ship1.playerId = 1;
        this.ship1.powerMode = this.powerMode;
        this.ship1.showStatusBars = this.showStatusBars;
        this.ship1.unlimitedShield = this.unlimitedShield;
        this.ship1.unlimitedAmmo = this.unlimitedShield;
        this.ship1.reset(true, w * 0.62, h * 0.55);

        this.ship2.selectedSkin = 'blue';
        this.ship2.customColor = this.shipColorP2;
        this.ship2.matchLaserColor = this.matchLaserColor;
        this.ship2.playerId = 2;
        this.ship2.powerMode = this.powerMode;
        this.ship2.showStatusBars = this.showStatusBars;
        this.ship2.unlimitedShield = this.unlimitedShield;
        this.ship2.unlimitedAmmo = this.unlimitedShield;
        this.ship2.reset(true, w * 0.38, h * 0.55);

        this.ships = [this.ship1, this.ship2];
        this.ship = (this.isOnline && this.onlineLocalShip) ? this.onlineLocalShip : this.ship1;
      } else {
        this.ship1.reset(true);
        this.ship1.customColor = this.shipColorP1;
        this.ship1.matchLaserColor = this.matchLaserColor;
        this.ship1.powerMode = this.powerMode;
        this.ship1.showStatusBars = this.showStatusBars;
        this.ship1.unlimitedShield = this.unlimitedShield;
        this.ship1.unlimitedAmmo = this.unlimitedShield;
        this.ships = [this.ship1];
        this.ship = this.ship1;
      }

      this.updateLivesDisplay();
      this.updateEnergyDisplay();

      // Initial rocks spawn based on difficulty with staggered distances (only for solo, local mp, or online host)
      if (!this.isOnline || this.isOnlineHost) {
        const initialCount = this.difficulty === 'easy' ? 2 : this.difficulty === 'hard' ? 4 : 3;
        for (let i = 0; i < initialCount; i++) {
          const spawnOffset = 15 + i * 90;
          this.rocks.push(new Rock(this.canvas.width, this.canvas.height, this.rockSpeedMultiplier, spawnOffset));
        }
      }

      this.state = 'PLAYING';
    }

    showCoopHardwareKeyboardNotice() {
      let banner = document.getElementById('coopHardwareKeyboardNotice');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'coopHardwareKeyboardNotice';
        banner.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:9999;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.65);border-radius:10px;padding:10px 18px;color:#e0f2fe;font-family:"Share Tech Mono",monospace;font-size:12px;letter-spacing:0.6px;display:flex;align-items:center;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,0.6);max-width:92vw;text-align:center;';
        const textSpan = document.createElement('span');
        textSpan.textContent = '⌨️ 2-PLAYER LOCAL CO-OP: Connect a hardware keyboard or gamepad for Player 2 controls (or use Online Co-Op on two devices).';
        const closeBtn = document.createElement('button');
        closeBtn.textContent = '✕';
        closeBtn.style.cssText = 'background:transparent;border:1px solid rgba(56,189,248,0.4);color:#38bdf8;border-radius:6px;padding:2px 7px;cursor:pointer;font-size:11px;';
        closeBtn.addEventListener('click', () => {
          banner.style.display = 'none';
        });
        banner.appendChild(textSpan);
        banner.appendChild(closeBtn);
        document.body.appendChild(banner);
      }
      banner.style.display = 'flex';
      if (this._coopNoticeTimeout) clearTimeout(this._coopNoticeTimeout);
      this._coopNoticeTimeout = setTimeout(() => {
        if (banner) banner.style.display = 'none';
      }, 6500);
    }

    startWatchTrainedAI() {
      if (!this.rlAgent) return;
      this.gameMode = 'solo';
      this.ships = [this.ship1];
      this.ship = this.ship1;
      this.ship.selectedSkin = this.selectedSkin || 'red';
      this.ship.powerMode = this.powerMode;
      this.ship.showStatusBars = this.showStatusBars;
      this.ship.unlimitedShield = this.unlimitedShield;
      this.ship.unlimitedAmmo = this.unlimitedShield;
      this.rlMode = 'trained';
      this.rlAgent.mode = 'play';
      this.lastStepDecision = null;

      this.soundFx.init();
      this.soundFx.resume();
      this.soundFx.stopThrust(true);
      // Explicitly mute sound for AI play as requested
      this.soundFx.enabled = false;
      this.updateSoundButtons(false);
      this.setHudMode('solo');
      if (this.domElements.settingSound) this.domElements.settingSound.checked = false;
      this.keys.up = false;
      this.hideModals();
      this.domElements.startScreen.classList.remove('active');

      if (this.domElements.aiTelemetryHud) this.domElements.aiTelemetryHud.classList.remove('hidden');
      if (this.domElements.rlTrainingHud) this.domElements.rlTrainingHud.classList.add('hidden');
      if (this.domElements.touchControls) this.domElements.touchControls.classList.add('hidden');

      this.score = 0;
      this.updateScore(0);
      this.bullets = [];
      this.rocks = [];
      this.rockSpawnTimer = -150;
      this.ufo = null;
      this.ufoBullets = [];
      this.ufoSpawnTimer = 0;
      this.particles.clear();
      this.ship.reset(true);
      this.updateLivesDisplay();
      this.updateEnergyDisplay();

      const initialCount = this.difficulty === 'easy' ? 2 : this.difficulty === 'hard' ? 4 : 3;
      for (let i = 0; i < initialCount; i++) {
        const spawnOffset = 15 + i * 90;
        this.rocks.push(new Rock(this.canvas.width, this.canvas.height, this.rockSpeedMultiplier, spawnOffset));
      }

      this.state = 'PLAYING';
    }

    startWatchAITraining() {
      if (!this.rlAgent) return;
      this.gameMode = 'solo';
      this.ships = [this.ship1];
      this.ship = this.ship1;
      this.ship.selectedSkin = this.selectedSkin || 'red';
      this.ship.powerMode = this.powerMode;
      this.ship.showStatusBars = this.showStatusBars;
      this.ship.unlimitedShield = this.unlimitedShield;
      this.ship.unlimitedAmmo = this.unlimitedShield;
      this.rlMode = 'training';
      this.rlAgent.mode = 'train';
      this.rlAgent.resetForNewTraining();
      this.lastStepDecision = null;

      this.soundFx.init();
      this.soundFx.resume();
      this.soundFx.stopThrust(true);
      // Explicitly mute audio during training so high-speed multi-tick training produces zero noise
      this.soundFx.enabled = false;
      this.updateSoundButtons(false);
      this.setHudMode('solo');
      if (this.domElements.settingSound) this.domElements.settingSound.checked = false;
      this.keys.up = false;
      this.hideModals();
      this.domElements.startScreen.classList.remove('active');

      if (this.domElements.aiTelemetryHud) this.domElements.aiTelemetryHud.classList.add('hidden');
      if (this.domElements.rlTrainingHud) this.domElements.rlTrainingHud.classList.remove('hidden');
      if (this.domElements.touchControls) this.domElements.touchControls.classList.add('hidden');

      this.score = 0;
      this.updateScore(0);
      this.bullets = [];
      this.rocks = [];
      this.rockSpawnTimer = -150;
      this.ufo = null;
      this.ufoBullets = [];
      this.ufoSpawnTimer = 0;
      this.particles.clear();
      this.ship.reset(true);
      this.updateLivesDisplay();
      this.updateEnergyDisplay();

      const initialCount = this.difficulty === 'easy' ? 2 : this.difficulty === 'hard' ? 4 : 3;
      for (let i = 0; i < initialCount; i++) {
        const spawnOffset = 15 + i * 90;
        this.rocks.push(new Rock(this.canvas.width, this.canvas.height, this.rockSpeedMultiplier, spawnOffset));
      }

      this.state = 'PLAYING';
    }

    finishTrainingEpisode(terminalReward = -15) {
      if (this.rlAgent && this.lastStepDecision) {
        this.rlAgent.recordStep(this.lastStepDecision, terminalReward, true);
        this.lastStepDecision = null;
      }

      // Soft reset ship state without triggering game over screens
      this.ship.reset(false);
      this.ship.energy = this.ship.maxEnergy;
      this.ship.shieldEnergy = this.ship.maxShieldEnergy;
      this.ship.invincible = false;
      this.bullets = [];
      this.ufoBullets = [];

      // Keep rocks population healthy
      if (this.rocks.length < 2 || this.rocks.length > 8) {
        this.rocks = [];
        const count = 3;
        for (let i = 0; i < count; i++) {
          this.rocks.push(new Rock(this.canvas.width, this.canvas.height, this.rockSpeedMultiplier, 40 + i * 80));
        }
      }
    }

    exitRLMode() {
      this.rlMode = null;
      if (this.rlAgent) this.rlAgent.mode = 'idle';
      this.lastStepDecision = null;
      if (this.domElements.aiTelemetryHud) this.domElements.aiTelemetryHud.classList.add('hidden');
      if (this.domElements.rlTrainingHud) this.domElements.rlTrainingHud.classList.add('hidden');

      // Restore touch controls setting
      if (this.domElements.settingTouchControls && this.domElements.touchControls) {
        const val = this.domElements.settingTouchControls.value;
        this.domElements.touchControls.classList.remove('hidden', 'auto-hide');
        if (val === 'hidden') this.domElements.touchControls.classList.add('hidden');
        else if (val === 'auto') this.domElements.touchControls.classList.add('auto-hide');
      }

      this.quitToMainMenu();
    }

    setHudMode(mode = 'solo') {
      const isMp = mode === 'multiplayer';
      if (this.domElements.hud) {
        if (isMp) {
          this.domElements.hud.classList.add('multiplayer-active');
        } else {
          this.domElements.hud.classList.remove('multiplayer-active');
        }
      }
      if (this.domElements.hudSolo) {
        this.domElements.hudSolo.style.display = isMp ? 'none' : 'flex';
        this.domElements.hudSolo.classList.toggle('hidden', isMp);
      }
      if (this.domElements.hudMultiplayer) {
        this.domElements.hudMultiplayer.style.display = isMp ? 'flex' : 'none';
        this.domElements.hudMultiplayer.classList.toggle('hidden', !isMp);
      }

      if (this.domElements.onlineStatusBadge) {
        const showOnline = isMp && this.isOnline;
        this.domElements.onlineStatusBadge.style.display = showOnline ? 'inline-flex' : 'none';
        this.domElements.onlineStatusBadge.classList.toggle('hidden', !showOnline);
      }

      this.updateOnlineHudTags();
      this.updateHighScoreDisplay(this.highScore);
    }

    updateOnlineHudTags() {
      if (!this.domElements.p1TagText || !this.domElements.p2TagText) return;
      const isMp = (this.gameMode === 'multiplayer' && !this.rlMode);
      if (!isMp || !this.isOnline) {
        if (this.domElements.p1TagText) {
          this.domElements.p1TagText.innerHTML = `P1 <span style="color:${this.shipColorP1 || '#850101'};font-size:11px;">●</span>`;
          this.domElements.p1TagText.style.fontSize = '';
          this.domElements.p1TagText.style.letterSpacing = '';
        }
        if (this.domElements.p2TagText) {
          this.domElements.p2TagText.innerHTML = `P2 <span style="color:${this.shipColorP2 || '#0211d0'};font-size:11px;">●</span>`;
          this.domElements.p2TagText.style.fontSize = '';
          this.domElements.p2TagText.style.letterSpacing = '';
        }
        return;
      }

      const isLocalRed = (this.onlineLocalPlayerId === 1);
      const localCallsign = (this.pilotName || '').trim();
      const remoteCallsign = (
        (this.network && this.network.peerPilotName) ||
        (this.isOnlineHost ? this.onlineGuestName : this.onlineHostName) ||
        ''
      ).trim();

      const p1Raw = isLocalRed ? (localCallsign || 'P1 Red') : (remoteCallsign || 'P1 Red');
      const p2Raw = !isLocalRed ? (localCallsign || 'P2 Blue') : (remoteCallsign || 'P2 Blue');

      const renderPilotTag = (el, rawName, isYou, shipColor) => {
        if (!el) return;
        const name = rawName.toUpperCase();
        const len = name.length;
        const width = window.innerWidth;
        const isNarrow = width <= 640;
        const isVeryNarrow = width <= 390;

        let tagSize = '11px';
        let letterSpacing = '0.5px';
        let badgeSize = '8.5px';

        if (isVeryNarrow) {
          if (len > 20) { tagSize = '7.5px'; letterSpacing = '0.1px'; badgeSize = '6.5px'; }
          else if (len > 14) { tagSize = '8.0px'; letterSpacing = '0.2px'; badgeSize = '7px'; }
          else if (len > 8) { tagSize = '8.5px'; letterSpacing = '0.3px'; badgeSize = '7.5px'; }
          else { tagSize = '9px'; letterSpacing = '0.4px'; badgeSize = '8px'; }
        } else if (isNarrow) {
          if (len > 22) { tagSize = '8.0px'; letterSpacing = '0.2px'; badgeSize = '7px'; }
          else if (len > 16) { tagSize = '8.8px'; letterSpacing = '0.3px'; badgeSize = '7.5px'; }
          else if (len > 10) { tagSize = '9.5px'; letterSpacing = '0.4px'; badgeSize = '8px'; }
          else { tagSize = '10.5px'; letterSpacing = '0.5px'; badgeSize = '8.5px'; }
        } else {
          if (len > 22) { tagSize = '9px'; letterSpacing = '0.3px'; badgeSize = '7.5px'; }
          else if (len > 16) { tagSize = '10px'; letterSpacing = '0.4px'; badgeSize = '8px'; }
          else if (len > 10) { tagSize = '10.5px'; letterSpacing = '0.5px'; badgeSize = '8.5px'; }
          else { tagSize = '11.5px'; letterSpacing = '0.6px'; badgeSize = '9px'; }
        }

        el.style.fontSize = tagSize;
        el.style.letterSpacing = letterSpacing;
        el.style.overflow = 'visible';
        el.style.textOverflow = 'clip';
        el.style.whiteSpace = 'nowrap';

        const badgeColor = isYou ? (shipColor || '#38bdf8') : '#94a3b8';
        const badgeText = isYou ? 'YOU' : 'CO-PILOT';
        el.innerHTML = `${name} <span class="mp-tag-pill ${isYou ? 'you' : 'partner'}" style="font-size:${badgeSize};color:${badgeColor};border-color:${badgeColor}66;margin-left:3px;">${badgeText}</span>`;
      };

      const p1Color = (this.ship1 && this.ship1.customColor) || this.shipColorP1 || '#850101';
      const p2Color = (this.ship2 && this.ship2.customColor) || this.shipColorP2 || '#00f0ff';
      renderPilotTag(this.domElements.p1TagText, p1Raw, isLocalRed, p1Color);
      renderPilotTag(this.domElements.p2TagText, p2Raw, !isLocalRed, p2Color);
    }

    updateSoundButtons(enabled) {
      const icon = enabled ? '🔊' : '🔇';
      if (this.domElements.soundToggleBtn) this.domElements.soundToggleBtn.textContent = icon;
      if (this.domElements.soundToggleBtnMp) this.domElements.soundToggleBtnMp.textContent = icon;
    }

    updatePauseButtons(paused) {
      const text = paused ? '▶' : '| |';
      const label = paused ? 'Resume Game' : 'Pause Game';
      if (this.domElements.pauseBtn) {
        this.domElements.pauseBtn.textContent = text;
        this.domElements.pauseBtn.setAttribute('title', label);
        this.domElements.pauseBtn.setAttribute('aria-label', label);
      }
      if (this.domElements.pauseBtnMp) {
        this.domElements.pauseBtnMp.textContent = text;
        this.domElements.pauseBtnMp.setAttribute('title', label);
        this.domElements.pauseBtnMp.setAttribute('aria-label', label);
      }
    }

    updateOnlinePauseUI(isPaused, pausedBySide = 'local', pilotName = '', peerRole = null) {
      if (!this.domElements.pauseOnlineBanner) return;
      if (!isPaused || !this.isOnline) {
        this.domElements.pauseOnlineBanner.style.display = 'none';
        this.domElements.pauseOnlineBanner.classList.add('hidden');
        if (this.domElements.pauseModalTitle) {
          this.domElements.pauseModalTitle.textContent = 'PAUSED';
        }
        if (this.domElements.onlineStatusBadge) {
          this.domElements.onlineStatusBadge.classList.remove('is-paused');
        }
        if (this.domElements.onlinePingText && this.network && this.network.ping) {
          this.domElements.onlinePingText.innerHTML = `ONLINE &bull; ${this.network.ping}ms`;
        }
        return;
      }

      this.domElements.pauseOnlineBanner.style.display = 'block';
      this.domElements.pauseOnlineBanner.classList.remove('hidden');

      const isRemote = (pausedBySide === 'remote');
      this.domElements.pauseOnlineBanner.classList.toggle('by-peer', isRemote);
      this.domElements.pauseOnlineBanner.classList.toggle('by-you', !isRemote);

      // Determine role and ship color
      let roleLabel = '';
      let roleClass = '';
      if (isRemote) {
        const remoteRole = peerRole || (this.isOnlineHost ? ((this.onlineRole === 'red') ? 'blue' : 'red') : this.onlineRole);
        roleLabel = (remoteRole === 'red') ? 'RED SHIP' : 'BLUE SHIP';
        roleClass = (remoteRole === 'red') ? 'red' : 'blue';
      } else {
        const myRole = this.isOnlineHost ? this.onlineRole : ((this.onlineRole === 'red') ? 'blue' : 'red');
        roleLabel = (myRole === 'red') ? 'RED SHIP (YOU)' : 'BLUE SHIP (YOU)';
        roleClass = (myRole === 'red') ? 'red' : 'blue';
      }

      if (this.domElements.pauseOnlineRoleBadge) {
        this.domElements.pauseOnlineRoleBadge.textContent = roleLabel;
        this.domElements.pauseOnlineRoleBadge.className = `pause-online-role-badge ${roleClass}`;
      }

      if (this.domElements.pauseOnlineBadge) {
        this.domElements.pauseOnlineBadge.textContent = isRemote ? 'CO-PILOT ON HOLD' : 'MISSION ON HOLD';
      }

      const peerName = (this.network && this.network.peerPilotName) || (this.isOnlineHost ? this.onlineGuestName : this.onlineHostName) || 'Co-pilot';
      const displayName = pilotName || (isRemote ? peerName : (this.pilotName || 'You'));

      if (isRemote) {
        if (this.domElements.pauseModalTitle) {
          this.domElements.pauseModalTitle.textContent = `PAUSED BY ${displayName.toUpperCase()}`;
        }
        if (this.domElements.pauseOnlineStatusTitle) {
          this.domElements.pauseOnlineStatusTitle.textContent = `PAUSED BY ${displayName.toUpperCase()}`;
        }
        if (this.domElements.pauseOnlineStatusSub) {
          this.domElements.pauseOnlineStatusSub.textContent = `${displayName} paused the flight mission. All flight controls, thrusters, and space hazard physics are temporarily frozen.`;
        }
        if (this.domElements.pauseOnlineActionHint) {
          this.domElements.pauseOnlineActionHint.textContent = `Waiting for ${displayName} to resume, or press RESUME to continue`;
        }
      } else {
        if (this.domElements.pauseModalTitle) {
          this.domElements.pauseModalTitle.textContent = 'MISSION PAUSED';
        }
        if (this.domElements.pauseOnlineStatusTitle) {
          this.domElements.pauseOnlineStatusTitle.textContent = 'PAUSED BY YOU';
        }
        if (this.domElements.pauseOnlineStatusSub) {
          this.domElements.pauseOnlineStatusSub.textContent = 'Your co-pilot sees the flight mission is on hold. Space hazards and thrusters are temporarily frozen for both pilots.';
        }
        if (this.domElements.pauseOnlineActionHint) {
          this.domElements.pauseOnlineActionHint.textContent = 'Press RESUME or hit [P] when ready to continue flight';
        }
      }

      if (this.domElements.onlineStatusBadge) {
        this.domElements.onlineStatusBadge.classList.add('is-paused');
      }
      if (this.domElements.onlinePingText) {
        this.domElements.onlinePingText.innerHTML = `⏸️ PAUSED BY ${displayName.toUpperCase()}`;
      }
    }

    handleRemotePause(data) {
      const defaultPeer = (this.network && this.network.peerPilotName) || (this.isOnlineHost ? this.onlineGuestName : this.onlineHostName) || 'Co-pilot';
      const pausedByName = (data && data.pausedBy) ? data.pausedBy : defaultPeer;
      this.onlinePausedBy = 'remote';
      this.onlinePausedByName = pausedByName;
      this.state = 'PAUSED';
      for (const s of this.ships) {
        if (s) s.setThrust(false);
      }
      if (this.soundFx) {
        this.soundFx.stopThrust(true);
        this.soundFx.playPauseAlert(true);
      }
      this.updatePauseButtons(true);
      this.updateOnlinePauseUI(true, 'remote', this.onlinePausedByName, data && data.role);
      this.showModal('pause');
    }

    handleRemoteResume(data) {
      this.onlinePausedBy = null;
      this.onlinePausedByName = '';
      this.hideModals();
      this.state = 'PLAYING';
      this.updatePauseButtons(false);
      this.updateOnlinePauseUI(false);
      if (this.soundFx) {
        this.soundFx.playPauseAlert(false);
      }
    }

    togglePause(triggeredLocally = true) {
      if (this.state === 'PLAYING') {
        this.state = 'PAUSED';
        for (const s of this.ships) {
          if (s) s.setThrust(false);
        }
        if (this.soundFx) {
          this.soundFx.stopThrust(true);
        }
        this.updatePauseButtons(true);

        if (this.isOnline) {
          if (triggeredLocally) {
            this.localPauseTime = Date.now();
            this.onlinePausedBy = 'local';
            this.onlinePausedByName = this.pilotName || (this.isOnlineHost ? 'Host' : 'Co-pilot');
            if (this.network && this.network.isConnected) {
              this.network.sendPause(this.onlinePausedByName);
            }
          }
          this.updateOnlinePauseUI(true, this.onlinePausedBy || 'local', this.onlinePausedByName);
        } else {
          this.updateOnlinePauseUI(false);
        }

        this.showModal('pause');
      } else if (this.state === 'PAUSED') {
        this.resumeGame(triggeredLocally);
      }
    }

    resumeGame(triggeredLocally = true) {
      this.hideModals();
      this.state = 'PLAYING';
      this.updatePauseButtons(false);

      if (this.isOnline) {
        if (triggeredLocally && this.network && this.network.isConnected) {
          const resumedByName = this.pilotName || (this.isOnlineHost ? 'Host' : 'Co-pilot');
          this.network.sendResume(resumedByName);
        }
        if (this.isOnlineHost && this.network && this.network.isConnected) {
          this.sendHostSnapshot();
        }
        this.onlinePausedBy = null;
        this.onlinePausedByName = '';
        this.updateOnlinePauseUI(false);
      }
    }

    restartGame() {
      this.updatePauseButtons(false);
      if (this.isOnline) {
        if (this.isOnlineHost) {
          if (this.network) this.network.sendRestartGame();
          this.startGame('multiplayer');
        } else {
          if (this.network && this.network.isConnected) {
            this.network.sendRestartRequest(this.pilotName || 'Co-pilot');
          }
        }
        return;
      }
      if (this.rlMode === 'trained') {
        this.startWatchTrainedAI();
      } else if (this.rlMode === 'training') {
        this.startWatchAITraining();
      } else {
        this.startGame(this.gameMode);
      }
    }

    quitToMainMenu() {
      if (this.isOnline) {
        this.onlineHostReady = false;
        this.onlineGuestReady = false;
        this.onlineHostRematchReady = false;
        this.onlineGuestRematchReady = false;
        this.abortLobbyCountdown('Returned to main menu');
        this.abortRematchCountdown('Returned to main menu');
        if (this.network) this.network.disconnect();
        this.isOnline = false;
        this.isOnlineHost = false;
        this.hostCanvasWidth = null;
        this.hostCanvasHeight = null;
        if (this.particles) this.particles.customReferenceDimension = null;
      }
      this.rlMode = null;
      if (this.rlAgent) this.rlAgent.mode = 'idle';
      this.lastStepDecision = null;
      if (this.domElements.aiTelemetryHud) this.domElements.aiTelemetryHud.classList.add('hidden');
      if (this.domElements.rlTrainingHud) this.domElements.rlTrainingHud.classList.add('hidden');
      this.setHudMode('solo');

      this.hideModals();
      for (const s of this.ships) {
        s.setThrust(false);
      }
      this.ufo = null;
      this.ufoBullets = [];
      this.ufoSpawnTimer = 0;
      this.rocks = [];
      this.rockSpawnTimer = 0;
      this.state = 'START';
      this.updatePauseButtons(false);
      this.domElements.startScreen.classList.add('active');
    }

    updateHighScoreDisplay(val) {
      if (typeof val === 'number' && !isNaN(val)) {
        if (val > this.highScore) {
          this.highScore = val;
          try {
            localStorage.setItem('spaceship_flight_high_score', this.highScore.toString());
          } catch (_) {}
        }
      }
      if (this.domElements.highScoreDisplay) {
        this.domElements.highScoreDisplay.textContent = this.highScore;
      }
      if (this.domElements.highScoreDisplayMp) {
        this.domElements.highScoreDisplayMp.textContent = this.highScore;
      }
    }

    updateScore(val) {
      this.score = val;
      if (this.domElements.scoreDisplay) {
        this.domElements.scoreDisplay.textContent = this.score;
      }
      if (this.domElements.scoreDisplayMp) {
        this.domElements.scoreDisplayMp.textContent = this.score;
      }

      if (this.score > this.highScore) {
        this.highScore = this.score;
        try {
          localStorage.setItem('spaceship_flight_high_score', this.highScore.toString());
        } catch (_) {}
      }
      this.updateHighScoreDisplay(this.highScore);
    }

    updateLivesDisplay() {
      const p1Col = (this.ship1 && this.ship1.customColor) || this.shipColorP1 || '#850101';
      const p2Col = (this.ship2 && this.ship2.customColor) || this.shipColorP2 || '#0211d0';
      const soloCol = (this.ship && this.ship.customColor) || this.shipColorP1 || '#850101';

      if (this.gameMode === 'multiplayer') {
        if (this.domElements.p1LivesIcons) {
          const p1Icons = this.domElements.p1LivesIcons.querySelectorAll('.life-icon');
          p1Icons.forEach((icon, idx) => {
            const poly = icon.querySelector('polygon');
            if (idx < this.ship1.lives) {
              icon.classList.add('active');
              if (poly) {
                poly.setAttribute('fill', p1Col);
                poly.style.fill = p1Col;
                poly.style.filter = `drop-shadow(0 0 3px ${p1Col})`;
              }
            } else {
              icon.classList.remove('active');
              if (poly) {
                poly.setAttribute('fill', '#334155');
                poly.style.fill = '#334155';
                poly.style.filter = 'none';
              }
            }
          });
        }
        if (this.domElements.p2LivesIcons) {
          const p2Icons = this.domElements.p2LivesIcons.querySelectorAll('.life-icon');
          p2Icons.forEach((icon, idx) => {
            const poly = icon.querySelector('polygon');
            if (idx < this.ship2.lives) {
              icon.classList.add('active');
              if (poly) {
                poly.setAttribute('fill', p2Col);
                poly.style.fill = p2Col;
                poly.style.filter = `drop-shadow(0 0 3px ${p2Col})`;
              }
            } else {
              icon.classList.remove('active');
              if (poly) {
                poly.setAttribute('fill', '#334155');
                poly.style.fill = '#334155';
                poly.style.filter = 'none';
              }
            }
          });
        }
      } else {
        this.domElements.livesIcons.forEach((icon, idx) => {
          const poly = icon.querySelector('polygon');
          if (idx < this.ship.lives) {
            icon.classList.add('active');
            if (poly) {
              poly.setAttribute('fill', soloCol);
              poly.style.fill = soloCol;
              poly.style.filter = `drop-shadow(0 0 3px ${soloCol})`;
            }
          } else {
            icon.classList.remove('active');
            if (poly) {
              poly.setAttribute('fill', '#334155');
              poly.style.fill = '#334155';
              poly.style.filter = 'none';
            }
          }
        });
      }
    }

    applyCombatSiphon(shooterId = 1) {
      const shooter = (shooterId === 2) ? this.ship2 : this.ship1;
      const partner = (shooterId === 2) ? this.ship1 : this.ship2;

      const siphonToShip = (s, fullAmt) => {
        if (!s || !s.alive) return;
        if (s.powerMode === 'shared') {
          s.energy = Math.min(s.maxEnergy, s.energy + fullAmt * 2);
        } else if (s.powerMode === 'dual') {
          s.energy = Math.min(s.maxEnergy, s.energy + fullAmt);
          s.shieldEnergy = Math.min(s.maxShieldEnergy, s.shieldEnergy + fullAmt);
        } else if (s.powerMode === 'shield_only') {
          s.shieldEnergy = Math.min(s.maxShieldEnergy, s.shieldEnergy + fullAmt);
        }
      };

      siphonToShip(shooter, 3);
      if (this.gameMode === 'multiplayer') {
        siphonToShip(partner, 1.5);
      }
      this.updateEnergyDisplay();
    }

    applyUFOSiphon(shooterId = 1) {
      const shooter = (shooterId === 2) ? this.ship2 : this.ship1;
      const partner = (shooterId === 2) ? this.ship1 : this.ship2;

      const siphonToShip = (s, fullAmt) => {
        if (!s || !s.alive) return;
        if (s.powerMode === 'shared') {
          s.energy = Math.min(s.maxEnergy, s.energy + fullAmt * 2);
        } else if (s.powerMode === 'dual') {
          s.energy = Math.min(s.maxEnergy, s.energy + fullAmt);
          s.shieldEnergy = Math.min(s.maxShieldEnergy, s.shieldEnergy + fullAmt);
        } else if (s.powerMode === 'shield_only') {
          s.shieldEnergy = Math.min(s.maxShieldEnergy, s.shieldEnergy + fullAmt);
        }
      };

      siphonToShip(shooter, 5);
      if (this.gameMode === 'multiplayer') {
        siphonToShip(partner, 2.5);
      }
      this.updateEnergyDisplay();
    }

    spawnUFO() {
      if (!this.enableUFO) return;
      const living = this.ships.filter(s => s && s.alive);
      if (living.length > 0) {
        this.ufoTargetShip = living[Math.floor(Math.random() * living.length)];
      } else {
        this.ufoTargetShip = this.ship;
      }
      this.ufoTargetTimer = 0;
      this.ufo = new UFO(this.canvas, this.soundFx, this.particles, this.difficulty, this.ufoTargetShip, this.rocks);
      this.soundFx.playUFOWarning();
      // Visual warp-in shockwave effect to ensure player notices UFO arrival
      this.particles.addExplosion(this.ufo.x, this.ufo.y, '#c084fc', 22);
      this.particles.addExplosion(this.ufo.x, this.ufo.y, '#38bdf8', 14);
    }

    updateEnergyDisplay() {
      if (this.gameMode === 'multiplayer') {
        const updateShipGauges = (s, valEl, barEl, shieldValEl, shieldBarEl) => {
          if (!s || !valEl || !barEl) return;
          const energyVal = Math.round(s.energy);
          const fillPct = Math.max(0, Math.min(100, energyVal));
          valEl.textContent = `${energyVal}%`;
          barEl.style.width = `${fillPct}%`;
          barEl.className = 'energy-bar-fill' + (energyVal < 15 ? ' depleted' : '');

          if (shieldValEl && shieldBarEl) {
            const shieldVal = Math.round(s.shieldEnergy);
            const isReady = shieldVal >= 100;
            const shieldPct = Math.max(0, Math.min(100, shieldVal));
            shieldValEl.textContent = `${shieldVal}%`;
            shieldValEl.className = 'energy-percent shield-mode' + (isReady ? ' ready' : '');
            shieldBarEl.style.width = `${shieldPct}%`;
            shieldBarEl.className = 'energy-bar-fill shield-mode' + (isReady ? ' ready' : '');
          }
        };

        updateShipGauges(
          this.ship1,
          this.domElements.p1EnergyVal,
          this.domElements.p1EnergyBarFill,
          this.domElements.p1ShieldVal,
          this.domElements.p1ShieldBarFill
        );
        updateShipGauges(
          this.ship2,
          this.domElements.p2EnergyVal,
          this.domElements.p2EnergyBarFill,
          this.domElements.p2ShieldVal,
          this.domElements.p2ShieldBarFill
        );
        return;
      }

      if (!this.domElements.energyHud) return;

      const isDual = this.powerMode === 'dual';
      const isShieldOnly = this.powerMode === 'shield_only';

      // Visibility of primary and secondary HUD gauges
      this.domElements.energyHud.classList.remove('hidden');
      if (this.domElements.shieldHud) {
        if (isDual) {
          this.domElements.shieldHud.classList.remove('hidden');
        } else {
          this.domElements.shieldHud.classList.add('hidden');
        }
      }

      // --- PRIMARY GAUGE (#energyHud) ---
      if (isShieldOnly) {
        // Displays SHIELD in cyan
        const shieldVal = Math.round(this.ship.shieldEnergy);
        const isReady = shieldVal >= 100;
        const fillPct = Math.max(0, Math.min(100, shieldVal));

        if (this.domElements.energyLabel) this.domElements.energyLabel.textContent = 'SHIELD';
        this.domElements.energyHud.classList.add('shield-mode');

        if (this.domElements.energyVal) {
          this.domElements.energyVal.textContent = `${shieldVal}%`;
          this.domElements.energyVal.style.color = '';
          this.domElements.energyVal.style.textShadow = '';
          this.domElements.energyVal.className = 'energy-percent shield-mode' + (isReady ? ' ready' : '');
        }

        const track = this.domElements.energyHud.querySelector('.energy-bar-track');
        if (track) {
          track.style.borderColor = '';
          track.className = 'energy-bar-track shield-mode';
        }

        if (this.domElements.energyBarFill) {
          this.domElements.energyBarFill.style.width = `${fillPct}%`;
          this.domElements.energyBarFill.style.background = '';
          this.domElements.energyBarFill.style.boxShadow = '';
          this.domElements.energyBarFill.className = 'energy-bar-fill shield-mode' + (isReady ? ' ready' : '');
        }

        if (this.domElements.btnEmergencyShield) {
          if (!isReady || (this.ship.invincible && !this.ship.unlimitedShield)) {
            this.domElements.btnEmergencyShield.classList.add('uncharged');
            this.domElements.btnEmergencyShield.classList.remove('in-debt');
          } else {
            this.domElements.btnEmergencyShield.classList.remove('uncharged', 'in-debt');
          }
        }
      } else if (isDual) {
        // Displays AMMO with smooth Green -> Yellow -> Red gradient
        const ammoVal = Math.round(this.ship.energy);
        const fillPct = Math.max(0, Math.min(100, ammoVal));
        const hue = fillPct >= 50 ? 60 + (fillPct - 50) * 1.5 : fillPct * 1.2;
        const colorHsl = `hsl(${Math.round(hue)}, 92%, 52%)`;
        const shadowHsl = `hsla(${Math.round(hue)}, 95%, 55%, 0.85)`;

        if (this.domElements.energyLabel) this.domElements.energyLabel.textContent = 'AMMO';
        this.domElements.energyHud.classList.remove('shield-mode');

        if (this.domElements.energyVal) {
          this.domElements.energyVal.textContent = `${ammoVal}%`;
          this.domElements.energyVal.style.color = colorHsl;
          this.domElements.energyVal.style.textShadow = `0 0 8px ${shadowHsl}, 0 2px 4px rgba(0, 0, 0, 0.9)`;
          this.domElements.energyVal.className = 'energy-percent' + (ammoVal < 15 ? ' depleted' : '');
        }

        const track = this.domElements.energyHud.querySelector('.energy-bar-track');
        if (track) {
          track.style.borderColor = `hsla(${Math.round(hue)}, 90%, 55%, 0.55)`;
          track.className = 'energy-bar-track' + (ammoVal < 15 ? ' depleted' : '');
        }

        if (this.domElements.energyBarFill) {
          this.domElements.energyBarFill.style.width = `${fillPct}%`;
          this.domElements.energyBarFill.style.background = `linear-gradient(90deg, hsl(${Math.round(hue)}, 85%, 35%), hsl(${Math.round(hue)}, 90%, 50%), hsl(${Math.round(hue)}, 95%, 60%))`;
          this.domElements.energyBarFill.style.boxShadow = `0 0 10px ${shadowHsl}`;
          this.domElements.energyBarFill.className = 'energy-bar-fill' + (ammoVal < 15 ? ' depleted' : '');
        }

        // --- SECONDARY GAUGE (#shieldHud for Dual Mode) ---
        if (this.domElements.shieldHud) {
          const shieldVal = Math.round(this.ship.shieldEnergy);
          const isReady = shieldVal >= 100;
          const shieldFillPct = Math.max(0, Math.min(100, shieldVal));

          if (this.domElements.shieldLabel) this.domElements.shieldLabel.textContent = 'SHIELD';
          if (this.domElements.shieldVal) {
            this.domElements.shieldVal.textContent = `${shieldVal}%`;
            this.domElements.shieldVal.className = 'energy-percent shield-mode' + (isReady ? ' ready' : '');
          }

          const shieldTrack = this.domElements.shieldHud.querySelector('.energy-bar-track');
          if (shieldTrack) shieldTrack.className = 'energy-bar-track shield-mode';

          if (this.domElements.shieldBarFill) {
            this.domElements.shieldBarFill.style.width = `${shieldFillPct}%`;
            this.domElements.shieldBarFill.className = 'energy-bar-fill shield-mode' + (isReady ? ' ready' : '');
          }

          if (this.domElements.btnEmergencyShield) {
            if (!isReady || (this.ship.invincible && !this.ship.unlimitedShield)) {
              this.domElements.btnEmergencyShield.classList.add('uncharged');
              this.domElements.btnEmergencyShield.classList.remove('in-debt');
            } else {
              this.domElements.btnEmergencyShield.classList.remove('uncharged', 'in-debt');
            }
          }
        }
      } else {
        // Standard SHARED REACTOR mode: 1 unified battery for weapons & shields
        // Shield costs 50% energy, requiring at least 50% charge (strict zero debt)
        const energyVal = Math.round(this.ship.energy);
        const fillPct = Math.max(0, Math.min(100, energyVal));
        const hue = fillPct >= 50 ? 60 + (fillPct - 50) * 1.5 : fillPct * 1.2;
        const colorHsl = `hsl(${Math.round(hue)}, 92%, 52%)`;
        const shadowHsl = `hsla(${Math.round(hue)}, 95%, 55%, 0.85)`;

        if (this.domElements.energyLabel) this.domElements.energyLabel.textContent = 'ENERGY';
        this.domElements.energyHud.classList.remove('shield-mode');

        if (this.domElements.energyVal) {
          this.domElements.energyVal.textContent = `${energyVal}%`;
          this.domElements.energyVal.style.color = colorHsl;
          this.domElements.energyVal.style.textShadow = `0 0 8px ${shadowHsl}, 0 2px 4px rgba(0, 0, 0, 0.9)`;
          this.domElements.energyVal.className = 'energy-percent' + (energyVal < 15 ? ' depleted' : '');
        }

        const track = this.domElements.energyHud.querySelector('.energy-bar-track');
        if (track) {
          track.style.borderColor = `hsla(${Math.round(hue)}, 90%, 55%, 0.55)`;
          track.className = 'energy-bar-track' + (energyVal < 15 ? ' depleted' : '');
        }

        if (this.domElements.energyBarFill) {
          this.domElements.energyBarFill.style.width = `${fillPct}%`;
          this.domElements.energyBarFill.style.background = `linear-gradient(90deg, hsl(${Math.round(hue)}, 85%, 35%), hsl(${Math.round(hue)}, 90%, 50%), hsl(${Math.round(hue)}, 95%, 60%))`;
          this.domElements.energyBarFill.style.boxShadow = `0 0 10px ${shadowHsl}`;
          this.domElements.energyBarFill.className = 'energy-bar-fill' + (energyVal < 15 ? ' depleted' : '');
        }

        if (this.domElements.btnEmergencyShield) {
          if (this.ship.energy < 50 || (this.ship.invincible && !this.ship.unlimitedShield)) {
            this.domElements.btnEmergencyShield.classList.add('uncharged');
            this.domElements.btnEmergencyShield.classList.remove('in-debt');
          } else {
            this.domElements.btnEmergencyShield.classList.remove('in-debt', 'uncharged');
          }
        }
      }
    }

    handlePlayerHit(targetShip = null) {
      const ship = targetShip || this.ship;
      if (!ship || !ship.alive) return;

      this.soundFx.stopThrust(true);
      ship.setThrust(false);
      if (ship === this.ship1) this.keys.up = false;
      if (ship === this.ship2 && this.keysP2) this.keysP2.up = false;

      this.soundFx.playExplosion(true);
      this.screenShake = 16;
      this.particles.addExplosion(ship.x, ship.y, '#f43f5e', 35);
      if (this.isOnline && this.isOnlineHost) {
        this.networkEvents.push({ type: 'ship_hit', shipId: ship.playerId, x: ship.x, y: ship.y });
      }

      if (this.rlMode === 'training') {
        this.finishTrainingEpisode(-15);
        return;
      }

      ship.lives--;
      this.updateLivesDisplay();

      if (this.gameMode === 'multiplayer') {
        if (ship.lives <= 0) {
          ship.alive = false;
          const anyAlive = this.ships.some(s => s && s.alive && s.lives > 0);
          if (!anyAlive) {
            this.gameOver();
          }
        } else {
          const spawnX = (ship.playerId === 2) ? this.canvas.width * 0.38 : this.canvas.width * 0.62;
          const spawnY = this.canvas.height * 0.55;
          ship.reset(false, spawnX, spawnY);
          ship.energy = ship.maxEnergy;
          ship.shieldEnergy = ship.maxShieldEnergy;
          this.updateEnergyDisplay();
        }
      } else {
        if (ship.lives <= 0) {
          ship.alive = false;
          this.gameOver();
        } else {
          ship.reset(false);
          ship.energy = ship.maxEnergy;
          ship.shieldEnergy = ship.maxShieldEnergy;
          this.updateEnergyDisplay();
        }
      }
    }

    gameOver() {
      this.state = 'GAMEOVER';
      this.soundFx.stopThrust(true);
      for (const s of this.ships) {
        s.setThrust(false);
      }
      this.keys.up = false;
      if (this.keysP2) this.keysP2.up = false;
      this.soundFx.playGameOver();

      if (this.score > this.highScore) {
        this.highScore = this.score;
        try {
          localStorage.setItem('spaceship_flight_high_score', this.highScore.toString());
        } catch (_) {}
      }

      this.domElements.finalScoreVal.textContent = this.score;
      this.domElements.bestScoreVal.textContent = this.highScore;

      const isMultiplayerGame = this.gameMode === 'multiplayer' && !this.rlMode;
      const finalScoreLabel = this.domElements.finalScoreLabel || document.getElementById('finalScoreLabel');
      if (finalScoreLabel) {
        finalScoreLabel.textContent = isMultiplayerGame ? 'TEAM CO-OP SCORE' : 'FINAL SCORE';
      }

      if (this.domElements.multiplayerResultsStats) {
        this.domElements.multiplayerResultsStats.style.display = isMultiplayerGame ? 'grid' : 'none';
        this.domElements.multiplayerResultsStats.classList.toggle('hidden', !isMultiplayerGame);
      }
      if (isMultiplayerGame) {
        const isLocalRed = (this.isOnline ? (this.onlineLocalPlayerId === 1) : true);
        const localCallsign = (this.pilotName || '').trim().toUpperCase();
        const remoteCallsign = (
          (this.network && this.network.peerPilotName) ||
          (this.isOnlineHost ? this.onlineGuestName : this.onlineHostName) ||
          ''
        ).trim().toUpperCase();

        const p1Name = this.isOnline
          ? (isLocalRed ? (localCallsign || 'P1 RED') : (remoteCallsign || 'P1 RED'))
          : 'P1 RED';
        const p2Name = this.isOnline
          ? (!isLocalRed ? (localCallsign || 'P2 BLUE') : (remoteCallsign || 'P2 BLUE'))
          : 'P2 BLUE';

        const p1Label = this.domElements.p1ResultLabel || document.getElementById('p1ResultLabel');
        const p2Label = this.domElements.p2ResultLabel || document.getElementById('p2ResultLabel');

        if (p1Label) {
          const youTag = (this.isOnline && isLocalRed) ? ' (YOU)' : '';
          p1Label.textContent = `🔴 ${p1Name}${youTag} ROCKS`;
        }
        if (p2Label) {
          const youTag = (this.isOnline && !isLocalRed) ? ' (YOU)' : '';
          p2Label.textContent = `🔵 ${p2Name}${youTag} ROCKS`;
        }

        if (this.domElements.p1ScoreVal) {
          this.domElements.p1ScoreVal.textContent = this.p1Kills;
        }
        if (this.domElements.p2ScoreVal) {
          this.domElements.p2ScoreVal.textContent = this.p2Kills;
        }
      }

      if (this.score >= this.highScore && this.score > 0) {
        this.domElements.newHighScoreBanner.classList.remove('hidden');
      } else {
        this.domElements.newHighScoreBanner.classList.add('hidden');
      }

      if (this.isOnline) {
        this.onlineHostRematchReady = false;
        this.onlineGuestRematchReady = false;
        if (this.onlineRematchCountdownTimer) {
          clearInterval(this.onlineRematchCountdownTimer);
          this.onlineRematchCountdownTimer = null;
        }
        this.onlineRematchCountdown = null;
        this.hideRematchCountdown();
        this.updateRematchReadyUI();
      } else {
        if (this.domElements.onlineRematchBox) {
          this.domElements.onlineRematchBox.style.display = 'none';
        }
        if (this.domElements.retryBtn) {
          this.domElements.retryBtn.disabled = false;
          this.domElements.retryBtn.classList.remove('active-ready');
          this.domElements.retryBtn.textContent = 'PLAY AGAIN';
        }
      }

      // Synchronize GAME OVER to co-pilot in online multiplayer
      if (this.isOnline && this.isOnlineHost && this.network && this.network.isConnected) {
        this.sendHostSnapshot();
        this.network.sendGameOver({
          score: this.score,
          highScore: this.highScore,
          p1Kills: this.p1Kills,
          p2Kills: this.p2Kills
        });
      }

      this.showModal('gameover');
    }

    update(dtSeconds = 1 / 60) {
      if (this.screenShake > 0) {
        this.screenShake *= 0.9;
        if (this.screenShake < 0.5) this.screenShake = 0;
      }

      if (this.state === 'PLAYING') {
        if (this.isOnline && !this.isOnlineHost) {
          this.updateGuestSimulation(dtSeconds);
          return;
        }

        const prevScore = this.score;

        // Autonomous RL Agent Action Selection
        if (this.rlMode && this.rlAgent) {
          const decision = this.rlAgent.act(this);
          this.lastStepDecision = decision;

          // Steer action (0: Left, 1: None, 2: Right)
          if (decision.steer === 0) {
            this.ship.rotateLeft();
          } else if (decision.steer === 2) {
            this.ship.rotateRight();
          }

          // Thrust action (0: Off, 1: On)
          if (decision.thrust === 1) {
            this.ship.setThrust(true);
          } else {
            this.ship.setThrust(false);
          }

          // Fire action (0: Off, 1: Fire)
          if (decision.fire === 1) {
            this.ship.fire(this.bullets);
          }

          // Shield action (0: Off, 1: Deploy)
          if (decision.shield === 1) {
            this.ship.triggerEmergencyShield();
            this.updateEnergyDisplay();
          }
        } else if (this.gameMode === 'multiplayer') {
          // Human keyboard rotation for P1 and P2
          if (this.isOnline && this.isOnlineHost) {
            const hostShip = (this.onlineRole === 'red') ? this.ship1 : this.ship2;
            const hostKeys = (this.onlineRole === 'red') ? this.keys : this.keysP2;
            const guestShip = (this.onlineRole === 'red') ? this.ship2 : this.ship1;
            const guestKeys = (this.onlineRole === 'red') ? this.keysP2 : this.keys;

            if (hostKeys.left && hostShip.alive) hostShip.rotateLeft();
            if (hostKeys.right && hostShip.alive) hostShip.rotateRight();
            if (guestKeys.left && guestShip.alive) guestShip.rotateLeft();
            if (guestKeys.right && guestShip.alive) guestShip.rotateRight();
          } else {
            if (this.keys.left && this.ship1.alive) this.ship1.rotateLeft();
            if (this.keys.right && this.ship1.alive) this.ship1.rotateRight();
            if (this.keysP2.left && this.ship2.alive) this.ship2.rotateLeft();
            if (this.keysP2.right && this.ship2.alive) this.ship2.rotateRight();
          }
        } else {
          // Continuous human keyboard rotation
          if (this.keys.left && this.ship.alive) this.ship.rotateLeft();
          if (this.keys.right && this.ship.alive) this.ship.rotateRight();
        }

        // Ships update (movement, thrust, kinetic battery recharge with dynamic dt)
        // Collaborative co-op: Ships pass through each other with zero collision between hulls
        for (const s of this.ships) {
          if (s && s.alive) {
            s.update(dtSeconds);
          }
        }
        this.updateEnergyDisplay();

        // Asteroid Spawning based on difficulty limits
        this.rockSpawnTimer++;
        if (this.rockSpawnTimer > this.rockSpawnInterval) {
          this.rockSpawnTimer = 0;
          if (this.rocks.length < this.maxRocks) {
            this.rocks.push(new Rock(this.canvas.width, this.canvas.height, this.rockSpeedMultiplier));
          }
        }

        // UFO Spawning based on difficulty interval
        if (this.enableUFO && !this.ufo) {
          this.ufoSpawnTimer++;
          if (this.ufoSpawnTimer > this.ufoSpawnInterval) {
            this.ufoSpawnTimer = 0;
            this.spawnUFO();
          }
        }

        // UFO update & alternating targeting between living player ships
        if (this.ufo && this.ufo.alive) {
          if (this.gameMode === 'multiplayer') {
            this.ufoTargetTimer = (this.ufoTargetTimer || 0) + 1;
            const living = this.ships.filter(s => s && s.alive);
            if (living.length > 1) {
              // Alternate every 300 frames (~5s at 60fps) or immediately if current target died
              if (this.ufoTargetTimer >= 300 || !this.ufoTargetShip || !this.ufoTargetShip.alive) {
                this.ufoTargetTimer = 0;
                this.ufoTargetShip = (this.ufoTargetShip === this.ship1) ? this.ship2 : this.ship1;
              }
            } else if (living.length === 1) {
              this.ufoTargetShip = living[0];
            }
          } else {
            this.ufoTargetShip = this.ship;
          }

          const ufoAlive = this.ufo.update(this.ufoTargetShip, this.rocks, this.ufoBullets);
          if (!ufoAlive) {
            this.ufo = null;
          }
        }

        // Bullets update & Rock/UFO collisions
        for (let i = this.bullets.length - 1; i >= 0; i--) {
          const b = this.bullets[i];
          if (!b || typeof b.update !== 'function') {
            this.bullets.splice(i, 1);
            continue;
          }
          b.update(this.canvas.width, this.canvas.height);

          if (b.hit) {
            this.bullets.splice(i, 1);
            continue;
          }

          // Check player bullet against UFO
          if (this.ufo && this.ufo.alive && this.ufo.containsBullet(b)) {
            b.hit = true;
            const shooterId = b.shooterId || 1;
            if (shooterId === 2) {
              this.p2Kills++;
            } else {
              this.p1Kills++;
            }
            this.bullets.splice(i, 1);
            if (this.isOnline && this.isOnlineHost) {
              this.networkEvents.push({ type: 'ufo_hit', x: this.ufo.x, y: this.ufo.y });
            }
            this.soundFx.playUFOExplosion();
            this.particles.addExplosion(this.ufo.x, this.ufo.y, '#c084fc', 32);
            this.particles.addExplosion(this.ufo.x, this.ufo.y, '#38bdf8', 18);
            this.particles.addExplosion(this.ufo.x, this.ufo.y, '#f43f5e', 12);
            this.updateScore(this.score + 5);
            this.applyUFOSiphon(shooterId);
            this.ufo = null;
            continue;
          }

          // Check bullet against rocks
          for (let j = this.rocks.length - 1; j >= 0; j--) {
            const r = this.rocks[j];
            if (r && !r.popped && r.containsBullet(b)) {
              r.popped = true;
              b.hit = true;
              const shooterId = b.shooterId || 1;
              if (shooterId === 2) {
                this.p2Kills++;
              } else {
                this.p1Kills++;
              }

              if (this.isOnline && this.isOnlineHost) {
                this.networkEvents.push({ type: 'rock_hit', x: r.x, y: r.y, shooterId });
              }
              this.soundFx.playExplosion(false);
              const popColor = shooterId === 2 ? '#00f0ff' : '#38bdf8';
              this.particles.addExplosion(r.x, r.y, popColor, 20, r.radius);
              this.updateScore(this.score + 1);
              this.applyCombatSiphon(shooterId);

              this.rocks.splice(j, 1);
              break;
            }
          }
        }

        // UFO Bullets update & Player/Rock collisions
        for (let i = this.ufoBullets.length - 1; i >= 0; i--) {
          const ub = this.ufoBullets[i];
          if (!ub || typeof ub.update !== 'function') {
            this.ufoBullets.splice(i, 1);
            continue;
          }
          ub.update(this.canvas.width, this.canvas.height);

          if (ub.hit) {
            this.ufoBullets.splice(i, 1);
            continue;
          }

          // UFO bullet hits player ship
          let hitPlayer = false;
          for (const s of this.ships) {
            if (s && s.alive && s.containsBullet(ub)) {
              ub.hit = true;
              hitPlayer = true;
              if (s.invincible) {
                // Shield absorbs laser with cyan deflection flare
                this.particles.addExplosion(ub.x, ub.y, '#38bdf8', 16);
                this.soundFx.playShieldSound();
              } else {
                const hitColor = ub.aimMode === 'predictive' ? '#c084fc' : '#00ff8e';
                this.particles.addExplosion(ub.x, ub.y, hitColor, 18);
                this.handlePlayerHit(s);
                // If player was destroyed (Game Over or Training Reset), halt further updates this frame!
                if (this.state !== 'PLAYING') return;
              }
              break;
            }
          }
          if (hitPlayer) {
            this.ufoBullets.splice(i, 1);
            continue;
          }

          // UFO bullet hits asteroid:
          // Intercepting defensive CIWS or offensive bullets explode the asteroid!
          for (let j = this.rocks.length - 1; j >= 0; j--) {
            const r = this.rocks[j];
            if (r && !r.popped && r.containsBullet(ub)) {
              ub.hit = true;
              r.popped = true;
              this.soundFx.playExplosion(false);
              let popColor;
              if (ub.targetType === 'rock') {
                popColor = ub.defensiveColor === 'red' ? '#ff1744' : '#1761f2';
              } else {
                popColor = ub.aimMode === 'predictive' ? '#c084fc' : '#00ff8e';
              }
              this.particles.addExplosion(r.x, r.y, popColor, 24, r.radius);
              this.rocks.splice(j, 1);
              break;
            }
          }

          if (ub.hit) {
            this.ufoBullets.splice(i, 1);
          }
        }

        // Rocks update & Ship/UFO collision
        for (let j = this.rocks.length - 1; j >= 0; j--) {
          const r = this.rocks[j];
          if (!r || typeof r.update !== 'function') {
            this.rocks.splice(j, 1);
            continue;
          }
          const alive = r.update(this.canvas.width, this.canvas.height);
          if (!alive) {
            this.rocks.splice(j, 1);
            continue;
          }

          // Exact Polygon-vs-Polygon collision with UFO (mutual destruction)
          if (this.ufo && this.ufo.alive && !r.popped && r.collidesWithShip(this.ufo)) {
            if (this.ufo.spawnProtectionTimer > 0) {
              // Spawn deflector shield absorbs and vaporizes the asteroid!
              r.popped = true;
              this.soundFx.playExplosion(false);
              this.particles.addExplosion(r.x, r.y, '#c084fc', 26, r.radius);
              this.particles.addExplosion(r.x, r.y, '#38bdf8', 18, r.radius);
              this.rocks.splice(j, 1);
              continue;
            }

            r.popped = true;
            this.soundFx.playUFOExplosion();
            this.particles.addExplosion(this.ufo.x, this.ufo.y, '#c084fc', 30);
            this.particles.addExplosion(r.x, r.y, '#38bdf8', 20, r.radius);
            this.rocks.splice(j, 1);
            this.ufo = null;
            continue;
          }

          // Exact 12-point Polygon-vs-Polygon collision with ship
          let rockHitShip = false;
          for (const s of this.ships) {
            if (s && s.alive && !s.invincible && !r.popped && r.collidesWithShip(s)) {
              r.popped = true;
              this.rocks.splice(j, 1);
              this.handlePlayerHit(s);
              rockHitShip = true;
              if (this.state !== 'PLAYING') return;
              break;
            }
          }
          if (rockHitShip) {
            break;
          }
        }

        // Direct UFO vs Player ship hull collision
        if (this.ufo && this.ufo.alive) {
          for (const s of this.ships) {
            if (s && s.alive && this.ufo.collidesWithShip(s)) {
              this.soundFx.playUFOExplosion();
              this.particles.addExplosion(this.ufo.x, this.ufo.y, '#c084fc', 35);
              this.ufo = null;
              if (s.invincible) {
                // Shield repels UFO explosion, awards score & siphon
                this.particles.addExplosion(s.x, s.y, '#38bdf8', 22);
                this.updateScore(this.score + 5);
                this.applyUFOSiphon(s.playerId || 1);
              } else {
                this.particles.addExplosion(s.x, s.y, '#ef4444', 25);
                this.handlePlayerHit(s);
                if (this.state !== 'PLAYING') return;
              }
              break;
            }
          }
        }

        // In RL Training Mode, calculate and record step reward with tactical marksmanship & energy shaping
        if (this.rlMode === 'training' && this.rlAgent && this.lastStepDecision) {
          let stepReward = 0.005; // Modest baseline survival reward
          const scoreDelta = this.score - prevScore;
          if (scoreDelta > 0) {
            stepReward += scoreDelta * 3.0; // Significant reward for confirmed rock/UFO destruction
          }

          const telem = this.lastStepDecision.telemetry || {};
          const aimErr = Math.abs(telem.aimError || 0);
          const closestDist = telem.closestDist || 999;

          // Proximity hazard danger penalty
          if (closestDist < 75) {
            stepReward -= 0.025;
          }

          // Aim alignment incentive: reward pointing nose at target
          if (aimErr < 0.10) {
            stepReward += 0.01;
          } else if (aimErr < 0.20) {
            stepReward += 0.004;
          }

          // Firing discipline & energy budgeting
          if (this.lastStepDecision.fire === 1) {
            const consumesAmmo = (this.powerMode !== 'shield_only' && !this.ship.unlimitedAmmo && !this.ship.unlimitedShield);
            const shotCost = (this.powerMode === 'shared') ? 12 : 15;
            if (consumesAmmo && this.ship.energy < shotCost) {
              stepReward -= 0.03; // Dry fire / battery depleted penalty
            } else if (consumesAmmo && this.powerMode === 'shared' && this.ship.energy < 35 && closestDist > 90) {
              stepReward -= 0.02; // Recklessly draining capacitor below emergency shield reserve
            } else if (aimErr > 0.30 || closestDist > 450) {
              stepReward -= 0.02; // Wild shot: firing into empty space / extreme distance
            } else if (aimErr < 0.12 && closestDist <= 380) {
              stepReward += 0.015; // Tactical marksmanship: firing lined-up shot within effective envelope!
            }
          }

          // Shield discipline
          if (this.lastStepDecision.shield === 1) {
            if (closestDist < 95 || telem.danger) {
              stepReward += 0.02; // Justified emergency shield deflection
            } else {
              stepReward -= 0.015; // Wasteful shield deployment with no immediate threat
            }
          }

          this.rlAgent.recordStep(this.lastStepDecision, stepReward, false);
        }

        // Broadcast snapshots to guest co-pilot
        if (this.isOnline && this.isOnlineHost && this.network && this.network.isConnected) {
          this.snapshotFrameCounter = (this.snapshotFrameCounter || 0) + 1;
          if (this.snapshotFrameCounter % 2 === 0) {
            this.sendHostSnapshot();
          }
        }
      }

      // Starfield parallax & particles update
      const leadShip = this.ships.find(s => s && s.alive) || this.ship1;
      this.starfield.update(
        this.state === 'PLAYING' ? leadShip.dx : 0.2,
        this.state === 'PLAYING' ? leadShip.dy : 0
      );
      this.particles.update();
    }

    render() {
      // Throttle DOM HUD updates to every 4 frames (prevents DOM thrashing in turbo speed)
      this.rlHudUpdateCounter = (this.rlHudUpdateCounter || 0) + 1;
      if (this.rlHudUpdateCounter % 4 === 0) {
        if (this.rlMode === 'trained' && this.lastStepDecision && this.domElements.aiTelemetryHud) {
          const t = this.lastStepDecision.telemetry || {};
          if (this.domElements.aiStatusVal) this.domElements.aiStatusVal.textContent = t.status || 'PATROL';
          
          // Normalized proximity in [0.00, 1.00] as defined in RL guide (1.0 = clear, 0.0 = impact)
          const normDist = (typeof t.normalizedDist === 'number') ? t.normalizedDist : 1.0;
          if (this.domElements.aiThreatDistVal) {
            this.domElements.aiThreatDistVal.textContent = normDist.toFixed(2);
            this.domElements.aiThreatDistVal.style.color = (normDist < 0.25) ? '#f43f5e' : (normDist < 0.5) ? '#facc15' : '#38bdf8';
          }
          if (this.domElements.aiAimVal) {
            const alignPct = Math.max(0, Math.round((1 - Math.min(1, Math.abs(t.aimError || 0))) * 100));
            this.domElements.aiAimVal.textContent = `${alignPct}%`;
          }
          if (this.domElements.aiThreatDetailVal) {
            this.domElements.aiThreatDetailVal.textContent = `${normDist.toFixed(2)} (${normDist < 0.25 ? 'Critical' : normDist < 0.5 ? 'Elevated' : 'Clear'})`;
          }
          if (this.domElements.aiAimDetailVal) {
            this.domElements.aiAimDetailVal.textContent = `${(t.aimError || 0).toFixed(3)} rad`;
          }
          if (this.domElements.aiShieldDetailVal) {
            this.domElements.aiShieldDetailVal.textContent = t.shieldReady ? 'Armed & Ready' : 'Charging';
          }
        } else if (this.rlMode === 'training' && this.rlAgent && this.domElements.rlTrainingHud) {
          if (this.domElements.rlEpVal) this.domElements.rlEpVal.textContent = this.rlAgent.episodes + 1;
          if (this.domElements.rlStepsVal) this.domElements.rlStepsVal.textContent = this.rlAgent.totalSteps;
          if (this.domElements.rlEpRewardVal) {
            const r = this.rlAgent.currentEpisodeReward;
            this.domElements.rlEpRewardVal.textContent = (r >= 0 ? '+' : '') + r.toFixed(2);
            this.domElements.rlEpRewardVal.style.color = r >= 0 ? '#4ade80' : '#f87171';
          }
          if (this.domElements.rlAvgRewardVal) {
            const avg = this.rlAgent.averageReward;
            this.domElements.rlAvgRewardVal.textContent = (avg >= 0 ? '+' : '') + avg.toFixed(2);
            this.domElements.rlAvgRewardVal.style.color = avg >= 0 ? '#4ade80' : '#f87171';
          }
        }
      }

      const dpr = this.canvas._dpr || 1;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.save();

      // Screen shake effect
      if (this.screenShake > 0) {
        const sx = (Math.random() - 0.5) * this.screenShake;
        const sy = (Math.random() - 0.5) * this.screenShake;
        this.ctx.translate(sx, sy);
      }

      // Clear & draw background
      this.starfield.draw(this.ctx, this.showStars);

      // If guest in online multiplayer, apply uniform aspect-fit arena transformation
      let appliedGuestViewport = false;
      let guestViewportScale = 1.0;
      if (this.isOnline && !this.isOnlineHost && this.hostCanvasWidth && this.hostCanvasHeight) {
        const guestW = this.canvas.width;
        const guestH = this.canvas.height;
        const hostW = this.hostCanvasWidth;
        const hostH = this.hostCanvasHeight;

        const scale = Math.min(guestW / hostW, guestH / hostH);
        const offsetX = (guestW - hostW * scale) / 2;
        const offsetY = (guestH - hostH * scale) / 2;

        this.ctx.save();
        this.ctx.translate(offsetX, offsetY);
        this.ctx.scale(scale, scale);
        appliedGuestViewport = true;
        guestViewportScale = scale;

        // If aspect ratios differ (causing letterbox/pillarbox padding), draw subtle cyber arena boundary
        if (offsetX > 2 || offsetY > 2) {
          this.ctx.save();
          this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
          this.ctx.lineWidth = 1.5 / scale;
          this.ctx.setLineDash([8 / scale, 6 / scale]);
          this.ctx.strokeRect(0, 0, hostW, hostH);
          this.ctx.restore();
        }
      }

      // Responsive cross-device scale compensation:
      // When a mobile phone joins a large laptop/desktop host, the arena scale factor
      // (scale < 0.95) would otherwise shrink ships, rocks, and bullets into sub-pixel specks.
      let shipVisualScale = 1.0;
      let rockVisualScale = 1.0;
      let rockStrokeScale = 1.0;
      let bulletVisualScale = 1.0;
      let ufoVisualScale = 1.0;

      if (appliedGuestViewport && guestViewportScale < 0.95) {
        const isGuestPortrait = (this.canvas.height <= 260 || this.canvas.height > this.canvas.width);

        // Keep player ship easily visible and proportional: ~21px in portrait, ~32px in landscape
        const targetShipPx = isGuestPortrait ? 21 : 32;
        const baseShipWidth = (this.ship1 ? this.ship1.width : 48);
        const currentShipScreenPx = baseShipWidth * guestViewportScale;
        if (currentShipScreenPx > 0 && currentShipScreenPx < targetShipPx) {
          shipVisualScale = Math.min(2.2, targetShipPx / currentShipScreenPx);
        }

        // Keep space rocks clearly recognizable and outlines sharp
        const targetRockMinPx = isGuestPortrait ? 8 : 11;
        rockVisualScale = Math.min(1.6, Math.max(1.0, targetRockMinPx / (15 * guestViewportScale)));
        rockStrokeScale = 1.0 / guestViewportScale;

        // Keep laser plasma bolts bright and distinct
        const targetBulletPx = isGuestPortrait ? 2.5 : 3.5;
        bulletVisualScale = Math.min(2.2, Math.max(1.0, targetBulletPx / (3.0 * guestViewportScale)));

        // Keep UFO clearly visible and intimidating
        const targetUfoPx = isGuestPortrait ? 26 : 38;
        const baseUfoWidth = (this.ufo ? this.ufo.width : 50);
        const currentUfoScreenPx = baseUfoWidth * guestViewportScale;
        if (currentUfoScreenPx > 0 && currentUfoScreenPx < targetUfoPx) {
          ufoVisualScale = Math.min(2.0, targetUfoPx / currentUfoScreenPx);
        }
      }

      // Draw game items
      this.particles.draw(this.ctx);

      for (const rock of this.rocks) {
        if (rock && typeof rock.draw === 'function') rock.draw(this.ctx, rockVisualScale, rockStrokeScale);
      }

      for (const bullet of this.bullets) {
        if (bullet && typeof bullet.draw === 'function') bullet.draw(this.ctx, bulletVisualScale);
      }

      for (const uBullet of this.ufoBullets) {
        if (uBullet && typeof uBullet.draw === 'function') uBullet.draw(this.ctx, bulletVisualScale);
      }

      if (this.ufo && this.ufo.alive) {
        this.ufo.draw(this.ctx, ufoVisualScale);
      }

      if (this.state === 'PLAYING' || this.state === 'PAUSED') {
        for (const s of this.ships) {
          if (s && s.alive) s.draw(this.ctx, shipVisualScale);
        }
      }

      if (appliedGuestViewport) {
        this.ctx.restore();
      }

      // High-visibility Canvas HUD Banner for Online Co-op Pause (drawn in Guest screen space after restore)
      if (this.isOnline && this.state === 'PAUSED') {
        const isRemote = (this.onlinePausedBy === 'remote');
        const pausedByDisplay = this.onlinePausedByName || (isRemote ? (this.isOnlineHost ? (this.onlineGuestName || 'CO-PILOT') : (this.onlineHostName || 'HOST')) : 'YOU');
        const bannerText = isRemote ? `⏸️ MISSION PAUSED BY ${pausedByDisplay.toUpperCase()}` : '⏸️ MISSION PAUSED BY YOU';

        this.ctx.save();
        this.ctx.font = '700 13px "Share Tech Mono", monospace';
        const textWidth = this.ctx.measureText(bannerText).width;
        const barWidth = Math.max(340, textWidth + 50);
        const barHeight = 36;
        const barX = (this.canvas.width - barWidth) / 2;
        const barY = 16;

        this.ctx.fillStyle = isRemote ? 'rgba(245, 158, 11, 0.25)' : 'rgba(6, 182, 212, 0.25)';
        this.ctx.strokeStyle = isRemote ? '#f59e0b' : '#06b6d4';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        if (typeof this.ctx.roundRect === 'function') {
          this.ctx.roundRect(barX, barY, barWidth, barHeight, 8);
        } else {
          this.ctx.rect(barX, barY, barWidth, barHeight);
        }
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.fillStyle = isRemote ? '#fbbf24' : '#38bdf8';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(bannerText, this.canvas.width / 2, barY + barHeight / 2);
        this.ctx.restore();
      }

      // Spectator Notice for destroyed co-pilot while partner is still flying (drawn in Guest screen space)
      if (this.isOnline && !this.isOnlineHost && this.onlineLocalShip && !this.onlineLocalShip.alive && this.state === 'PLAYING') {
        this.ctx.save();
        this.ctx.font = '700 12px "Share Tech Mono", monospace';
        const specText = '⚠️ HULL DESTROYED — SPECTATING CO-PILOT';
        const textWidth = this.ctx.measureText(specText).width;
        const barWidth = textWidth + 40;
        const barHeight = 32;
        const barX = (this.canvas.width - barWidth) / 2;
        const barY = this.canvas.height - 50;

        this.ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
        this.ctx.strokeStyle = '#ef4444';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        if (typeof this.ctx.roundRect === 'function') {
          this.ctx.roundRect(barX, barY, barWidth, barHeight, 6);
        } else {
          this.ctx.rect(barX, barY, barWidth, barHeight);
        }
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.fillStyle = '#fca5a5';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(specText, this.canvas.width / 2, barY + barHeight / 2);
        this.ctx.restore();
      }

      // Hint for guest if playing in portrait against a widescreen host
      if (this.isOnline && !this.isOnlineHost && (this.canvas.height <= 260 || this.canvas.height > this.canvas.width) && this.state === 'PLAYING') {
        this.ctx.save();
        this.ctx.font = '600 10px "Share Tech Mono", monospace';
        this.ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('💡 ROTATE PHONE TO LANDSCAPE FOR FULL WIDESCREEN VIEW', this.canvas.width / 2, this.canvas.height - 6);
        this.ctx.restore();
      }

      this.ctx.restore();
    }
  }

  // Expose core game engine classes for Asteroidle & extensions without code duplication
  window.SpaceshipCore = {
    Rock,
    Bullet,
    Spaceship,
    SoundFX,
    ParticleSystem,
    Starfield,
    getScreenScale,
    setCanvasLogicalSize,
    pointToSegmentDistSq,
    segmentsIntersect,
    segToSegDistSq,
    computeCPA,
    solveBallisticIntercept,
    ROCK_SHAPES
  };

  // Launch on DOM ready (only if arcade game canvas & startScreen exist and not in Asteroidle mode)
  function initGame() {
    if (document.getElementById('gameCanvas') && document.getElementById('startScreen') && !window.ASTEROIDLE_MODE) {
      window.gameInstance = new Game();
      window.game = window.gameInstance;

      // Register Service Worker for bulletproof offline play (only on http/https, as file:// protocol does not support SW)
      if ('serviceWorker' in navigator && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
        window.addEventListener('load', () => {
          navigator.serviceWorker
            .register('./sw.js')
            .then((reg) => {
              console.log('Spaceship Flight Service Worker registered:', reg.scope);
            })
            .catch((err) => {
              console.log('Service Worker registration failed:', err);
            });
        });
      }
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initGame);
  } else {
    initGame();
  }
})();
