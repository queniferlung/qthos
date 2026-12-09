// Twitter (X) stats beside the tweets: four stat tiles and one monthly line chart, same look as the Instagram one.
// The numbers are monthly totals, written here by hand.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("x-chart-svg");
  const tip = document.getElementById("x-tip");
  const tiles = document.getElementById("x-tiles");
  if (!svg || !tiles) return;

  const MONTHS = [
    { label: "Aug",     posts: 72, replies: 102, impressions: 135000,  likes: 3258, bookmarks: 45 },
    { label: "Sep",     posts: 63, replies: 237, impressions: 1590000, likes: 4490, bookmarks: 388 },
    { label: "Oct",     posts: 60, replies: 84,  impressions: 135000,  likes: 1859, bookmarks: 419 },
    { label: "Nov",     posts: 43, replies: 53,  impressions: 47000,   likes: 990,  bookmarks: 62 },
    { label: "Dec 1–7", posts: 15, replies: 30,  impressions: 85000,   likes: 852,  bookmarks: 192 },
  ];
  const total = (k) => MONTHS.reduce((t, m) => t + m[k], 0);
  const full = (n) => Math.round(n).toLocaleString("en-US");
  const short = (n) => {
    if (n >= 1e6) return (n / 1e6).toFixed(n % 1e6 === 0 ? 0 : n >= 1e7 ? 1 : 2).replace(/\.?0+$/, "") + "M";
    if (n >= 1e3) return Math.round(n / 1e3) + "K";
    return String(Math.round(n));
  };
  const series = (f) => MONTHS.map((m) => ({ label: m.label, value: f(m) }));
  const metrics = [
    { label: "Impressions", value: short(total("impressions")), sub: "since Aug", unit: "impressions", points: series((m) => m.impressions) },
    { label: "Likes", value: full(total("likes")), sub: "since Aug", unit: "likes", points: series((m) => m.likes) },
    { label: "Bookmarks", value: full(total("bookmarks")), sub: "since Aug", unit: "bookmarks", points: series((m) => m.bookmarks) },
    { label: "Posts + replies", value: full(total("posts") + total("replies")), sub: "since Aug", unit: "posts + replies", points: series((m) => m.posts + m.replies) },
  ];
  let current = 0;
  const revealed = new Set();

  const el = (name, attrs, parent) => {
    const node = document.createElementNS(NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  };
  function niceMax(v) {
    const pow = Math.pow(10, Math.floor(Math.log10(v)));
    for (const step of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (step * pow >= v) return step * pow;
    return 10 * pow;
  }
  // this section is the one keyed "t" in swap.js
  function isShown() {
    const c = document.documentElement.classList;
    return !c.contains("swap") || c.contains("swap-at-t");
  }
  function whenShown(run) {
    const root = document.documentElement;
    if (isShown() || !window.MutationObserver) return run();
    const watch = new MutationObserver(() => { if (isShown()) { watch.disconnect(); run(); } });
    watch.observe(root, { attributes: true, attributeFilter: ["class"] });
  }

  function renderTiles() {
    tiles.innerHTML = "";
    metrics.forEach((m, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tile";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === current ? "true" : "false");
      b.innerHTML = '<span class="tile-label"></span><span class="tile-value"></span><span class="tile-sub"></span>';
      b.children[0].textContent = m.label;
      b.children[1].textContent = m.value;
      b.children[2].textContent = m.sub || " ";
      b.addEventListener("click", () => { current = i; renderTiles(); draw(); });
      tiles.appendChild(b);
    });
  }

  function draw() {
    const m = metrics[current];
    const pts = m.points;
    const W = Math.max(280, svg.clientWidth || svg.parentNode.clientWidth);
    const H = Math.round(Math.min(460, Math.max(window.innerWidth <= 860 ? 200 : 150, W * 0.47)));
    const pad = { l: 58, r: 18, t: 14, b: 34 };
    const iw = W - pad.l - pad.r;
    const ih = H - pad.t - pad.b;
    const top = niceMax(Math.max.apply(null, pts.map((p) => p.value)));
    const x = (i) => pad.l + (i / (pts.length - 1)) * iw;
    const y = (v) => pad.t + ih - (v / top) * ih;

    svg.innerHTML = "";
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("aria-label", "Twitter " + m.label.toLowerCase() + " by month: " + m.value + " " + m.sub);
    tip.hidden = true;

    [0, top / 2, top].forEach((v) => {
      el("line", { class: "grid", x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v) }, svg);
      const t = el("text", { class: "axis-text", x: pad.l - 12, y: y(v) + 5, "text-anchor": "end" }, svg);
      t.textContent = short(v);
    });
    pts.forEach((p, i) => {
      const anchor = i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle";
      const t = el("text", { class: "axis-text", x: x(i), y: H - 8, "text-anchor": anchor }, svg);
      t.textContent = p.label;
    });

    const d = pts.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.value).toFixed(1)).join(" ");
    const line = el("path", { class: "line", d: d }, svg);
    const dots = pts.map((p, i) => el("circle", { class: "dot", cx: x(i), cy: y(p.value), r: 5 }, svg));

    // The first time a graph is shown, its line draws in from left to right
    if (!revealed.has(current) && isShown()) {
      revealed.add(current);
      const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!still && line.getTotalLength) {
        const length = line.getTotalLength();
        const duration = 1600;
        line.style.strokeDasharray = length;
        line.style.strokeDashoffset = length;
        dots.forEach((c) => { c.style.opacity = 0; });
        line.getBoundingClientRect();
        line.style.transition = "stroke-dashoffset " + duration + "ms ease-in-out";
        line.style.strokeDashoffset = 0;
        dots.forEach((c, i) => {
          c.style.transition = "opacity 250ms ease " + Math.round((i / Math.max(1, dots.length - 1)) * duration) + "ms";
          c.style.opacity = 1;
        });
        setTimeout(() => { line.style.transition = ""; line.style.strokeDasharray = ""; line.style.strokeDashoffset = ""; }, duration + 100);
      }
    }

    const cross = el("line", { class: "cross", y1: pad.t, y2: pad.t + ih, visibility: "hidden" }, svg);
    const dot = el("circle", { class: "dot", r: 6, visibility: "hidden" }, svg);
    function move(ev) {
      const box = svg.getBoundingClientRect();
      const px = ((ev.clientX - box.left) / box.width) * W;
      const i = Math.max(0, Math.min(pts.length - 1, Math.round(((px - pad.l) / iw) * (pts.length - 1))));
      const p = pts[i];
      cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i));
      dot.setAttribute("cx", x(i)); dot.setAttribute("cy", y(p.value));
      cross.setAttribute("visibility", "visible"); dot.setAttribute("visibility", "visible");
      tip.innerHTML = "<b></b><span></span>";
      tip.firstChild.textContent = full(p.value);
      tip.lastChild.textContent = p.label + " · " + m.unit;
      tip.hidden = false;
      const width = svg.clientWidth;
      const left = x(i) * (width / W);
      const flip = left > width / 2;
      tip.style.left = flip ? "" : left + 12 + "px";
      tip.style.right = flip ? width - left + 12 + "px" : "";
    }
    function leave() {
      cross.setAttribute("visibility", "hidden"); dot.setAttribute("visibility", "hidden");
      tip.hidden = true;
    }
    svg.onpointermove = move;
    svg.onpointerdown = move;
    svg.onpointerleave = leave;
  }

  renderTiles();
  draw();
  if (!isShown()) whenShown(draw);
  let timer;
  window.addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(draw, 120); });
})();
