// X and LinkedIn stat tiles: each number counts up from 0 to its value the first time its section comes on screen.
// Runs after xdash.js (both deferred, in page order), so the X tiles already exist.
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DURATION = 1600;

  // "1.99M" -> { n: 1990000, fmt }, "25,488" -> { n: 25488, fmt }; the count keeps the final value's format
  function parse(text) {
    var m = text.trim().match(/^([\d,]+(?:\.(\d+))?)([KM]?)$/);
    if (!m) return null;
    var dec = m[2] ? m[2].length : 0, unit = m[3], scale = unit === "M" ? 1e6 : unit === "K" ? 1e3 : 1;
    var n = parseFloat(m[1].replace(/,/g, "")) * scale;
    return {
      n: n,
      fmt: function (v) {
        return (v / scale).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + unit;
      },
    };
  }

  function countUp(node, delay) {
    var finalText = node.textContent, p = parse(finalText);
    if (!p) return;
    node.textContent = p.fmt(0);
    setTimeout(function () {
      var start = Date.now();
      // Plain timers (not animation frames), so the real value always lands even in a background tab.
      var timer = setInterval(function () {
        var t = Math.min(1, (Date.now() - start) / DURATION);
        var eased = 1 - Math.pow(1 - t, 3);
        node.textContent = t < 1 ? p.fmt(p.n * eased) : finalText;
        if (t >= 1) clearInterval(timer);
      }, 30);
    }, delay);
  }

  function setup(section) {
    var key = section.getAttribute("data-swap");
    var values = [].slice.call(section.querySelectorAll(".tiles .tile-value"));
    if (!values.length || reduce) return;
    var finals = values.map(function (v) { return v.textContent; });
    var done = false;
    function run() {
      if (done) return;
      done = true;
      values.forEach(function (v, i) { v.textContent = finals[i]; countUp(v, i * 120); });
    }
    if (root.classList.contains("swap")) {
      // one section shows at a time: wait for this one to come on screen
      values.forEach(function (v, i) { var p = parse(finals[i]); if (p) v.textContent = p.fmt(0); });
      if (root.classList.contains("swap-at-" + key)) return run();
      var watch = new MutationObserver(function () {
        if (root.classList.contains("swap-at-" + key)) { watch.disconnect(); run(); }
      });
      watch.observe(root, { attributes: true, attributeFilter: ["class"] });
    } else if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); run(); }
      }, { threshold: 0.3 });
      io.observe(section.querySelector(".tiles"));
    } else {
      run();
    }
  }

  [].forEach.call(document.querySelectorAll('section[data-swap="t"], section[data-swap="l"]'), setup);
})();
