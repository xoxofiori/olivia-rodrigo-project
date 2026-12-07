// Olivia Rodrigo – Visual Culture Project
// Plain JavaScript, no frameworks. Places the star cut-outs and paints
// the meadow of grass and flowers.

// Small seeded random generator so the scene looks the same on every load.
function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/* ---------- Holographic stars ---------- */
// Each star is a cut-out from the reference photo.
// [image number, left %, top %, size (% of scene height), rotation deg]
const STARS = [
  [1, 8, 7, 7, -6],    [2, 4, 21, 6, 10],    [3, 12, 31, 6.5, -4],
  [4, 33, 6, 7, 4],    [5, 48, 4, 6, -10],   [6, 64, 5, 7.5, 6],
  [7, 88, 13, 7, -4],  [8, 86, 33, 6, 12],   [9, 76, 9, 6.5, -8],
  [10, 23, 30, 6.5, 6], [11, 79, 24, 7, -12], [12, 95, 26, 6.5, 8],
];

function buildStars() {
  const box = document.querySelector(".stars");
  if (!box) return;
  for (const [n, x, y, size, rot] of STARS) {
    const img = document.createElement("img");
    img.className = "star";
    img.src = `images/star-${String(n).padStart(2, "0")}.png`;
    img.alt = "";
    img.style.setProperty("--x", `${x}%`);
    img.style.setProperty("--y", `${y}%`);
    img.style.setProperty("--s", `${size}%`);
    img.style.setProperty("--r", `${rot}deg`);
    box.appendChild(img);
  }
}

/* ---------- Meadow ---------- */
// Paints grass and flowers into a canvas. Used twice: the full meadow, and a
// sparse strip in front of the mannequins so their bases sit in the flowers.
//   base:    paint solid ground under the grass
//   near:    0 = depth runs far→near across the canvas, 1 = everything is close up
//   density: multiplier for how many blades/flowers
function paintMeadow(selector = ".meadow", { seed = 42, base: withBase = true, near = 0, density = 1, size = 1 } = {}) {
  const canvas = document.querySelector(selector);
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const rand = seeded(seed);
  const top = h * (withBase ? 0.12 : 0.35);  // first row of roots (grass tips reach above it)
  const unit = canvas.parentElement.clientWidth / 1440;  // sizes follow the window width

  // soil / dense grass base. It starts at the first row of roots; the grass
  // tips drawn above it break up the edge so there's no hard line.
  if (withBase) {
    const base = ctx.createLinearGradient(0, top, 0, h);
    base.addColorStop(0, "#1e2b15");
    base.addColorStop(0.4, "#2b3d1b");
    base.addColorStop(1, "#3a5223");
    ctx.fillStyle = base;
    ctx.fillRect(0, top, w, h - top);
  }

  // collect grass blades and flowers, then draw back to front
  const items = [];
  const blades = Math.round((w * h) / 22 * density);
  for (let i = 0; i < blades; i++) {
    items.push({ type: "blade", x: rand() * w, y: top + Math.pow(rand(), 0.85) * (h - top), r: rand() });
  }
  const flowers = Math.round((w * h) / 420 * density);
  for (let i = 0; i < flowers; i++) {
    items.push({ type: "flower", x: rand() * w, y: top + Math.pow(rand(), 0.9) * (h - top), r: rand() });
  }
  items.sort((a, b) => a.y - b.y);

  const petalColors = ["#f9c9d6", "#f4a6bd", "#ec86a4", "#fde6ec", "#ffffff", "#e46b93", "#f7b8c9"];

  for (const it of items) {
    const t = near + (1 - near) * (it.y - top) / (h - top);   // 0 = far, 1 = near
    const scale = (0.45 + 1.55 * Math.pow(t, 1.5)) * unit * size;

    if (it.type === "blade") {
      const len = (8 + it.r * 16) * scale * 1.6;
      const wid = (0.6 + it.r * 0.9) * scale;
      const lean = (rand() - 0.45) * 0.7;
      const hue = 78 + rand() * 22;
      const light = 10 + 24 * t + rand() * 12;
      ctx.fillStyle = `hsl(${hue}, ${32 + rand() * 25}%, ${light}%)`;
      ctx.beginPath();
      ctx.moveTo(it.x - wid, it.y);
      ctx.quadraticCurveTo(it.x + lean * len * 0.3, it.y - len * 0.6, it.x + lean * len, it.y - len);
      ctx.quadraticCurveTo(it.x + lean * len * 0.3 + wid * 0.5, it.y - len * 0.55, it.x + wid, it.y);
      ctx.fill();
      continue;
    }

    // cosmos-style flower on a thin stem
    const r = (3.2 + it.r * 2.8) * scale * 1.9;
    const stem = r * (1.6 + rand() * 1.6);
    const cx = it.x + (rand() - 0.5) * r;
    const cy = it.y - stem;

    ctx.strokeStyle = `hsl(95, 35%, ${14 + 18 * t}%)`;
    ctx.lineWidth = Math.max(0.5, 0.35 * scale);
    ctx.beginPath();
    ctx.moveTo(it.x, it.y);
    ctx.quadraticCurveTo(it.x, it.y - stem * 0.5, cx, cy);
    ctx.stroke();

    if (t < 0.12) ctx.filter = "blur(0.6px)";

    const color = petalColors[Math.floor(rand() * petalColors.length)];
    const tilt = 0.45 + rand() * 0.45;          // seen from slightly above
    const spin = rand() * Math.PI;
    const petals = 8;
    const shade = 0.25 + 0.75 * Math.pow(t, 0.8); // far flowers sit in shadow

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, tilt);
    ctx.rotate(spin);
    const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    grad.addColorStop(0, "#b8406a");
    grad.addColorStop(0.35, color);
    grad.addColorStop(1, color);
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.55 + 0.45 * shade;
    for (let p = 0; p < petals; p++) {
      ctx.rotate((Math.PI * 2) / petals);
      ctx.beginPath();
      ctx.ellipse(r * 0.52, 0, r * 0.5, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#e7c34a";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // darken far flowers so they recede into the night
    if (shade < 0.95) {
      ctx.fillStyle = `rgba(8, 12, 6, ${(1 - shade) * 0.55})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.05, r * tilt * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.filter = "none";
  }

  if (!withBase) return;

  // night falloff: the back of the field is darker than the front
  // (source-atop: only darken what's already painted, never the stage behind)
  const fall = ctx.createLinearGradient(0, 0, 0, h);
  fall.addColorStop(0, "rgba(4,6,3,0.22)");
  fall.addColorStop(0.45, "rgba(4,6,3,0.1)");
  fall.addColorStop(1, "rgba(4,6,3,0)");
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = fall;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
}

/* ---------- Start ---------- */
function paintAll() {
  paintMeadow();
  // flowers in front of the mannequin bases and the guitar
  paintMeadow(".meadow-front", { seed: 7, base: false, near: 0.55, density: 0.35 });
  // short grass over the bottom edges of the album covers
  paintMeadow(".meadow-covers", { seed: 19, base: false, near: 0.5, density: 3, size: 0.42 });
}

buildStars();
paintAll();

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(paintAll, 150);
});

/* ---------- Pop-ups (full essay + one per element) ---------- */
// Each pop-up is a <section class="essay" id="..."> shown by CSS :target,
// so opening one is just setting the URL hash. Esc closes whichever is open.
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.querySelector(".essay:target")) location.hash = "";
});
// videos in a pop-up play only while that pop-up is open
function syncPopupVideos() {
  const open = document.querySelector(".essay:target");
  document.querySelectorAll(".essay video").forEach((v) => {
    if (open && open.contains(v)) v.play().catch(() => {});
    else v.pause();
  });
}

window.addEventListener("hashchange", () => {
  const open = document.querySelector(".essay:target");
  if (open) open.scrollTop = 0;             // always start at the top
  document.querySelectorAll(".is-hot").forEach((el) => el.classList.remove("is-hot"));
  syncPopupVideos();
});
window.addEventListener("load", syncPopupVideos);

/* ---------- Clickable elements with a pink halo ---------- */
function setHot(group, on) {
  document.querySelectorAll(`[data-hotspot="${group}"]`).forEach((el) => el.classList.toggle("is-hot", on));
}
document.querySelectorAll("[data-hotspot]").forEach((el) => {
  const group = el.dataset.hotspot;
  el.addEventListener("mouseenter", () => setHot(group, true));
  el.addEventListener("mouseleave", () => setHot(group, false));
  el.addEventListener("focus", () => setHot(group, true));
  el.addEventListener("blur", () => setHot(group, false));
  el.addEventListener("click", () => { location.hash = group; });
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); location.hash = group; }
  });
});
