// One section shows at a time. The lightest scroll, swipe or arrow key moves to the next one (and back).
// The page itself never scrolls: input is read directly, so a touch is enough.
// To undo, remove this script's tag from index.html (the styles only apply once it has run).
(function () {
  var root = document.documentElement;
  var stage = document.querySelector(".stage");
  var panels = [].slice.call(document.querySelectorAll("main, .third")); // the sections after the first
  if (!stage || !panels.length) return;
  root.classList.add("swap");

  // a small marker at the right edge shows which section you are on
  var dot = document.createElement("div");
  dot.className = "swap-dot";
  dot.setAttribute("aria-hidden", "true");
  dot.appendChild(document.createElement("span"));
  document.body.appendChild(dot);

  // Each section has a key used in its class names (swap-at-KEY, seen-KEY). A section can name its own with
  // data-swap; the rest are numbered 1, 2, 3 in page order, so adding a named section does not renumber them.
  var keys = ["0"], n = 1;
  panels.forEach(function (p) { keys.push(p.getAttribute("data-swap") || String(n++)); });
  var LAST = panels.length;
  var HOLD = 420;       // shortest time between two swaps, so one gesture moves one section
  var state = -1, lastSwap = 0;

  function set(k) {
    // once a section has been left, it is marked as seen, so its intro animation does not play again
    if (state >= 0 && state !== k) root.classList.add("seen-" + keys[state]);
    state = k;
    for (var i = 0; i <= LAST; i++) root.classList.toggle("swap-at-" + keys[i], i === k);
    dot.firstChild.style.transform = "translateY(" + (LAST ? (k / LAST) * 62 : 0) + "px)";
  }
  function go(dir) {
    var k = state + dir;
    if (k < 0 || k > LAST) return false;
    lastSwap = Date.now();
    set(k);
    return true;
  }

  // Mouse wheel and trackpad. A trackpad keeps sending fading "momentum" events after the fingers lift;
  // those must not count as a second scroll, but a fresh push (events getting stronger again) does.
  var lastAbs = 0, lastWheel = 0, armed = true, lastSide = 0;
  window.addEventListener("wheel", function (e) {
    if (e.ctrlKey) return;                                      // pinch-zoom
    var now = Date.now(), abs = Math.abs(e.deltaY);
    // Over the tweets row, a sideways scroll is never a section change: a trackpad swipe always drifts a little
    // up or down, so anything that is not clearly vertical, and anything right after a sideways scroll, is ignored.
    if (e.target && e.target.closest && e.target.closest(".tweet-row")) {
      if (Math.abs(e.deltaX) * 2 > abs) { lastSide = now; armed = false; lastAbs = abs; lastWheel = now; return; }
      if (now - lastSide < 900) { e.preventDefault(); lastAbs = abs; lastWheel = now; return; }
    }
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;        // sideways: that is the carousel's
    e.preventDefault();
    if (!abs) return;
    var quiet = now - lastWheel > 140;                          // a pause: a new gesture
    var stronger = abs > lastAbs + 3 && now - lastSwap > HOLD;  // or a fresh push during the fade-out
    if (quiet || stronger) armed = true;
    lastAbs = abs; lastWheel = now;
    if (armed && now - lastSwap > HOLD && go(e.deltaY > 0 ? 1 : -1)) armed = false;
  }, { passive: false });

  // Touch: a few pixels of vertical movement is enough; one swap per touch
  var ty = 0, tx = 0, used = false;
  window.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) { used = true; return; }
    ty = e.touches[0].clientY; tx = e.touches[0].clientX; used = false;
  }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (used || e.touches.length !== 1) return;
    var dy = e.touches[0].clientY - ty, dx = e.touches[0].clientX - tx;
    if (Math.abs(dy) < 5 || Math.abs(dy) <= Math.abs(dx)) return;
    // on the tweets row a swipe has to be clearly up or down; a sideways swipe scrolls the tweets
    if (e.target && e.target.closest && e.target.closest(".tweet-row")) {
      if (Math.abs(dx) > 12) { used = true; return; }
      if (Math.abs(dy) < 28) return;
    }
    used = true;
    if (Date.now() - lastSwap > HOLD) go(dy < 0 ? 1 : -1);
  }, { passive: true });

  // Keyboard
  window.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    var k = e.key;
    var dir = k === "ArrowDown" || k === "ArrowRight" || k === "PageDown" || (k === " " && !e.shiftKey) ? 1
            : k === "ArrowUp" || k === "ArrowLeft" || k === "PageUp" || (k === " " && e.shiftKey) ? -1 : 0;
    if (!dir) return;
    // left/right turn the reels instead while a reel has keyboard focus
    if ((k === "ArrowLeft" || k === "ArrowRight") && t && t.closest && t.closest(".gallery")) return;
    if (e.key === " " && (tag === "BUTTON" || tag === "A")) return;
    e.preventDefault();
    go(dir);
  });

  // Phones: the page cannot scroll, so each section's content is scaled down, if needed, to fit the screen.
  var blocks = [].slice.call(document.querySelectorAll(".perf, .flow, .formula"));
  function fit() {
    var phone = window.innerWidth <= 860, vh = window.innerHeight;
    blocks.forEach(function (b) {
      b.style.scale = "";
      if (!phone) return;
      var top = b.getBoundingClientRect().top, need = b.offsetHeight, room = vh - 16 - top;
      if (need > 0 && room > 0 && need > room) b.style.scale = Math.max(0.5, room / need).toFixed(3);
    });
  }
  window.addEventListener("resize", fit);
  window.addEventListener("load", fit);
  if (window.ResizeObserver) { var ro = new ResizeObserver(fit); blocks.forEach(function (b) { ro.observe(b); }); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  setTimeout(fit, 1200);
  fit();

  set(0);
})();
