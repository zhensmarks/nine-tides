// The sea behind the table: four slow sine bands, no images, one canvas.

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const BANDS = [
  { amp: 26, len: 0.0042, speed: 0.00022, y: 0.58, fill: 'rgba(20, 44, 60, 0.55)', crest: 'rgba(126, 176, 198, 0.10)' },
  { amp: 18, len: 0.0061, speed: -0.00016, y: 0.68, fill: 'rgba(15, 35, 49, 0.62)', crest: 'rgba(126, 176, 198, 0.08)' },
  { amp: 12, len: 0.0093, speed: 0.00031, y: 0.79, fill: 'rgba(10, 26, 37, 0.72)', crest: 'rgba(216, 178, 94, 0.07)' },
  { amp: 8, len: 0.0141, speed: -0.00024, y: 0.9, fill: 'rgba(6, 18, 27, 0.85)', crest: 'rgba(216, 178, 94, 0.05)' },
];

let running = true;

function draw(time) {
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#070d16');
  sky.addColorStop(0.45, '#0b1a26');
  sky.addColorStop(1, '#050b12');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const lamp = ctx.createRadialGradient(width * 0.5, height * 0.22, 10, width * 0.5, height * 0.3, height * 0.62);
  lamp.addColorStop(0, 'rgba(216, 178, 94, 0.14)');
  lamp.addColorStop(1, 'rgba(216, 178, 94, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, width, height);

  for (const band of BANDS) {
    const base = height * band.y;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 6) {
      const wave = Math.sin(x * band.len + time * band.speed * 1000) * band.amp;
      const swell = Math.sin(x * band.len * 2.3 - time * band.speed * 700) * band.amp * 0.28;
      ctx.lineTo(x, base + wave + swell);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fillStyle = band.fill;
    ctx.fill();

    ctx.beginPath();
    for (let x = 0; x <= width; x += 6) {
      const wave = Math.sin(x * band.len + time * band.speed * 1000) * band.amp;
      const swell = Math.sin(x * band.len * 2.3 - time * band.speed * 700) * band.amp * 0.28;
      if (x === 0) ctx.moveTo(x, base + wave + swell);
      else ctx.lineTo(x, base + wave + swell);
    }
    ctx.strokeStyle = band.crest;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (running) requestAnimationFrame(draw);
}

export function startSea() {
  running = true;
  requestAnimationFrame(draw);
}

export function freezeSea(at = 0) {
  running = false;
  draw(at);
}

/** Screenshot runs want a still frame; the game itself wants motion. */
export function setSeaMotion(on) {
  running = on;
  if (on) requestAnimationFrame(draw);
  else draw(1234);
}
