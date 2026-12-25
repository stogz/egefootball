/* ==========================================================================
   EGE Football — snow
   Snow falling behind the page: over the field picture and under
   everything on it, so nothing is ever harder to read or to press. Only the
   Christmas game's live page has it (data/christmas-game.js; js/live.js
   starts and stops it).

   Drawn on one canvas pinned behind the page, a flake a dab of the same
   soft dot, in three depths: the near ones bigger, faster and brighter. It
   stands still for anybody whose device asks for less motion, and stops by
   itself in a tab nobody is looking at (requestAnimationFrame does).
   ========================================================================== */

window.EGE = window.EGE || {};

EGE.snow = (function () {
  'use strict';

  /* A flake for this many square pixels of screen, within reason. */
  var ROOM = 3200;
  var LEAST = 70;
  var MOST = 700;

  /* Far, middle, near: how big across, how fast down (pixels a second),
     how bright, and how many of every ten are this deep. */
  var DEPTHS = [
    { size: 5, speed: 26, alpha: 0.6, share: 5 },
    { size: 8, speed: 44, alpha: 0.8, share: 3 },
    { size: 13, speed: 68, alpha: 0.95, share: 2 }
  ];

  var canvas = null;
  var pen = null;
  var dot = null;
  var flakes = [];
  var wide = 0;
  var tall = 0;
  var frame = null;
  var last = 0;
  var still = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function between(a, b) { return a + Math.random() * (b - a); }

  function depthOf(i) {
    var n = i % 10;
    return n < DEPTHS[0].share ? DEPTHS[0] : n < DEPTHS[0].share + DEPTHS[1].share ? DEPTHS[1] : DEPTHS[2];
  }

  /* A white dot, solid in the middle and soft at the edge, drawn once and
     stamped for every flake. */
  function makeDot() {
    var c = document.createElement('canvas');
    c.width = c.height = 32;
    var g = c.getContext('2d');
    var fade = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    fade.addColorStop(0, 'rgba(255, 255, 255, 1)');
    fade.addColorStop(0.45, 'rgba(255, 255, 255, .95)');
    fade.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 32, 32);
    return c;
  }

  function flake(i) {
    var deep = depthOf(i);
    return {
      x: Math.random(), y: Math.random(),
      size: deep.size * between(0.8, 1.2), speed: deep.speed * between(0.8, 1.25), alpha: deep.alpha,
      sway: between(6, 22), turn: between(0.3, 0.9), at: between(0, Math.PI * 2)
    };
  }

  /* The canvas to the size it is on the screen, and as many flakes as that
     has room for. Where each one is counts in shares of the screen, so a
     phone turned on its side keeps them all. */
  function fit() {
    var w = canvas.clientWidth;
    var h = canvas.clientHeight;
    if (!w || !h) { return; }
    var sharp = Math.min(window.devicePixelRatio || 1, 2);
    if (w !== wide || h !== tall || canvas.width !== Math.round(w * sharp)) {
      wide = w;
      tall = h;
      canvas.width = Math.round(w * sharp);
      canvas.height = Math.round(h * sharp);
      pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    }
    var many = Math.max(LEAST, Math.min(MOST, Math.round(w * h / ROOM)));
    while (flakes.length < many) { flakes.push(flake(flakes.length)); }
    flakes.length = many;
  }

  function draw() {
    pen.clearRect(0, 0, wide, tall);
    flakes.forEach(function (f) {
      pen.globalAlpha = f.alpha;
      pen.drawImage(dot, f.x * wide + Math.sin(f.at) * f.sway - f.size / 2, f.y * (tall + 24) - 12 - f.size / 2, f.size, f.size);
    });
  }

  function step(now) {
    /* Back from another tab, it carries on from where it was. */
    var gone = Math.min((now - last) / 1000, 0.1);
    last = now;
    flakes.forEach(function (f) {
      f.at += f.turn * gone;
      f.y += f.speed * gone / tall;
      if (f.y > 1) { f.y -= 1; f.x = Math.random(); }
    });
    draw();
    frame = window.requestAnimationFrame(step);
  }

  function run() {
    if (frame) { window.cancelAnimationFrame(frame); frame = null; }
    fit();
    if (!tall) { return; }
    if (still && still.matches) { draw(); return; }
    last = window.performance.now();
    frame = window.requestAnimationFrame(step);
  }

  function start() {
    if (canvas) { return; }
    dot = dot || makeDot();
    canvas = document.createElement('canvas');
    canvas.className = 'ege-snow';
    canvas.setAttribute('aria-hidden', 'true');
    pen = canvas.getContext('2d');
    if (!pen) { canvas = null; return; }
    document.body.appendChild(canvas);
    window.addEventListener('resize', run);
    if (still && still.addEventListener) { still.addEventListener('change', run); }
    run();
  }

  function stop() {
    if (!canvas) { return; }
    if (frame) { window.cancelAnimationFrame(frame); frame = null; }
    window.removeEventListener('resize', run);
    if (still && still.removeEventListener) { still.removeEventListener('change', run); }
    canvas.remove();
    canvas = null;
    pen = null;
    flakes = [];
    wide = 0;
    tall = 0;
  }

  return { start: start, stop: stop };
})();
