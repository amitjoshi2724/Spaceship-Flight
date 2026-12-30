/**
 * Asteroidle - Deterministic PRNG & Date Arithmetic Module
 * Uses Mulberry32 algorithm seeded by date hash.
 */

// Epoch for Puzzle #1: Jan 1, 2024
export const EPOCH_DATE_STR = '2024-01-01';

// Cutoff date when Daily & Archive puzzles automatically switch to Hard Mode settings.
// All puzzles before 2027-01-01 remain permanently frozen on the legacy generator.
export const HARD_MODE_DAILY_START_DATE = '2027-01-01';

/**
 * 32-bit integer string hash (MurmurHash-inspired)
 */
export function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

/**
 * Mulberry32 PRNG generator
 * Returns a function that produces deterministic pseudo-random floats in [0, 1).
 */
export function createMulberry32(seed) {
    let s = seed >>> 0;
    return function() {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Format Date object to YYYY-MM-DD
 */
export function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

/**
 * Parse YYYY-MM-DD to Date object at local midnight
 */
export function parseDate(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
}

/**
 * Get Puzzle Number from date string (1-indexed from epoch)
 */
export function getPuzzleNumber(dateStr, epochStr = EPOCH_DATE_STR) {
    if (!dateStr || typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return 0;
    }
    const [y1, m1, d1] = dateStr.split('-').map(Number);
    const [y2, m2, d2] = epochStr.split('-').map(Number);
    const utc1 = Date.UTC(y1, m1 - 1, d1);
    const utc2 = Date.UTC(y2, m2 - 1, d2);
    return Math.max(1, Math.round((utc1 - utc2) / (1000 * 60 * 60 * 24)) + 1);
}

/**
 * Get date string for a given Puzzle Number
 */
export function getDateForPuzzleNumber(puzzleNum, epochStr = EPOCH_DATE_STR) {
    const [y2, m2, d2] = epochStr.split('-').map(Number);
    const d = new Date(Date.UTC(y2, m2 - 1, d2 + (puzzleNum - 1)));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

/**
 * Get Today's YYYY-MM-DD string
 */
export function getTodayDateStr() {
    return formatDate(new Date());
}

/**
 * Frozen legacy generator for 2024–2026 Daily/Archive puzzles and Practice Standard mode.
 * Never modify this function so historical puzzles (dateStr < 2027-01-01) stay bit-for-bit identical.
 */
export function generateLegacyDailyChallenges(dateStr) {
    const seedVal = hashString(`asteroidle-daily-${dateStr}`);
    const rng = createMulberry32(seedVal);
    const challenges = [];

    // Ensure every day features exactly ONE of each of the 5 distinct rock shapes
    const shapes = [0, 1, 2, 3, 4];
    // Deterministic Fisher-Yates shuffle
    for (let i = shapes.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [shapes[i], shapes[j]] = [shapes[j], shapes[i]];
    }

    for (let round = 1; round <= 5; round++) {
        // Guaranteed one of each of the 5 rock shapes per day
        const shapeIndex = shapes[round - 1];
        
        // Base radius [18, 36] (rocks vary in size: small agile rocks to large chunky asteroids)
        const baseRadius = 18 + rng() * 18;

        // Relative speed factor [0.85, 1.35]
        const speed = 0.85 + rng() * 0.5;

        // Angular rotation speed [-0.035, +0.035]
        const rotSpeed = (rng() - 0.5) * 0.07;

        // Bullet speed tier: round 1 is Tier 2, round 2 is Tier 3, etc.
        const tierPool = [2, 3, 4, 1, 5];
        const bulletTier = tierPool[(round - 1) % tierPool.length];

        // Rich spawn positioning variety across the arena:
        // Round 1: Starts in the middle / center core
        // Round 2: Starts in upper interior drifting down
        // Round 3: Starts in mid-flank drifting across
        // Round 4: Starts in lower interior drifting up
        // Round 5: Starts anywhere in free space
        let startX, startY, moveAngle;
        if (round === 1) {
            // Center / middle origin
            startX = 0.42 + rng() * 0.16;
            startY = 0.42 + rng() * 0.16;
            moveAngle = rng() * Math.PI * 2;
        } else if (round === 2) {
            // Upper interior drift
            startX = 0.20 + rng() * 0.60;
            startY = 0.18 + rng() * 0.22;
            moveAngle = (0.2 + rng() * 0.6) * Math.PI; // Heading downward
        } else if (round === 3) {
            // Mid-flank crossing
            const fromLeft = rng() < 0.5;
            startX = fromLeft ? (0.15 + rng() * 0.15) : (0.70 + rng() * 0.15);
            startY = 0.35 + rng() * 0.30;
            moveAngle = fromLeft ? ((rng() - 0.5) * 0.8) : (Math.PI + (rng() - 0.5) * 0.8);
        } else if (round === 4) {
            // Lower interior ascending
            startX = 0.22 + rng() * 0.56;
            startY = 0.60 + rng() * 0.22;
            moveAngle = (1.2 + rng() * 0.6) * Math.PI; // Heading upward
        } else {
            // Free-field anywhere in arena
            startX = 0.18 + rng() * 0.64;
            startY = 0.18 + rng() * 0.64;
            moveAngle = rng() * Math.PI * 2;
        }

        // Ship positioned with guaranteed safe separation from asteroid start (>= 0.32 normalized distance)
        // and verified closed-form ballistic intercept inside the canonical 1600x900 arena
        const CANON_W = 1600;
        const CANON_H = 900;
        const scale = 1.25;
        const vB = 14.0 * scale; // Authentic bullet speed (17.5) from Spaceship-Flight
        const rSpeed = (2.5 * speed) * scale;

        const hasVisibleIntercept = (sxNorm, syNorm, rxNorm, ryNorm, mAngle) => {
            const rx = rxNorm * CANON_W;
            const ry = ryNorm * CANON_H;
            const sx = sxNorm * CANON_W;
            const sy = syNorm * CANON_H;
            const vx = Math.cos(mAngle) * rSpeed;
            const vy = Math.sin(mAngle) * rSpeed;
            const dx = rx - sx;
            const dy = ry - sy;
            const a = (vx * vx + vy * vy) - (vB * vB);
            const b = 2 * (dx * vx + dy * vy);
            const c = dx * dx + dy * dy;
            let tHit = -1;
            if (Math.abs(a) < 1e-6) {
                if (Math.abs(b) > 1e-6) tHit = -c / b;
            } else {
                const disc = b * b - 4 * a * c;
                if (disc >= 0) {
                    const sqrtD = Math.sqrt(disc);
                    const t1 = (-b - sqrtD) / (2 * a);
                    const t2 = (-b + sqrtD) / (2 * a);
                    if (t1 > 2 && t2 > 2) tHit = Math.min(t1, t2);
                    else if (t1 > 2) tHit = t1;
                    else if (t2 > 2) tHit = t2;
                }
            }
            if (tHit <= 2 || tHit > 150) return false;
            const hitX = rx + vx * tHit;
            const hitY = ry + vy * tHit;
            return (hitX >= 75 && hitX <= CANON_W - 75 && hitY >= 75 && hitY <= CANON_H - 75);
        };

        let shipX, shipY;
        let attempts = 0;
        do {
            shipX = 0.18 + rng() * 0.64;
            shipY = 0.18 + rng() * 0.64;
            attempts++;
        } while (
            (Math.hypot(shipX - startX, shipY - startY) < 0.32 ||
             !hasVisibleIntercept(shipX, shipY, startX, startY, moveAngle)) &&
            attempts < 25
        );

        if (Math.hypot(shipX - startX, shipY - startY) < 0.32) {
            shipX = startX > 0.5 ? startX - 0.35 : startX + 0.35;
            shipY = startY > 0.5 ? startY - 0.35 : startY + 0.35;
        }

        // If the asteroid trajectory would carry the intercept point outside the arena, aim moveAngle inward toward arena interior
        if (!hasVisibleIntercept(shipX, shipY, startX, startY, moveAngle)) {
            moveAngle = Math.atan2(0.5 - startY, 0.5 - startX) + (rng() - 0.5) * 0.5;
        }

        challenges.push({
            round,
            shapeIndex,
            baseRadius,
            speed,
            rotSpeed,
            bulletTier,
            startX,
            startY,
            moveAngle,
            shipX,
            shipY,
            initialHeading: Math.floor(rng() * 360)
        });
    }

    return challenges;
}

/**
 * Generate 5 deterministic daily challenge parameters for a given date.
 * - Dates before 2027-01-01 (2024–2026) use the frozen legacy generator.
 * - Dates on or after 2027-01-01 automatically use the Hard Mode generator.
 */
export function generateDailyChallenges(dateStr) {
    if (
        typeof dateStr === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(dateStr) &&
        dateStr >= HARD_MODE_DAILY_START_DATE
    ) {
        return generateHardPracticeChallenges(dateStr);
    }
    return generateLegacyDailyChallenges(dateStr);
}

// Area-equivalent raw polygon radii for ROCK_SHAPES[0..4] in game.js
export const ROCK_SHAPE_EQ_RADII = [14.52, 24.32, 24.49, 25.07, 27.13];

// Centralized tuning config for Asteroidle Hard Mode (Pillars 1–4 + Section 9 active)
export const HARD_MODE_CONFIG = {
    // Pillar 1 + Section 9.2: Shape-normalized Small → Medium asteroid assortment (Asteroidle Hard Mode only)
    targetShapeEqRadius: 16.0, // Normalizes Shapes 1-4 to consistent footprint while preserving silhouettes
    baseRadiusMin: 15,         // Small (~20.7 px eqR)
    baseRadiusMax: 34,         // Medium (~47.0 px eqR — matches pre-Hard-Mode average, excludes old 84px Large)
    baseRadiusSkewPower: 1.5,  // Gentle O(1) power-law skew (u^1.5) toward smaller end (~63% in lower half)
    maxScoringAngleErrorDeg: 30,
    angleScoreExponent: 2.0,
    angleWindowAlpha: 0.30,

    // Pillar 2: O(1) Box-Muller Wrapped Normal sideways v_rel crossing distribution around ±90°
    sidewaysSigmaDeg: 25,      // 77.0% within 60°–120°, 1.64% near-radial, 0.27% dead-on
    minShipRockDistPx: 340,    // Safe ship-to-rock separation at firing moment (t = 1.0s)
    minClipShipClearance: 140, // Minimum px clearance between ship and rock during 1.0s recon clip
    arenaMarginPx: 95,         // Keep t = 0 and t = 1.0s rock cleanly inside visible arena margins
    minInterceptFrames: 8,
    maxInterceptFrames: 135,

    // Pillar 3: Variable bullet speeds with strict v_rel < v_B solvability bounds
    bulletSpeedMin: 8.5,       // Canonical px/frame (standard = 17.5 -> ~0.49x)
    bulletSpeedMax: 21.0,      // Canonical px/frame (standard = 17.5 -> ~1.20x)
    rockSpeedMin: 3.0,         // Canonical px/frame (standard = [2.66, 4.22])
    rockSpeedMax: 7.5,
    minSpeedRatio: 0.25,       // v_rock / v_B lower bound (prevents trivial fast-bullet shots)
    maxSpeedRatio: 0.72        // v_rock / v_B upper bound (strictly < 1.0; max lead ~46°)
};

/**
 * O(1) loop-free Box-Muller Wrapped Normal crossing-angle sampler centered at ±90° (pure sideways).
 */
function sampleBoxMullerSidewaysPhi(rng, sigmaDeg) {
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const side = rng() < 0.5 ? 1 : -1;
    const sigmaRad = (sigmaDeg * Math.PI) / 180;
    return side * (Math.PI / 2 + sigmaRad * z);
}

/**
 * Exact Euclidean distance from point P to segment AB.
 */
function distPointToSegment(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq < 1e-8) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
    return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
}

/**
 * Closed-form post-clip quadratic intercept solver from firing anchor (endX, endY).
 */
function solvePostClipIntercept(shipX, shipY, endX, endY, vx, vy, vB, muzzleOffset = 30) {
    const dx = endX - shipX;
    const dy = endY - shipY;
    const a = (vx * vx + vy * vy) - (vB * vB);
    const b = 2 * (dx * vx + dy * vy - muzzleOffset * vB);
    const c = (dx * dx + dy * dy) - (muzzleOffset * muzzleOffset);
    let tHit = -1;
    if (Math.abs(a) < 1e-6) {
        if (Math.abs(b) > 1e-6) tHit = -c / b;
    } else {
        const disc = b * b - 4 * a * c;
        if (disc >= 0) {
            const sqrtD = Math.sqrt(disc);
            const t1 = (-b - sqrtD) / (2 * a);
            const t2 = (-b + sqrtD) / (2 * a);
            if (t1 > 0 && t2 > 0) tHit = Math.min(t1, t2);
            else if (t1 > 0) tHit = t1;
            else if (t2 > 0) tHit = t2;
        }
    }
    if (tHit <= 0) return null;
    return {
        tHit,
        hitX: endX + vx * tHit,
        hitY: endY + vy * tHit
    };
}

/**
 * Generate 5 Hard Mode asteroid challenges (Pillars 1, 2, & 3).
 * Used for Practice Hard Mode now and for Daily Mode automatically on 2027-01-01 onwards.
 */
export function generateHardPracticeChallenges(seedStr, config = HARD_MODE_CONFIG) {
    const cfg = { ...HARD_MODE_CONFIG, ...(config || {}) };
    const baseChallenges = generateLegacyDailyChallenges(seedStr);
    const rng = createMulberry32(hashString(`asteroidle-hard-${seedStr}`));

    const CANON_W = 1600;
    const CANON_H = 900;
    const CLIP_FRAMES = 60;
    const vScale = 1.25;
    const standardBulletSpeed = 14.0 * vScale; // 17.5 px/frame canonical
    const margin = cfg.arenaMarginPx;
    const hitMargin = 60;

    return baseChallenges.map((ch) => {
        // Pillar 1 + Section 9.2: Per-shape normalization + gentle power-law skew toward smaller rocks
        const shapeEqR = ROCK_SHAPE_EQ_RADII[ch.shapeIndex] || cfg.targetShapeEqRadius;
        const shapeNormScale = Math.min(1.0, cfg.targetShapeEqRadius / shapeEqR);
        const skewPower = (typeof cfg.baseRadiusSkewPower === 'number' && cfg.baseRadiusSkewPower > 0) ? cfg.baseRadiusSkewPower : 1.0;
        const baseRadius = cfg.baseRadiusMin + Math.pow(rng(), skewPower) * (cfg.baseRadiusMax - cfg.baseRadiusMin);

        // Pillar 3: Hierarchical velocity sampling guaranteeing v_rel < v_B with playable ratio band
        const vB = cfg.bulletSpeedMin + rng() * (cfg.bulletSpeedMax - cfg.bulletSpeedMin);
        const vRockLo = Math.max(cfg.rockSpeedMin, cfg.minSpeedRatio * vB);
        const vRockHi = Math.min(cfg.rockSpeedMax, cfg.maxSpeedRatio * vB);
        const safeLo = Math.min(vRockLo, vRockHi);
        const safeHi = Math.max(vRockLo, vRockHi);
        const rSpeed = Math.min(
            cfg.maxSpeedRatio * vB,
            safeLo + rng() * (safeHi - safeLo)
        );
        const rockSpeedMult = rSpeed / (2.5 * vScale);

        // Pillar 2: Anchor at firing time (t = 1.0s) and sample O(1) Box-Muller sideways crossing angle
        let chosen = null;

        for (let attempt = 0; attempt < 50; attempt++) {
            const shipX = (0.14 + rng() * 0.72) * CANON_W;
            const shipY = (0.16 + rng() * 0.68) * CANON_H;
            const endX = margin + rng() * (CANON_W - 2 * margin);
            const endY = margin + rng() * (CANON_H - 2 * margin);

            if (Math.hypot(endX - shipX, endY - shipY) < cfg.minShipRockDistPx) continue;

            const thetaLOS = Math.atan2(endY - shipY, endX - shipX);
            const signedPhi = sampleBoxMullerSidewaysPhi(rng, cfg.sidewaysSigmaDeg);
            const moveAngle = thetaLOS + signedPhi;

            const vx = Math.cos(moveAngle) * rSpeed;
            const vy = Math.sin(moveAngle) * rSpeed;

            // Back-project t = 0 start position so recon clip ends exactly at (endX, endY)
            const startX = endX - vx * CLIP_FRAMES;
            const startY = endY - vy * CLIP_FRAMES;

            if (startX < margin || startX > CANON_W - margin || startY < margin || startY > CANON_H - margin) {
                continue;
            }

            // Ensure asteroid never passes directly through the ship during the 1.0s preview clip
            if (distPointToSegment(shipX, shipY, startX, startY, endX, endY) < cfg.minClipShipClearance) {
                continue;
            }

            // Validate exact post-clip quadratic intercept using this round's exact vB
            const sol = solvePostClipIntercept(shipX, shipY, endX, endY, vx, vy, vB, 30);
            if (!sol || sol.tHit < cfg.minInterceptFrames || sol.tHit > cfg.maxInterceptFrames) {
                continue;
            }
            if (sol.hitX < hitMargin || sol.hitX > CANON_W - hitMargin || sol.hitY < hitMargin || sol.hitY > CANON_H - hitMargin) {
                continue;
            }

            chosen = {
                shipX: shipX / CANON_W,
                shipY: shipY / CANON_H,
                startX: startX / CANON_W,
                startY: startY / CANON_H,
                moveAngle
            };
            break;
        }

        // Deterministic guaranteed-valid pure-sideways fallback across the wide 1600px horizontal axis
        if (!chosen) {
            const shipOnTop = rng() < 0.5;
            const shipX = 0.50 * CANON_W;
            const shipY = (shipOnTop ? 0.24 : 0.76) * CANON_H;
            const endX = 0.50 * CANON_W;
            const endY = (shipOnTop ? 0.68 : 0.32) * CANON_H;
            const moveRight = rng() < 0.5;
            const moveAngle = moveRight ? 0 : Math.PI;
            const vx = Math.cos(moveAngle) * rSpeed;
            const vy = Math.sin(moveAngle) * rSpeed;
            chosen = {
                shipX: shipX / CANON_W,
                shipY: shipY / CANON_H,
                startX: (endX - vx * CLIP_FRAMES) / CANON_W,
                startY: (endY - vy * CLIP_FRAMES) / CANON_H,
                moveAngle
            };
        }

        return {
            ...ch,
            baseRadius,
            shapeNormScale,
            maxScoringAngleErrorDeg: cfg.maxScoringAngleErrorDeg,
            angleScoreExponent: cfg.angleScoreExponent,
            angleWindowAlpha: cfg.angleWindowAlpha,
            speed: rockSpeedMult,
            bulletSpeed: vB,
            bulletSpeedFactor: vB / standardBulletSpeed,
            startX: chosen.startX,
            startY: chosen.startY,
            shipX: chosen.shipX,
            shipY: chosen.shipY,
            moveAngle: chosen.moveAngle,
            isHardMode: true
        };
    });
}
