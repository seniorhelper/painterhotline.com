/* Dial your crew: the rotary dial picks one of the six crew cards and fills in the estimate form. Without JS all six cards show. */
(function () {
  "use strict";
  var box = document.querySelector(".dialer"); if (!box) { return; }
  var wheel = box.querySelector(".dl-wheel"), dial = box.querySelector(".dl-face"), tabs = [].slice.call(box.querySelectorAll(".dl-list button")), cards = [].slice.call(box.querySelectorAll(".crew")), go = box.querySelector(".dl-go"), no = box.querySelector(".dl-num");
  var VAL = ["Interior", "Exterior", "Kitchen cabinets", "Commercial", "Deck or fence", "Specialty coating"], WHO = ["interior", "exterior", "cabinet", "commercial", "deck and fence", "specialty coatings"];
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, STOP = -24, cur = 0, ang = 0, raf = 0, grab = null;
  box.classList.add("on");
  function hole(n) { return 62 + n * 30; }
  function turn(a) { ang = a; wheel.style.transform = "rotate(" + a.toFixed(2) + "deg)"; }
  function show(n, fill) {
    cur = n; tabs.forEach(function (b, i) { b.setAttribute("aria-pressed", i === n ? "true" : "false"); }); cards.forEach(function (c, i) { c.classList.toggle("act", i === n); c.classList.add("on"); });
    go.textContent = "Get an estimate from the " + WHO[n] + " crew"; no.textContent = String(n + 1);
    if (fill) { var s = document.getElementById("hms"); if (s) { s.value = VAL[n]; } }
  }
  function dialTo(n) {
    if (calm) { show(n, true); return; } cancelAnimationFrame(raf); var full = hole(n) - STOP, a0 = ang, t0 = performance.now(), d1 = 170 + full * 1.25, d2 = 240 + full * 2.6, done = false;
    (function f(t) { var e = Math.max(0, t - t0); if (e < d1) { var k = e / d1; turn(a0 + (full - a0) * (1 - Math.pow(1 - k, 2.2))); } else { if (!done) { done = true; show(n, true); } var q = Math.min(1, (e - d1 - 60) / d2); q = Math.max(0, q); turn(full * (1 - q)); if (q >= 1) { return; } } raf = requestAnimationFrame(f); })(t0);
  }
  tabs.forEach(function (b, i) { b.addEventListener("click", function () { dialTo(i); }); });
  function pol(e) { var r = dial.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = r.top + r.height / 2 - e.clientY; return { a: Math.atan2(y, x) * 57.2958, r: Math.hypot(x, y) / r.width * 1.28 }; }
  dial.addEventListener("pointerdown", function (e) {
    var p = pol(e); if (p.r < 0.24 || p.r > 0.5) { return; } var n = Math.round((((p.a + ang - 62) % 360 + 360) % 360) / 30); if (n > 5) { return; }
    grab = { n: n, a: p.a, s: 0, moved: false }; cancelAnimationFrame(raf); try { dial.setPointerCapture(e.pointerId); } catch (z) { /* fine */ }
  });
  dial.addEventListener("pointermove", function (e) { if (!grab || calm) { return; } var p = pol(e), d = grab.a - p.a; if (d > 180) { d -= 360; } if (d < -180) { d += 360; } grab.a = p.a; grab.s = Math.max(0, Math.min(hole(grab.n) - STOP, grab.s + d)); if (grab.s > 4) { grab.moved = true; } turn(grab.s); });
  function drop() { if (!grab) { return; } var g = grab, full = hole(g.n) - STOP; grab = null; if (!g.moved || g.s > full * 0.55) { dialTo(g.n); } else { var a = ang, t0 = performance.now(); (function f(t) { var k = Math.max(0, Math.min(1, (t - t0) / 350)); turn(a * (1 - k)); if (k < 1) { raf = requestAnimationFrame(f); } })(t0); } }
  dial.addEventListener("pointerup", drop); dial.addEventListener("pointercancel", drop);
  go.addEventListener("click", function () { var s = document.getElementById("hms"); if (s) { s.value = VAL[cur]; } });
  show(0, false);
  if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { document.documentElement.classList.toggle("rg-dial", en[0].isIntersecting); }, { threshold: 0.15 }).observe(box); }
  /* one demonstration turn when it first comes into view */
  if ("IntersectionObserver" in window && !calm) { var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); if (!cur && !grab) { var n = 0; cancelAnimationFrame(raf); dialTo(n); var s = document.getElementById("hms"); if (s) { s.selectedIndex = 0; } } } }, { threshold: 0.55 }); io.observe(dial); }
})();
