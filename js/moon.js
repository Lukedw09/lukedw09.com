(function () {
  var host = document.querySelector(".page-home .cutout-moon");
  var canvas = host && host.querySelector(".moon-phase");
  var texture = host && host.querySelector("img");
  if (!host || !canvas || !texture) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var desktop = window.matchMedia("(min-width: 1100px)");
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var CYCLE = 58;
  var ECLIPSE = 15;
  var START_LIT = 0.72;
  var START_THETA = Math.acos(1 - 2 * START_LIT);
  var TIME_TO_FIRST_FULL = ((Math.PI - START_THETA) / (Math.PI * 2)) * CYCLE;

  var image = new Image();
  var ready = false;
  var raf = 0;
  var origin = 0;
  var running = false;
  var seek = 0;
  var shadow = document.createElement("canvas");
  var shadowCtx = shadow.getContext("2d");

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function eclipseCountBefore(fullIndex) {
    return Math.floor((fullIndex - 1) / 3);
  }

  function fullMoonTime(fullIndex) {
    return TIME_TO_FIRST_FULL + (fullIndex - 1) * CYCLE + eclipseCountBefore(fullIndex) * ECLIPSE;
  }

  function stateAt(seconds) {
    var fullIndex = 1;
    while (fullMoonTime(fullIndex + 1) <= seconds) fullIndex += 1;
    var fullAt = fullMoonTime(fullIndex);
    var isEclipseFull = fullIndex % 3 === 0;
    if (isEclipseFull && seconds >= fullAt && seconds < fullAt + ECLIPSE) {
      return {
        theta: Math.PI,
        eclipse: (seconds - fullAt) / ECLIPSE
      };
    }
    var completedEclipses = Math.floor(fullIndex / 3);
    if (isEclipseFull && seconds >= fullAt + ECLIPSE) completedEclipses = fullIndex / 3;
    var phaseTime = seconds - completedEclipses * ECLIPSE;
    var theta = START_THETA + (phaseTime / CYCLE) * Math.PI * 2;
    return { theta: theta, eclipse: -1 };
  }

  function addTerminator(path, cx, cy, radius, rx, dir) {
    var steps = 56;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var ang = Math.PI / 2 - t * Math.PI;
      path.lineTo(cx + dir * rx * Math.cos(ang), cy + radius * Math.sin(ang));
    }
  }

  function nightPath(cx, cy, radius, theta) {
    var path = new Path2D();
    var turn = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    if (turn < 0.012 || turn > Math.PI * 2 - 0.012) {
      path.arc(cx, cy, radius, 0, Math.PI * 2);
      return path;
    }
    if (Math.abs(turn - Math.PI) < 0.012) return path;

    var waxing = turn < Math.PI;
    var cosT = Math.cos(turn);
    var rx = Math.abs(cosT) * radius;
    var dir = waxing ? (cosT >= 0 ? 1 : -1) : (cosT >= 0 ? -1 : 1);

    path.moveTo(cx, cy - radius);
    path.arc(cx, cy, radius, -Math.PI / 2, Math.PI / 2, waxing);
    addTerminator(path, cx, cy, radius, rx, dir);
    path.closePath();
    return path;
  }

  function drawTexture(target, img, cx, cy, radius) {
    target.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
  }

  function drawEarthshine(target, img, cx, cy, radius, path) {
    target.save();
    target.clip(path);
    target.globalAlpha = 0.11;
    drawTexture(target, img, cx, cy, radius);
    target.globalAlpha = 1;
    target.fillStyle = "rgba(6, 8, 12, 0.62)";
    target.fill(path);
    target.restore();
  }

  function drawPhase(target, img, cx, cy, radius, theta) {
    target.save();
    target.beginPath();
    target.arc(cx, cy, radius, 0, Math.PI * 2);
    target.clip();
    drawTexture(target, img, cx, cy, radius);

    var night = nightPath(cx, cy, radius, theta);
    if (shadow.width !== target.canvas.width || shadow.height !== target.canvas.height) {
      shadow.width = target.canvas.width;
      shadow.height = target.canvas.height;
    }
    shadowCtx.setTransform(1, 0, 0, 1, 0, 0);
    shadowCtx.clearRect(0, 0, shadow.width, shadow.height);
    shadowCtx.fillStyle = "#05070b";
    shadowCtx.fill(night);
    target.save();
    target.filter = "blur(" + Math.max(0.7, radius * 0.018).toFixed(2) + "px)";
    target.globalAlpha = 0.9;
    target.drawImage(shadow, 0, 0);
    target.restore();
    drawEarthshine(target, img, cx, cy, radius, night);
    target.restore();
  }

  function drawEclipse(target, img, cx, cy, radius, progress) {
    var penumbra = 0;
    var umbra = 0;
    var totality = 0;
    if (progress < 0.2) {
      penumbra = smoothstep(0, 0.2, progress);
    } else if (progress < 0.46) {
      penumbra = 1;
      umbra = smoothstep(0.2, 0.46, progress);
    } else if (progress < 0.62) {
      penumbra = 1;
      umbra = 1;
      totality = 1;
    } else if (progress < 0.86) {
      penumbra = 1;
      umbra = 1 - smoothstep(0.62, 0.86, progress);
    } else {
      penumbra = 1 - smoothstep(0.86, 1, progress);
    }

    target.save();
    target.beginPath();
    target.arc(cx, cy, radius, 0, Math.PI * 2);
    target.clip();
    target.fillStyle = "rgba(12, 10, 14, " + (0.28 * penumbra).toFixed(3) + ")";
    target.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    if (umbra > 0.001) {
      var umbraR = radius * 2.7;
      var contact = umbraR + radius;
      var umbraX = progress < 0.62
        ? cx - contact * (1 - umbra)
        : cx + contact * (1 - umbra);

      target.save();
      target.beginPath();
      target.arc(umbraX, cy, umbraR, 0, Math.PI * 2);
      target.clip();
      target.filter = "brightness(" + (0.5 - 0.08 * totality).toFixed(3) + ") sepia(0.92) saturate(1.45) hue-rotate(-24deg)";
      drawTexture(target, img, cx, cy, radius);
      target.filter = "none";
      target.fillStyle = "rgba(118, 48, 34, " + (0.22 + 0.16 * totality).toFixed(3) + ")";
      target.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      target.restore();
    }
    target.restore();
  }

  function sizeCanvas() {
    var css = host.getBoundingClientRect().width || 66;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pixels = Math.max(64, Math.round(css * dpr));
    if (canvas.width !== pixels || canvas.height !== pixels) {
      canvas.width = pixels;
      canvas.height = pixels;
    }
    return pixels;
  }

  function render(seconds) {
    if (!ready || !desktop.matches) return;
    var pixels = sizeCanvas();
    var radius = pixels * 0.5 - 0.5;
    var cx = pixels * 0.5;
    var cy = pixels * 0.5;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pixels, pixels);

    var state = reduceMotion.matches ? { theta: START_THETA, eclipse: -1 } : stateAt(seconds);
    drawPhase(ctx, image, cx, cy, radius, state.theta);
    if (state.eclipse >= 0) drawEclipse(ctx, image, cx, cy, radius, state.eclipse);
    host.classList.add("is-live");
  }

  function tick(now) {
    if (!running) return;
    if (!origin) origin = now;
    render((now - origin) / 1000 + seek);
    raf = window.requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  }

  function startLoop() {
    stop();
    if (!ready || !desktop.matches) return;
    if (reduceMotion.matches) {
      render(0);
      return;
    }
    running = true;
    origin = 0;
    raf = window.requestAnimationFrame(tick);
  }

  canvas.seekMoon = function (seconds) {
    seek = seconds;
    origin = 0;
    if (reduceMotion.matches) render(0);
    else render(seek);
  };

  image.onload = function () {
    ready = true;
    startLoop();
  };
  image.src = texture.currentSrc || texture.src;

  if (typeof desktop.addEventListener === "function") {
    desktop.addEventListener("change", startLoop);
    reduceMotion.addEventListener("change", startLoop);
  } else if (typeof desktop.addListener === "function") {
    desktop.addListener(startLoop);
    reduceMotion.addListener(startLoop);
  }

  window.addEventListener("resize", function () {
    if (reduceMotion.matches || !running) render(seek);
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else startLoop();
  });
})();
