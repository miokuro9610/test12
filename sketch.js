// Crayon A — 安全版（マスクなし）
const SIZE = 1080;
const CX = SIZE * 0.5;
const CY = SIZE * 0.5 + 36;

const WALK_PER_FRAME = 20;
const MAX_STEPS = 26000;
const PAUSE_FRAMES = 60;
const CRAYON_LAYERS = 4;

const BANDS = [
  { x1: 228, y1: 918, x2: CX, y2: 128, halfW: 58 },
  { x1: CX, y1: 128, x2: 852, y2: 918, halfW: 58 },
  { x1: 268, y1: 600, x2: 812, y2: 600, halfW: 56 },
];

// 中央空洞（調整しやすい定数）
const HOLE_TOP = { x: 540, y: 300 };
const HOLE_LEFT = { x: 430, y: 620 };
const HOLE_RIGHT = { x: 650, y: 620 };
const BG = [0, 0, 255];

let cnv;
let crayonG;
let stepCount = 0;
let phase = "draw";
let pauseTimer = 0;

let bandI = 0;
let t = 0.5;
let off = 0;
let vt = 0;
let vo = 0;
let px, py;
let strokeLen = 0;
let penDown = false;

function setup() {
  cnv = createCanvas(SIZE, SIZE);
  frameRate(30);
  pixelDensity(1);
  crayonG = createGraphics(SIZE, SIZE);
  crayonG.pixelDensity(1);
  resetAll();
}

function draw() {
  background(BG[0], BG[1], BG[2]);

  if (phase === "draw") {
    for (let i = 0; i < WALK_PER_FRAME; i++) {
      scribbleStep();
      stepCount++;
      if (stepCount >= MAX_STEPS) {
        phase = "pause";
        pauseTimer = 0;
        break;
      }
    }
  } else if (phase === "pause") {
    pauseTimer++;
    if (pauseTimer >= PAUSE_FRAMES) resetAll();
  }

  image(crayonG, 0, 0);
  drawCaption();
}

function drawCaption() {
  push();
  fill(255, 230, 60);
  noStroke();
  textAlign(CENTER, BOTTOM);
  textFont("monospace");
  textStyle(NORMAL);
  textSize(32);
  text("A drawn with crayon-like strokes", SIZE * 0.5, 1020);
  pop();
}

function resetAll() {
  crayonG.clear();
  stepCount = 0;
  phase = "draw";
  pauseTimer = 0;
  startStroke();
}

function sign(px, py, x1, y1, x2, y2) {
  return (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2);
}

function isInsideHole(x, y) {
  const d1 = sign(x, y, HOLE_TOP.x, HOLE_TOP.y, HOLE_LEFT.x, HOLE_LEFT.y);
  const d2 = sign(x, y, HOLE_LEFT.x, HOLE_LEFT.y, HOLE_RIGHT.x, HOLE_RIGHT.y);
  const d3 = sign(x, y, HOLE_RIGHT.x, HOLE_RIGHT.y, HOLE_TOP.x, HOLE_TOP.y);
  const neg = d1 < 0 && d2 < 0 && d3 < 0;
  const pos = d1 > 0 && d2 > 0 && d3 > 0;
  return neg || pos;
}

function segmentCrossesHole(x1, y1, x2, y2) {
  const steps = max(2, floor(dist(x1, y1, x2, y2) / 3));
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    if (isInsideHole(lerp(x1, x2, u), lerp(y1, y2, u))) return true;
  }
  return false;
}

function bandPoint(band, tt, offset) {
  const ang = atan2(band.y2 - band.y1, band.x2 - band.x1);
  const cx = lerp(band.x1, band.x2, tt);
  const cy = lerp(band.y1, band.y2, tt);
  const clamped = constrain(offset, -band.halfW, band.halfW);
  return {
    x: cx - sin(ang) * clamped,
    y: cy + cos(ang) * clamped,
  };
}

function pickRandomVelocity() {
  const mode = floor(random(7));
  const band = BANDS[bandI];
  const sign = random() < 0.5 ? -1 : 1;

  switch (mode) {
    case 0:
      vt = random(0.005, 0.014) * sign;
      vo = random(-2, 2);
      break;
    case 1:
      vt = random(-0.004, 0.004);
      vo = random(5, 11) * sign;
      break;
    case 2:
      vt = random(0.004, 0.011) * sign;
      vo = random(4, 9) * (random() < 0.5 ? -1 : 1);
      break;
    case 3:
      vt = random(0.006, 0.013) * -sign;
      vo = random(4, 10) * sign;
      break;
    case 4:
      vt = random(0.003, 0.008) * sign;
      vo = sin(stepCount * 0.18) * band.halfW * 0.12;
      break;
    default:
      vt = random(-0.01, 0.01);
      vo = random(-8, 8);
      break;
  }
}

function startStroke() {
  bandI = floor(random(BANDS.length));
  t = random(0.12, 0.88);
  off = random(-BANDS[bandI].halfW * 0.75, BANDS[bandI].halfW * 0.75);
  pickRandomVelocity();
  const p = bandPoint(BANDS[bandI], t, off);
  px = p.x;
  py = p.y;
  strokeLen = 0;
  penDown = false;
}

function scribbleStep() {
  if (random() < 0.06) {
    bandI = floor(random(BANDS.length));
    pickRandomVelocity();
  }

  if (random() < 0.14) {
    pickRandomVelocity();
  }

  const band = BANDS[bandI];

  vt += (noise(stepCount * 0.03, bandI) - 0.5) * 0.004;
  vo += (noise(stepCount * 0.03 + 40, bandI + 2) - 0.5) * 2.2;

  if (random() < 0.08) {
    vo += random(-6, 6);
  }

  t += vt;
  off += vo;

  if (t < 0.04) {
    t = 0.04;
    vt = abs(vt) * random(0.6, 1.1);
    if (random() < 0.4) pickRandomVelocity();
  } else if (t > 0.96) {
    t = 0.96;
    vt = -abs(vt) * random(0.6, 1.1);
    if (random() < 0.4) pickRandomVelocity();
  }

  if (off < -band.halfW * 0.92) {
    off = -band.halfW * 0.92;
    vo = abs(vo) * random(0.5, 1);
  } else if (off > band.halfW * 0.92) {
    off = band.halfW * 0.92;
    vo = -abs(vo) * random(0.5, 1);
  }

  const nOff = (noise(stepCount * 0.05, bandI * 0.7) - 0.5) * 8;
  const p = bandPoint(band, t, off + nOff);
  const nx = p.x + (noise(stepCount * 0.12) - 0.5) * 3.5;
  const ny = p.y + (noise(stepCount * 0.12 + 80) - 0.5) * 3.5;

  advanceCrayon(nx, ny);
  strokeLen++;

  if (strokeLen > random(100, 240) && random() < 0.35) {
    startStroke();
  }
}

function advanceCrayon(nx, ny) {
  if (isInsideHole(nx, ny)) {
    penDown = false;
    px = nx;
    py = ny;
    return;
  }

  if (!penDown) {
    px = nx;
    py = ny;
    penDown = true;
    return;
  }

  if (isInsideHole(px, py) || segmentCrossesHole(px, py, nx, ny)) {
    penDown = false;
    px = nx;
    py = ny;
    return;
  }

  drawCrayonLine(px, py, nx, ny);
  if (random() < 0.22) sprinkleGrain(nx, ny);
  px = nx;
  py = ny;
}

function drawCrayonLine(x1, y1, x2, y2) {
  for (let L = 0; L < CRAYON_LAYERS; L++) {
    const ox = random(-2.5, 2.5);
    const oy = random(-2.5, 2.5);
    const a = random(55, 130);
    const w = random(8, 18) - L * 1.2;

    crayonG.push();
    crayonG.translate(ox, oy);
    crayonG.stroke(255, random(240, 255), random(228, 248), a);
    crayonG.strokeWeight(max(6, w));
    crayonG.strokeCap(ROUND);
    crayonG.line(x1, y1, x2, y2);
    crayonG.pop();
  }
}

function sprinkleGrain(x, y) {
  if (isInsideHole(x, y)) return;
  crayonG.noStroke();
  const n = floor(random(1, 4));
  for (let i = 0; i < n; i++) {
    const gx = x + random(-7, 7);
    const gy = y + random(-7, 7);
    if (isInsideHole(gx, gy)) continue;
    crayonG.fill(255, random(245, 255), random(235, 250), random(40, 90));
    crayonG.circle(gx, gy, random(1, 3.5));
  }
}
