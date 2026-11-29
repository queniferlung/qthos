// Test: one section shows at a time; one small scroll swaps to the next (and back).
// To undo, remove this script's tag from index.html (the styles only apply once it has run).
(function () {
  var root = document.documentElement;
  var stage = document.querySelector(".stage");
  var panels = [].slice.call(document.querySelectorAll("main, .third")); // the sections after the first
  if (!stage || !panels.length) return;
  root.classList.add("swap");

  // a small marker at the right edge stands in for the browser's scroll bar
  var dot = document.createElement("div");
  dot.className = "swap-dot";
  dot.setAttribute("aria-hidden", "true");
  dot.appendChild(document.createElement("span"));
  document.body.appendChild(dot);

  var STEP = 120;      // scroll distance between one section and the next
  var NUDGE = 2;       // how far a scroll has to go before the swap happens: the lightest touch
  var LAST = panels.length;
  var pinAt = 0, last = window.scrollY, state = -1, locked = false, lockedAt = 0, quiet = 0;

  function at(k) { return pinAt + k * STEP; }

  function measure() {
    // if the top section is taller than the screen, let it scroll until its bottom shows, then hold it
    pinAt = Math.max(0, stage.offsetHeight - window.innerHeight);
    stage.style.top = -pinAt + "px";
    // the page is exactly long enough for one small scroll per section
    document.body.style.height = stage.offsetHeight + LAST * STEP + "px";
    if (state < 0) set(Math.max(0, Math.min(LAST, Math.round((window.scrollY - pinAt) / STEP))), false);
  }
  function set(k, glide) {
    // once a section has been left, it is marked as seen, so its intro animation does not play again
    if (state >= 0 && state !== k) root.classList.add("seen-" + state);
    state = k;
    for (var i = 0; i <= LAST; i++) root.classList.toggle("swap-at-" + i, i === k);
    dot.firstChild.style.transform = "translateY(" + (LAST ? (k / LAST) * 62 : 0) + "px)";
    if (glide) {
      locked = true; lockedAt = Date.now();
      window.scrollTo({ top: at(k), behavior: "smooth" });
    }
  }
  window.addEventListener("scroll", function () {
    var y = window.scrollY, down = y > last, up = y < last;
    last = y;
    // one swap per scroll gesture: wait until the scrolling has gone quiet before allowing another
    clearTimeout(quiet);
    quiet = setTimeout(function () {
      locked = false;
      if (state > 0 && Math.abs(window.scrollY - at(state)) > 2) window.scrollTo({ top: at(state), behavior: "smooth" });
    }, Math.max(140, 500 - (Date.now() - lockedAt)));
    if (locked) return;
    if (down && state < LAST && y > at(state) + NUDGE) set(state + 1, true);
    else if (up && state > 0 && y < at(state) - NUDGE) set(state - 1, true);
  }, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  measure();
})();
