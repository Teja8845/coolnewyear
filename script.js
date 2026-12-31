/* ============================================================================
   PERSONALIZE NAMES & LOVE LETTER HERE
   All 69 photos & videos from ./asserts/ are loaded from media_manifest.js
   ============================================================================ */
const CONFIG = {
  partnerName: "My Love",
  yourName: "Yours Forever",
  targetYear: 2027,
  targetDate: new Date("2027-01-01T00:00:00"),
  letterTitle: "To My Favorite Person,",
  letterParagraphs: [
    "From our earliest snapshots in 2021 right up to today on New Year's Eve 2026 — seeing all 69 of these photos and videos together on one screen still takes my breath away.",
    "Every single frame holds a piece of us: the laughs caught on video, the quiet smiles I never want to forget, and every ordinary day that turned magical just because you were in it.",
    "Thank you for growing beside me through every chapter. As 2027 begins, my biggest wish is simple — to keep filling this stack with you for a lifetime.",
    "Happy New Year, my love. Here is to us, to 2027, and to every memory still ahead.",
  ],
};

// Romantic fallback notes assigned by photo / video mood
const PHOTO_NOTES = [
  "One of the moments I wish I could replay whenever I miss your smile.",
  "Every time I look at this picture, I fall for you a little bit harder.",
  "Some memories glow forever — this one is definitely one of them.",
  "Thank you for turning even ordinary days into my favorite stories.",
  "You make every place we go feel like home.",
  "Still one of my absolute favorite frames of us together.",
  "If I could freeze time, I would pick a moment just like this one.",
  "A little proof of how lucky I am to walk into 2027 with you.",
];

const VIDEO_NOTES = [
  "A moving memory of us — turn the volume up and replay it as many times as you want.",
  "Even better than a photo: getting to hear the laughter and see this moment come alive again.",
  "One of my favorite clips from our year — press play and smile.",
  "Real magic happens between frames, and this video caught every second of it.",
  "Keeping this video right at the heart of our 2027 keepsake forever.",
  "Watching this makes me even more excited for everything we will capture together in 2027.",
];

/* ============================================================================
   LOAD ALL 69 MEMORIES (63 PHOTOS + 6 VIDEOS)
   ============================================================================ */
const RAW_MEDIA = Array.isArray(window.MEDIA_MANIFEST) ? window.MEDIA_MANIFEST : [];
const MEMORIES = RAW_MEDIA.map((item, i) => {
  const isVideo = item.type === "video";
  const notePool = isVideo ? VIDEO_NOTES : PHOTO_NOTES;
  const title = isVideo
    ? `Video Memory · ${item.dateLabel}`
    : `Captured Moment · ${item.dateLabel}`;
  return {
    ...item,
    index: i,
    title,
    note: notePool[i % notePool.length],
  };
});

const totalCount = MEMORIES.length;
const videoIndices = MEMORIES.filter((m) => m.type === "video").map((m) => m.index);
const photoCount = totalCount - videoIndices.length;
const videoCount = videoIndices.length;
const minYear = MEMORIES.length ? Math.min(...MEMORIES.map((m) => m.year)) : 2021;

/* ============================================================================
   DOM REFERENCES & STATE
   ============================================================================ */
const stage = document.getElementById("stage");
const deck = document.getElementById("polaroid-deck");
const threadsSvg = document.getElementById("threads-svg");
const sealBtn = document.getElementById("seal-button");
const sealCount = document.getElementById("seal-count");
const eyebrowSpan = document.getElementById("eyebrow-span");
const stageHint = document.getElementById("stage-hint");
const heroSubtitle = document.getElementById("hero-subtitle");
const countdownPill = document.getElementById("countdown-pill");
const countdownLabel = document.getElementById("countdown-label");
const countdownTime = document.getElementById("countdown-time");
const toggleStackBtn = document.getElementById("toggle-stack-btn");
const toggleStackLabel = document.getElementById("toggle-stack-label");
const layoutButtons = [...document.querySelectorAll(".chip-btn[data-layout]")];
const fireworksBtn = document.getElementById("fireworks-btn");
const pauseSkyBtn = document.getElementById("pause-sky-btn");
const pauseSkyIcon = document.getElementById("pause-sky-icon");
const pauseSkyLabel = document.getElementById("pause-sky-label");
const soundBtn = document.getElementById("sound-btn");
const soundIcon = document.getElementById("sound-icon");
const soundLabel = document.getElementById("sound-label");

// Modals
const photoDialog = document.getElementById("photo-dialog");
const photoModalFrame = document.getElementById("photo-modal-frame");
const photoDialogImg = document.getElementById("photo-dialog-img");
const photoDialogVideo = document.getElementById("photo-dialog-video");
const photoDialogIndex = document.getElementById("photo-dialog-index");
const photoDialogKind = document.getElementById("photo-dialog-kind");
const photoDialogDate = document.getElementById("photo-dialog-date");
const photoDialogTitle = document.getElementById("photo-dialog-title");
const photoDialogNote = document.getElementById("photo-dialog-note");
const photoCloseBtn = document.getElementById("photo-close-btn");
const photoPrevBtn = document.getElementById("photo-prev-btn");
const photoNextBtn = document.getElementById("photo-next-btn");
const photoNextVideoBtn = document.getElementById("photo-next-video-btn");

const letterDialog = document.getElementById("letter-dialog");
const letterBtn = document.getElementById("letter-btn");
const letterCloseBtn = document.getElementById("letter-close-btn");
const letterBody = document.getElementById("letter-body");
const letterSignature = document.getElementById("letter-signature");
const letterCelebrateBtn = document.getElementById("letter-celebrate-btn");

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let isStacked = true;
let activeLayout = "wall";
let activeModalIndex = 0;
let highestZ = 120;
let skyPaused = prefersReducedMotion.matches;
let soundEnabled = false;
let audioCtx = null;
let midnightCelebrated = false;

const cardElements = [];
const cardPositions = [];

/* ============================================================================
   POPULATE TEXT & ALL 69 POLAROID CARDS
   ============================================================================ */
document.getElementById("hero-year").textContent = String(CONFIG.targetYear);
eyebrowSpan.textContent = `${minYear} → ${CONFIG.targetYear}`;
sealCount.textContent = `${photoCount} photos · ${videoCount} videos`;
document.getElementById("letter-dialog-title").textContent = CONFIG.letterTitle;
letterSignature.textContent = CONFIG.yourName;
letterBody.innerHTML = "";
for (const para of CONFIG.letterParagraphs) {
  const p = document.createElement("p");
  p.textContent = para;
  letterBody.appendChild(p);
}

// Deterministic pseudo-random helper so organic jitter looks great & stays stable
function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

MEMORIES.forEach((mem, i) => {
  const card = document.createElement("figure");
  card.className = `polaroid${mem.type === "video" ? " is-video" : ""}`;
  card.setAttribute("role", "listitem");
  card.dataset.index = String(i);
  card.dataset.type = mem.type;

  const num = String(i + 1).padStart(2, "0");
  const isVideo = mem.type === "video";
  const shortDate = mem.dateLabel.replace(/,\s*20\d\d/, (m) => ` '${m.slice(-2)}`);
  const ariaLabel = isVideo
    ? `Play video ${num} of ${totalCount} (${mem.duration || "clip"}) from ${mem.dateLabel}`
    : `Open photo ${num} of ${totalCount} from ${mem.dateLabel}`;

  card.innerHTML = `
    <button type="button" class="polaroid-btn" aria-label="${ariaLabel}">
      <div class="polaroid-photo-wrap">
        <img src="${mem.thumb}" alt="${mem.title}" decoding="async" loading="eager" />
        ${
          isVideo
            ? `<span class="video-play-badge" aria-hidden="true">
                 <span class="video-play-circle">
                   <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>
                 </span>
               </span>
               ${mem.duration ? `<span class="video-duration" aria-hidden="true">${mem.duration}</span>` : ""}`
            : ""
        }
      </div>
      <figcaption class="polaroid-meta">
        <span class="polaroid-date">${isVideo ? "▶ " : ""}${shortDate}</span>
      </figcaption>
    </button>
  `;

  attachCardInteractions(card, i, mem);
  deck.appendChild(card);
  cardElements.push(card);
  cardPositions.push({ x: 0, y: 0, rot: 0, w: 100, h: 120, custom: false });
});

/* ============================================================================
   OPTIONAL GENTLE WEB AUDIO (OFF BY DEFAULT)
   ============================================================================ */
function ensureAudio() {
  if (!soundEnabled) return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}

function playChime(baseFreq = 523.25, duration = 0.55, delay = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(baseFreq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.05);
}

function playUnstackChord() {
  [392, 493.88, 587.33, 783.99].forEach((freq, i) => playChime(freq, 0.8, i * 0.06));
}

function playSoftPop() {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
  gain.gain.setValueAtTime(0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}

/* ============================================================================
   LAYOUT ENGINE — FITS ALL 69 PHOTOS + VIDEOS ON ONE SINGLE SCREEN
   ============================================================================ */
function getStageRect() {
  const r = stage.getBoundingClientRect();
  return { w: Math.max(300, r.width), h: Math.max(300, r.height) };
}

// Finds optimal (cols, rows) to pack N portrait-ish cards cleanly into a W x H box
function chooseBestGrid(n, w, h, targetAspect = 0.82) {
  let best = { cols: 1, rows: n, cellW: 0, cellH: 0, area: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const maxW = w / cols;
    const maxH = h / rows;
    const cardW = Math.min(maxW, maxH * targetAspect);
    const cardH = cardW / targetAspect;
    const area = cardW * cardH;
    if (area > best.area) {
      best = { cols, rows, cellW: maxW, cellH: maxH, cardW, cardH, area };
    }
  }
  return best;
}

// Generates N evenly-spaced organic points inside a SOLID filled heart
let cachedHeartPts = { key: "", pts: [] };
function getHeartPoints(n, w, h) {
  const key = `${n}|${Math.round(w)}|${Math.round(h)}`;
  if (cachedHeartPts.key === key) return cachedHeartPts.pts;

  const isInsideHeart = (nx, ny) => {
    // Classic implicit heart equation (inverted y so point faces down!)
    const x = nx * 1.24;
    const y = -ny * 1.22 + 0.12;
    const a = x * x + y * y - 1;
    return a * a * a - x * x * y * y * y <= 0;
  };

  // Pick a fine candidate grid inside the heart bounding box and scale grid density
  // until we get >= n points cleanly covering the full silhouette
  let pts = [];
  for (let density = 10; density <= 42; density++) {
    const cols = Math.round(density * 1.18);
    const rows = density;
    const cand = [];
    for (let r = 0; r < rows; r++) {
      const ny = -1 + ((r + 0.5) / rows) * 2;
      for (let c = 0; c < cols; c++) {
        const stagger = r % 2 === 1 ? 0.25 : -0.25;
        const nx = -1 + ((c + 0.5 + stagger) / cols) * 2;
        if (isInsideHeart(nx, ny)) cand.push({ nx, ny });
      }
    }
    if (cand.length >= n) {
      // Sample evenly across candidates by index spread
      if (cand.length === n) {
        pts = cand;
      } else {
        // Greedy farthest-point sampling from center out for balanced mosaic coverage
        const picked = [];
        const used = new Array(cand.length).fill(false);
        // Start with the centermost point
        let first = 0;
        let minD = Infinity;
        cand.forEach((p, idx) => {
          const d = p.nx * p.nx + (p.ny - 0.05) * (p.ny - 0.05);
          if (d < minD) { minD = d; first = idx; }
        });
        picked.push(cand[first]);
        used[first] = true;
        while (picked.length < n) {
          let bestIdx = -1;
          let bestDist = -1;
          for (let i = 0; i < cand.length; i++) {
            if (used[i]) continue;
            let nearest = Infinity;
            for (const q of picked) {
              const dx = cand[i].nx - q.nx;
              const dy = cand[i].ny - q.ny;
              const d = dx * dx + dy * dy;
              if (d < nearest) nearest = d;
            }
            if (nearest > bestDist) {
              bestDist = nearest;
              bestIdx = i;
            }
          }
          picked.push(cand[bestIdx]);
          used[bestIdx] = true;
        }
        pts = picked;
      }
      break;
    }
  }

  // Sort picked points: first 6 closest to center get the 6 videos!
  const byCenter = pts
    .map((p, i) => ({ p, dist: Math.hypot(p.nx, p.ny + 0.08) }))
    .sort((a, b) => a.dist - b.dist);

  cachedHeartPts = { key, pts: byCenter.map((x) => x.p) };
  return cachedHeartPts.pts;
}

function getZoomOrigin(x, y, w, h) {
  const ox = x < -w * 0.28 ? "left" : x > w * 0.28 ? "right" : "center";
  const oy = y < -h * 0.26 ? "top" : y > h * 0.26 ? "bottom" : "center";
  return `${ox} ${oy}`;
}

function computeAllPositions(layout, rect) {
  const w = rect.w;
  const h = rect.h;
  const usableW = Math.max(240, w - 16);
  const usableH = Math.max(240, h - 38); // leave breathing room for subtle bottom hint
  const yBias = -12;
  const out = new Array(totalCount);

  if (layout === "stacked") {
    const stackW = Math.min(250, Math.max(150, Math.min(w * 0.48, h * 0.42)));
    const stackH = stackW * 1.24;
    for (let i = 0; i < totalCount; i++) {
      const layer = (i / Math.max(1, totalCount - 1)) - 0.5;
      const isTop = i >= totalCount - 14;
      const jitterX = (seeded(i * 3.1) - 0.5) * 18;
      const jitterY = (seeded(i * 7.7) - 0.5) * 14;
      const rot = (seeded(i * 11.3) - 0.5) * (isTop ? 16 : 24);
      out[i] = {
        x: layer * 10 + jitterX,
        y: layer * -6 + jitterY - 6,
        rot,
        w: stackW,
        h: stackH,
        pad: 7,
        padBottom: 20,
        z: 10 + i,
        dim: false,
        hoverScale: 1,
      };
    }
    return out;
  }

  if (layout === "wall" || layout === "grid") {
    const isWall = layout === "wall";
    const gapFactor = isWall ? 0.94 : 0.9;
    const grid = chooseBestGrid(totalCount, usableW, usableH, 0.82);
    const cardW = grid.cardW * gapFactor;
    const cardH = grid.cardH * gapFactor;
    const pad = Math.max(2, Math.min(5, cardW * 0.045));
    const padBottom = Math.max(9, Math.min(16, cardH * 0.12));

    // Spread the 6 videos nicely into different rows/columns in Wall mode
    const placedIndices = [...Array(totalCount).keys()];
    if (isWall && videoCount > 0) {
      // Interleave videos across the wall so they shine evenly from left to right!
      const nonVids = placedIndices.filter((idx) => MEMORIES[idx].type !== "video");
      const targetSlots = videoIndices.map((_, k) =>
        Math.min(
          totalCount - 1,
          Math.floor(((k + 0.5) / videoCount) * totalCount)
        )
      );
      const arranged = new Array(totalCount);
      let vPtr = 0;
      targetSlots.forEach((slot) => {
        let s = slot;
        while (arranged[s] !== undefined) s = (s + 1) % totalCount;
        arranged[s] = videoIndices[vPtr++];
      });
      let pPtr = 0;
      for (let s = 0; s < totalCount; s++) {
        if (arranged[s] === undefined) arranged[s] = nonVids[pPtr++];
      }
      placedIndices.splice(0, totalCount, ...arranged);
    }

    const totalGridW = grid.cols * grid.cellW;
    const totalGridH = grid.rows * grid.cellH;
    const lastRowCount = totalCount - (grid.rows - 1) * grid.cols;

    for (let slot = 0; slot < totalCount; slot++) {
      const memIdx = placedIndices[slot];
      const row = Math.floor(slot / grid.cols);
      const col = slot % grid.cols;
      const isLastRow = row === grid.rows - 1 && lastRowCount < grid.cols;
      const rowOffset = isLastRow ? ((grid.cols - lastRowCount) * grid.cellW) / 2 : 0;

      let x = -totalGridW / 2 + rowOffset + col * grid.cellW + grid.cellW / 2;
      let y = -totalGridH / 2 + row * grid.cellH + grid.cellH / 2 + yBias;
      let rot = 0;
      const isVid = MEMORIES[memIdx].type === "video";
      const boost = isWall && isVid ? 1.15 : 1;

      if (isWall) {
        x += (seeded(memIdx * 5.3) - 0.5) * Math.min(16, grid.cellW * 0.22);
        y += (seeded(memIdx * 9.1) - 0.5) * Math.min(14, grid.cellH * 0.18);
        rot = (seeded(memIdx * 13.7) - 0.5) * (isVid ? 8 : 15);
      }

      const hoverScale = Math.max(1.45, Math.min(2.75, 225 / Math.max(cardW, 1)));
      out[memIdx] = {
        x,
        y,
        rot,
        w: cardW * boost,
        h: cardH * boost,
        pad,
        padBottom,
        z: isVid ? 100 + slot : 12 + slot,
        dim: false,
        hoverScale,
      };
    }
    return out;
  }

  if (layout === "heart") {
    const heartPts = getHeartPoints(totalCount, usableW, usableH);
    const scaleX = usableW * 0.44;
    const scaleY = usableH * 0.46;
    const cardW = Math.max(44, Math.min(108, Math.sqrt((usableW * usableH) / (totalCount * 2.55))));
    const cardH = cardW * 1.18;
    const pad = Math.max(2, Math.min(4.5, cardW * 0.045));
    const padBottom = Math.max(7, Math.min(14, cardH * 0.12));

    // Place the 6 videos RIGHT in the radiant center of the heart!
    const photoIndices = MEMORIES.filter((m) => m.type !== "video").map((m) => m.index);
    const order = [...videoIndices, ...photoIndices];

    for (let k = 0; k < totalCount; k++) {
      const memIdx = order[k];
      const pt = heartPts[k] || { nx: 0, ny: 0 };
      const isVid = MEMORIES[memIdx].type === "video";
      const boost = isVid ? 1.24 : 1;
      const x = pt.nx * scaleX;
      const y = pt.ny * scaleY + yBias;
      const rot = (seeded(memIdx * 11.7) - 0.5) * (isVid ? 7 : 13);
      const hoverScale = Math.max(1.5, Math.min(2.85, 225 / Math.max(cardW, 1)));

      out[memIdx] = {
        x,
        y,
        rot,
        w: cardW * boost,
        h: cardH * boost,
        pad,
        padBottom,
        z: isVid ? 110 + k : 14 + k,
        dim: false,
        hoverScale,
      };
    }
    return out;
  }

  if (layout === "reels") {
    // Showcase ALL 6 VIDEOS huge in the center while ALL 63 PHOTOS frame the screen border!
    const isNarrow = w < 640;
    const vCols = isNarrow ? 2 : 3;
    const vRows = Math.ceil(videoCount / vCols);
    const framePad = isNarrow ? 44 : 84;
    const centerW = Math.max(200, usableW - framePad * 2.15);
    const centerH = Math.max(180, usableH - framePad * 1.9);
    const vGap = isNarrow ? 10 : 18;
    const slotW = (centerW - vGap * (vCols - 1)) / vCols;
    const slotH = (centerH - vGap * (vRows - 1)) / vRows;

    videoIndices.forEach((memIdx, k) => {
      const mem = MEMORIES[memIdx];
      const r = Math.floor(k / vCols);
      const c = k % vCols;
      const aspect = Math.max(0.56, Math.min(1.65, mem.aspect || 0.6));
      let vw = Math.min(slotW, slotH * aspect);
      let vh = vw / aspect;
      if (vh > slotH) {
        vh = slotH;
        vw = vh * aspect;
      }
      // Keep minimum visual presence even for wide landscape m60
      vw = Math.max(vw, Math.min(slotW * 0.96, 118));
      vh = Math.max(vh, Math.min(slotH * 0.94, 128));

      const x = -centerW / 2 + c * (slotW + vGap) + slotW / 2;
      const y = -centerH / 2 + r * (slotH + vGap) + slotH / 2 + yBias;
      out[memIdx] = {
        x,
        y,
        rot: (seeded(memIdx * 4.7) - 0.5) * 4,
        w: vw,
        h: vh,
        pad: 5,
        padBottom: 17,
        z: 140 + k,
        dim: false,
        hoverScale: 1.08,
      };
    });

    // Arrange all 63 photos seamlessly around the rectangular perimeter frame
    const photoIndices = MEMORIES.filter((m) => m.type !== "video").map((m) => m.index);
    const pCount = photoIndices.length;
    const rx = usableW / 2 - (isNarrow ? 24 : 38);
    const ry = usableH / 2 - (isNarrow ? 26 : 38);
    const pW = isNarrow ? 42 : 66;
    const pH = pW * 1.18;
    const perimeter = 2 * (2 * rx + 2 * ry);

    photoIndices.forEach((memIdx, k) => {
      let d = (k / pCount) * perimeter;
      let x = 0;
      let y = 0;
      if (d < 2 * rx) {
        x = -rx + d;
        y = -ry;
      } else if ((d -= 2 * rx) < 2 * ry) {
        x = rx;
        y = -ry + d;
      } else if ((d -= 2 * ry) < 2 * rx) {
        x = rx - d;
        y = ry;
      } else {
        d -= 2 * rx;
        x = -rx;
        y = ry - d;
      }
      out[memIdx] = {
        x,
        y: y + yBias,
        rot: (seeded(memIdx * 17.3) - 0.5) * 18,
        w: pW,
        h: pH,
        pad: 2.5,
        padBottom: 8,
        z: 12 + k,
        dim: true,
        hoverScale: 2.6,
      };
    });
    return out;
  }

  return out;
}

function applyLayout(layoutName = activeLayout, options = {}) {
  const { resetCustom = true, burst = false } = options;
  const rect = getStageRect();
  const mode = isStacked ? "stacked" : layoutName;
  stage.dataset.mode = mode;

  layoutButtons.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(!isStacked && btn.dataset.layout === layoutName));
  });

  toggleStackLabel.textContent = isStacked ? "Unstack" : "Restack";

  if (isStacked) {
    heroSubtitle.textContent = `${photoCount} photos & ${videoCount} videos — tap the wax seal to unstack our story onto one screen.`;
    stageHint.textContent = `All ${totalCount} memories bundled together — tap the seal to unstack them all`;
  } else if (layoutName === "wall") {
    heroSubtitle.textContent = `All ${photoCount} photos & ${videoCount} gold-framed videos on one screen — hover to zoom, click to view/play.`;
    stageHint.textContent = "Hover any photo or video to zoom · Click to play · Drag anywhere";
  } else if (layoutName === "heart") {
    heroSubtitle.textContent = `A heart made of all ${totalCount} memories — with our ${videoCount} videos right at the center.`;
    stageHint.textContent = "Hover to peek closely · Gold-rimmed cards are playable videos";
  } else if (layoutName === "reels") {
    heroSubtitle.textContent = `All ${videoCount} videos front & center, framed by all ${photoCount} photos on one screen.`;
    stageHint.textContent = "Hover a video to preview live · Click for full sound & controls";
  } else {
    heroSubtitle.textContent = `Every single photo & video (${totalCount} total) in a one-screen contact sheet.`;
    stageHint.textContent = "Hover to zoom · Click any tile to open full-screen";
  }

  const targets = computeAllPositions(mode, rect);

  cardElements.forEach((card, i) => {
    const t = targets[i];
    if (!t) return;
    if (resetCustom || !cardPositions[i].custom) {
      cardPositions[i] = { x: t.x, y: t.y, rot: t.rot, custom: false };
    }
    const pos = cardPositions[i];
    card.classList.toggle("is-hoverable", !isStacked);
    card.classList.toggle("is-dimmed", Boolean(t.dim));

    const btn = card.querySelector(".polaroid-btn");
    if (btn) btn.tabIndex = isStacked && i < totalCount - 1 ? -1 : 0;

    card.style.setProperty("--card-w", `${t.w.toFixed(1)}px`);
    card.style.setProperty("--card-h", `${t.h.toFixed(1)}px`);
    card.style.setProperty("--card-pad", `${t.pad}px`);
    card.style.setProperty("--card-pad-bottom", `${t.padBottom}px`);
    card.style.setProperty("--hover-scale", String(t.hoverScale));
    card.style.setProperty("--zoom-origin", getZoomOrigin(pos.x, pos.y, rect.w, rect.h));

    // Stagger delay fast so all 69 cards cascade smoothly within ~0.75s
    const delayMs = isStacked ? (totalCount - i) * 6 : i * 10;
    card.style.setProperty("--delay", `${delayMs}ms`);
    card.style.translate = `calc(-50% + ${pos.x.toFixed(1)}px) calc(-50% + ${pos.y.toFixed(1)}px)`;
    card.style.rotate = `${pos.rot.toFixed(1)}deg`;
    card.style.zIndex = String(t.z);
  });

  drawHeartOutline(rect);

  if (burst) launchSalvo(prefersReducedMotion.matches ? 2 : 5);
}

function drawHeartOutline(rect) {
  if (isStacked || activeLayout !== "heart") {
    threadsSvg.innerHTML = "";
    return;
  }
  const cx = rect.w / 2;
  const cy = rect.h / 2 - 12;
  const rx = Math.max(120, rect.w - 16) * 0.44;
  const ry = Math.max(120, rect.h - 38) * 0.46;
  threadsSvg.setAttribute("viewBox", `0 0 ${Math.max(1, rect.w)} ${Math.max(1, rect.h)}`);

  const pts = [];
  for (let i = 0; i <= 72; i++) {
    const t = (i / 72) * Math.PI * 2;
    const xImp = 16 * Math.pow(Math.sin(t), 3) / 14.0;
    const yImp = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 14.2;
    const nx = xImp / 1.24;
    const ny = (-yImp + 0.12) / 1.22;
    const x = cx + nx * rx;
    const y = cy + ny * ry;
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  threadsSvg.innerHTML = `<path d="${pts.join(" ")} Z" fill="rgba(243,167,186,0.06)" stroke="rgba(245,211,142,0.34)" stroke-width="1.5" stroke-dasharray="5 7"/>`;
}

/* ============================================================================
   INTERACTIONS: UNSTACK, HOVER VIDEO PREVIEW, DRAG & DROP
   ============================================================================ */
function unstack(layout = activeLayout) {
  isStacked = false;
  activeLayout = layout;
  applyLayout(layout, { resetCustom: true, burst: true });
  playUnstackChord();
}

function restack() {
  isStacked = true;
  applyLayout("stacked", { resetCustom: true, burst: false });
  playChime(392, 0.45);
}

sealBtn.addEventListener("click", () => unstack(activeLayout));
toggleStackBtn.addEventListener("click", () => (isStacked ? unstack(activeLayout) : restack()));

layoutButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const chosen = btn.dataset.layout;
    if (!chosen) return;
    if (isStacked) {
      unstack(chosen);
    } else {
      activeLayout = chosen;
      applyLayout(chosen, { resetCustom: true, burst: chosen === "heart" || chosen === "reels" });
      playChime(chosen === "heart" ? 659.25 : 523.25, 0.4);
    }
  });
});

function attachCardInteractions(card, index, mem) {
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let originX = 0;
  let originY = 0;
  let moved = false;
  let captured = false;
  let previewEl = null;

  // Live muted looping video preview ONLY while hovering a video card
  if (mem.type === "video") {
    const wrap = card.querySelector(".polaroid-photo-wrap");
    card.addEventListener("pointerenter", (e) => {
      if (isStacked || e.pointerType === "touch" || prefersReducedMotion.matches) return;
      if (previewEl) return;
      previewEl = document.createElement("video");
      previewEl.className = "preview-video";
      previewEl.src = mem.src;
      previewEl.muted = true;
      previewEl.loop = true;
      previewEl.playsInline = true;
      previewEl.preload = "metadata";
      wrap.appendChild(previewEl);
      previewEl.play().then(() => card.classList.add("is-previewing")).catch(() => {});
    });
    card.addEventListener("pointerleave", () => {
      card.classList.remove("is-previewing");
      if (previewEl) {
        previewEl.pause();
        previewEl.removeAttribute("src");
        previewEl.load();
        previewEl.remove();
        previewEl = null;
      }
    });
  }

  card.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    originX = cardPositions[index].x;
    originY = cardPositions[index].y;
    moved = false;
    captured = false;
  });

  card.addEventListener("pointermove", (e) => {
    if (pointerId !== e.pointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!moved && Math.hypot(dx, dy) < 7) return;

    if (!captured) {
      card.setPointerCapture(pointerId);
      captured = true;
    }

    if (isStacked) {
      isStacked = false;
      applyLayout(activeLayout, { resetCustom: true, burst: true });
      playUnstackChord();
      originX = cardPositions[index].x;
      originY = cardPositions[index].y;
      startX = e.clientX;
      startY = e.clientY;
    }

    moved = true;
    card.classList.add("is-dragging");
    highestZ += 1;
    card.style.zIndex = String(highestZ);

    const rect = getStageRect();
    const nx = Math.max(-rect.w / 2 + 24, Math.min(rect.w / 2 - 24, originX + (e.clientX - startX)));
    const ny = Math.max(-rect.h / 2 + 24, Math.min(rect.h / 2 - 24, originY + (e.clientY - startY)));
    const tilt = Math.max(-14, Math.min(14, (e.clientX - startX) * 0.04));

    cardPositions[index] = { x: nx, y: ny, rot: tilt, custom: true };
    card.style.setProperty("--delay", "0ms");
    card.style.setProperty("--zoom-origin", getZoomOrigin(nx, ny, rect.w, rect.h));
    card.style.translate = `calc(-50% + ${nx.toFixed(1)}px) calc(-50% + ${ny.toFixed(1)}px)`;
    card.style.rotate = `${tilt.toFixed(1)}deg`;
  });

  const endDrag = (e) => {
    if (pointerId !== e.pointerId) return;
    card.classList.remove("is-dragging");
    if (captured && card.hasPointerCapture(pointerId)) card.releasePointerCapture(pointerId);
    pointerId = null;
    captured = false;
    if (moved) {
      card.dataset.justDragged = "1";
      requestAnimationFrame(() => setTimeout(() => delete card.dataset.justDragged, 60));
    }
  };

  card.addEventListener("pointerup", endDrag);
  card.addEventListener("pointercancel", endDrag);

  const btn = card.querySelector(".polaroid-btn");
  btn.addEventListener("click", () => {
    if (card.dataset.justDragged) return;
    if (isStacked) {
      unstack(activeLayout);
      return;
    }
    openPhotoModal(index);
  });
}

/* ============================================================================
   KEEPSAKE PHOTO & VIDEO LIGHTBOX
   ============================================================================ */
function stopModalVideo() {
  photoDialogVideo.pause();
  photoDialogVideo.removeAttribute("src");
  photoDialogVideo.load();
}

function renderPhotoModal(index) {
  activeModalIndex = (index + totalCount) % totalCount;
  const mem = MEMORIES[activeModalIndex];
  const isVideo = mem.type === "video";

  photoModalFrame.classList.toggle("is-video-frame", isVideo);
  if (isVideo) {
    photoDialogImg.hidden = true;
    photoDialogImg.removeAttribute("src");
    photoDialogVideo.hidden = false;
    photoDialogVideo.poster = mem.thumb;
    photoDialogVideo.src = mem.src;
    photoDialogVideo.play().catch(() => {});
  } else {
    stopModalVideo();
    photoDialogVideo.hidden = true;
    photoDialogImg.hidden = false;
    photoDialogImg.src = mem.src;
    photoDialogImg.alt = mem.title;
  }

  photoDialogIndex.textContent = `${String(activeModalIndex + 1).padStart(2, "0")} / ${String(totalCount).padStart(2, "0")}`;
  photoDialogKind.textContent = isVideo ? `Video · ${mem.duration || "clip"}` : "Photo";
  photoDialogDate.textContent = mem.dateLabel;
  photoDialogTitle.textContent = mem.title;
  photoDialogNote.textContent = mem.note;
}

function openPhotoModal(index) {
  renderPhotoModal(index);
  photoDialog.showModal();
  playChime(587.33, 0.4);
}

photoCloseBtn.addEventListener("click", () => photoDialog.close());
photoDialog.addEventListener("close", stopModalVideo);
photoPrevBtn.addEventListener("click", () => renderPhotoModal(activeModalIndex - 1));
photoNextBtn.addEventListener("click", () => renderPhotoModal(activeModalIndex + 1));
photoNextVideoBtn.addEventListener("click", () => {
  if (!videoIndices.length) return;
  const next = videoIndices.find((idx) => idx > activeModalIndex) ?? videoIndices[0];
  renderPhotoModal(next);
});

photoDialog.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") renderPhotoModal(activeModalIndex - 1);
  if (e.key === "ArrowRight") renderPhotoModal(activeModalIndex + 1);
});

if (!("commandForElement" in HTMLButtonElement.prototype)) {
  letterBtn.addEventListener("click", () => letterDialog.showModal());
}
letterCloseBtn.addEventListener("click", () => letterDialog.close());
letterCelebrateBtn.addEventListener("click", () => {
  letterDialog.close();
  if (isStacked) unstack(activeLayout);
  launchSalvo(prefersReducedMotion.matches ? 3 : 8);
});

// Light-dismiss fallback for browsers without <dialog closedby="any">
if (!("closedBy" in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (e) => { pressedOutside = outside(e, dialog); });
    dialog.addEventListener("pointerup", (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }
}

/* ============================================================================
   COUNTDOWN TO MIDNIGHT 2027
   ============================================================================ */
function updateCountdown() {
  const now = new Date();
  const diff = CONFIG.targetDate.getTime() - now.getTime();
  if (diff <= 0) {
    countdownPill.classList.add("is-celebrating");
    countdownLabel.textContent = "Welcome to";
    countdownTime.textContent = `${CONFIG.targetYear} — Happy New Year!`;
    if (!midnightCelebrated) {
      midnightCelebrated = true;
      launchSalvo(prefersReducedMotion.matches ? 3 : 10);
      playUnstackChord();
    }
    return;
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  countdownLabel.textContent = "Midnight in";
  countdownTime.textContent =
    days > 0
      ? `${days}d : ${pad(hours)}h : ${pad(mins)}m : ${pad(secs)}s`
      : `${pad(hours)}h : ${pad(mins)}m : ${pad(secs)}s`;
}

updateCountdown();
setInterval(updateCountdown, 1000);

/* ============================================================================
   AMBIENT STARFIELD & SOFT-BLOOM FIREWORKS CANVAS
   ============================================================================ */
const canvas = document.getElementById("sky-canvas");
const ctx = canvas.getContext("2d");
let vw = 0;
let vh = 0;
let dpr = 1;
const stars = [];
const particles = [];
const fireworksColors = ["#f5d38e", "#ffe8bd", "#f3a7ba", "#f9cbd8", "#d8b8ff", "#fff8ee"];

function resizeCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  vw = window.innerWidth;
  vh = window.innerHeight;
  canvas.width = Math.floor(vw * dpr);
  canvas.height = Math.floor(vh * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  stars.length = 0;
  const count = Math.min(130, Math.floor((vw * vh) / 9500));
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * vw,
      y: Math.random() * vh,
      r: 0.6 + Math.random() * 1.4,
      baseAlpha: 0.18 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.1,
    });
  }
}

function spawnBurst(x, y) {
  const count = prefersReducedMotion.matches ? 20 : 46;
  const color = fireworksColors[Math.floor(Math.random() * fireworksColors.length)];
  const accent = fireworksColors[Math.floor(Math.random() * fireworksColors.length)];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
    const speed = 1.4 + Math.random() * 3.5;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.4,
      alpha: 1,
      decay: 0.011 + Math.random() * 0.012,
      radius: 1.5 + Math.random() * 2,
      color: i % 3 === 0 ? accent : color,
    });
  }
  playSoftPop();
}

function launchSalvo(count = 4) {
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      spawnBurst(vw * (0.14 + Math.random() * 0.72), vh * (0.12 + Math.random() * 0.42));
    }, i * 240);
  }
}

let lastAutoBurst = 0;
function renderSky(ts) {
  ctx.clearRect(0, 0, vw, vh);
  const t = ts * 0.001;
  for (const s of stars) {
    const alpha = skyPaused ? s.baseAlpha : s.baseAlpha * (0.68 + 0.32 * Math.sin(t * s.speed + s.phase));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#fff7e8";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!skyPaused && !prefersReducedMotion.matches && ts - lastAutoBurst > 3800) {
    lastAutoBurst = ts;
    spawnBurst(vw * (0.12 + Math.random() * 0.76), vh * (0.1 + Math.random() * 0.35));
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    if (!skyPaused) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      p.vx *= 0.985;
      p.alpha -= p.decay;
    }
    if (p.alpha <= 0.02) {
      particles.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  requestAnimationFrame(renderSky);
}

fireworksBtn.addEventListener("click", () => {
  if (skyPaused) {
    skyPaused = false;
    syncPauseButton();
  }
  launchSalvo(4);
});

function syncPauseButton() {
  pauseSkyLabel.textContent = skyPaused ? "Play sky" : "Pause sky";
  pauseSkyBtn.setAttribute("aria-label", skyPaused ? "Play sky animation" : "Pause sky animation");
  pauseSkyBtn.title = skyPaused ? "Play sky animation" : "Pause sky animation";
  pauseSkyIcon.innerHTML = skyPaused
    ? `<polygon points="8 6 19 12 8 18 8 6" fill="currentColor" stroke="none" />`
    : `<path d="M9 6v12M15 6v12" />`;
}

pauseSkyBtn.addEventListener("click", () => {
  skyPaused = !skyPaused;
  syncPauseButton();
});

soundBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundLabel.textContent = soundEnabled ? "Sound on" : "Sound off";
  soundBtn.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
  soundBtn.title = soundEnabled ? "Sound on" : "Sound off";
  soundIcon.innerHTML = soundEnabled
    ? `<path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9.5 9.5 0 0 1 0 14" />`
    : `<path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d="m22 9-6 6M16 9l6 6" />`;
  if (soundEnabled) playChime(659.25, 0.36);
});

let resizeTimer = null;
window.addEventListener("resize", () => {
  resizeCanvas();
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    applyLayout(isStacked ? "stacked" : activeLayout, { resetCustom: true });
  }, 80);
});

syncPauseButton();
resizeCanvas();
applyLayout("stacked", { resetCustom: true });
requestAnimationFrame(renderSky);
