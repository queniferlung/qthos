// Reels as a turning carousel: one reel faces front, its neighbours face outwards like the sides of a drum.
// It stays still until it is dragged, swiped or scrolled sideways, then settles on the nearest reel.
(function () {
  var list = document.querySelector(".gallery");
  if (!list) return;
  var ranked = [].slice.call(list.children); // best first, as written in the page
  var N = ranked.length;
  if (N < 5) return;
  // Best in the middle, 2nd on its left, 3rd on its right, then alternating outwards,
  // so the last reel sits at the far end of the ring whichever way you turn.
  var items = new Array(N);
  items[0] = ranked[0];
  for (var r = 1, left = N - 1, right = 1; r < N; r++) {
    if (r % 2) items[left--] = ranked[r]; else items[right++] = ranked[r];
  }

  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var AUTO = 0;                 // reels per second of automatic turning (off)
  var ANGLE = 32;               // how far the side reels turn away, in degrees
  var SIDE = 0.75;              // opacity of every reel except the front one

  var pos = 0;        // which reel is at the centre (fractional while turning)
  var vel = 0;        // reels per second
  var target = null;  // set while gliding to a chosen reel
  var hover = false, held = false, dragged = false, onScreen = true, restUntil = 0;
  var startX = 0, startPos = 0, lastX = 0, lastT = 0;
  var step1 = 200, step2 = 130, step3 = 110; // spacing, measured from the card width
  var raf = 0, prev = 0;

  list.classList.add("carousel-on");
  items.forEach(function (li) {
    [].forEach.call(li.querySelectorAll("a, img"), function (n) { n.draggable = false; });
    // load every thumbnail up front, so a reel never turns into view as a caption with no picture
    [].forEach.call(li.querySelectorAll("img"), function (img) {
      img.loading = "eager";
      if (img.decode) img.decode().catch(function () {});
    });
  });

  function measure() {
    var w = items[0].offsetWidth || 260;
    step1 = w * 1.06;
    step2 = w * 0.74;
    step3 = w * 0.74;
  }

  // Shortest way round from the centre to reel i
  function offset(i) {
    var d = (i - pos) % N;
    if (d > N / 2) d -= N;
    if (d < -N / 2) d += N;
    return d;
  }

  function place() {
    for (var i = 0; i < N; i++) {
      var d = offset(i), a = Math.abs(d), s = d < 0 ? -1 : 1;
      // near: the pair beside the front reel; far: the outer pair
      var near = Math.min(a, 1), far = Math.max(a - 1, 0);
      var st = items[i].style;
      if (a >= 3) { st.visibility = "hidden"; continue; }
      st.visibility = "";
      st.transform = "translateX(" + (s * (near * step1 + far * step2)).toFixed(1) + "px) translateZ(" +
        (-near * 170 - far * 120).toFixed(1) + "px) rotateY(" + (s * (near + far * 0.56) * ANGLE).toFixed(2) + "deg) scale(" +
        (1 + (1 - near) * 0.08 - Math.min(far, 1) * 0.16).toFixed(3) + ")"; // the front reel is a little bigger, the outer pair smaller
      // front reel solid, the pair beside it at 75%, the outer pair at 65%; a reel fades away past that, so 5 show at once
      var t = Math.min(a / 0.6, 1);
      st.opacity = ((1 - (1 - SIDE) * t * t * (3 - 2 * t) - 0.1 * Math.min(far, 1)) * Math.max(0, Math.min(1, (3 - a) / 0.8))).toFixed(3);
      // the outer pair dissolves towards its outer edge. Every reel carries the same fade mask all the time
      // (set in the styles) and only its position slides, so nothing switches on or off mid-turn.
      var mp = (50 + 50 * s * Math.min(far, 1)).toFixed(2) + "% 0";
      st.webkitMaskPosition = mp;
      st.maskPosition = mp;
      st.zIndex = 1000 - Math.round(a * 100);
      st.pointerEvents = a > 2.75 ? "none" : "";
    }
  }

  function glide(to) { target = to; wake(); }

  function frame(now) {
    raf = 0;
    var dt = Math.min(0.05, (now - prev) / 1000 || 0);
    prev = now;
    if (!held) {
      if (target !== null) {
        pos += (target - pos) * (1 - Math.exp(-dt * 7));
        vel = 0;
        if (Math.abs(target - pos) < 0.002) { pos = target; target = null; restUntil = now + 1800; }
      } else {
        // A flick coasts, then settles back into the slow drift (or to rest while paused)
        var cruise = hover || now < restUntil || list.contains(document.activeElement) ? 0 : AUTO;
        vel += (cruise - vel) * (1 - Math.exp(-dt * 2.6));
        pos += vel * dt;
        // with no drift, a flick that has nearly stopped settles on the nearest reel
        if (!cruise && Math.abs(vel) < 0.5 && pos !== Math.round(pos)) target = Math.round(pos + vel * 0.15);
      }
    }
    place();
    var moving = held || target !== null || Math.abs(vel) > 0.004 || (AUTO && !hover);
    if (onScreen && !document.hidden && moving) wake();
  }
  function wake() {
    if (!raf) { prev = performance.now(); raf = requestAnimationFrame(frame); }
  }

  // Mouse: pause while the pointer is over the carousel
  list.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
  list.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { hover = false; wake(); } });

  // Drag or swipe
  list.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    held = true; dragged = false; target = null;
    startX = lastX = e.clientX; startPos = pos; lastT = performance.now(); vel = 0;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    wake();
  });
  function onMove(e) {
    var dx = e.clientX - startX;
    if (!dragged && Math.abs(dx) < 6) return;
    if (!dragged) { dragged = true; list.classList.add("dragging"); }
    var now = performance.now(), dt = (now - lastT) / 1000;
    if (dt > 0.008) {
      vel = vel * 0.4 + (-(e.clientX - lastX) / step1 / dt) * 0.6;
      lastX = e.clientX; lastT = now;
    }
    pos = startPos - dx / step1;
  }
  function onUp(e) {
    held = false;
    list.classList.remove("dragging");
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    if (performance.now() - lastT > 120) vel = 0; // held still before letting go
    vel = Math.max(-9, Math.min(9, vel));
    if (e.pointerType !== "mouse") restUntil = performance.now() + 2500;
    wake();
  }
  list.addEventListener("dragstart", function (e) { e.preventDefault(); });

  // Two-finger sideways scroll on a trackpad (or shift + wheel) turns it too
  var wheelTimer;
  list.addEventListener("wheel", function (e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // leave normal page scrolling alone
    e.preventDefault();
    target = null; vel = 0;
    pos += e.deltaX / step1 * (e.deltaMode ? 30 : 1);
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(function () { glide(Math.round(pos)); }, 140);
    wake();
  }, { passive: false });


  // A click on a side reel turns it to the front; the front reel opens on Instagram
  list.addEventListener("click", function (e) {
    var li = e.target.closest && e.target.closest(".gallery > li");
    if (!li) return;
    if (dragged) { e.preventDefault(); dragged = false; return; }
    var d = offset(items.indexOf(li));
    if (Math.abs(d) > 0.5) { e.preventDefault(); glide(pos + d); }
  }, true);

  // Keyboard: tabbing to a reel brings it to the front; arrow keys turn
  list.addEventListener("focusin", function (e) {
    var li = e.target.closest && e.target.closest(".gallery > li");
    if (li && !held) { var d = offset(items.indexOf(li)); if (Math.abs(d) > 0.5) glide(pos + d); }
  });
  list.parentNode.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    glide((target === null ? Math.round(pos) : target) + (e.key === "ArrowRight" ? 1 : -1));
  });

  // Only run while the carousel is on screen and the tab is visible
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      if (onScreen) { list.classList.add("in"); wake(); }
    }, { threshold: 0.05 }).observe(list);
  } else { list.classList.add("in"); }
  // never leave the reels hidden if the observer is slow to report
  setTimeout(function () { list.classList.add("in"); }, 2500);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); });
  var timer;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(function () { measure(); place(); }, 100);
  });

  measure();
  place();
})();
