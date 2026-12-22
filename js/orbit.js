(function () {
  var system = document.querySelector(".saturn-system");
  var copy = document.querySelector(".page-home .hero-copy");
  var satRow = document.querySelector(".row-satpass");
  var planetRow = document.querySelector(".row-planetwatch");
  var saturn = system && system.querySelector(".saturn-body");
  var craft = system && system.querySelector(".sat-craft");
  if (!system || !copy || !satRow || !planetRow || !saturn || !craft) return;

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var titleRange = document.createRange();
  var desktop = window.matchMedia("(min-width: 1100px)");
  var backSvg = system.querySelector(".orbit-back");
  var frontSvg = system.querySelector(".orbit-front");
  var moons = [
    { id: "enceladus", radius: 0.48, period: 7.4, phase: 0.4, size: 4.2 },
    { id: "dione", radius: 0.58, period: 11.2, phase: 2.1, size: 4.8 },
    { id: "rhea", radius: 0.68, period: 15.6, phase: 4.0, size: 5.4 },
    { id: "titan", radius: 0.86, period: 26.5, phase: 5.3, size: 7.2 }
  ];

  var layout = null;
  var raf = 0;
  var start = 0;
  var running = false;

  function visible() {
    return desktop.matches;
  }

  function ellipsePoint(orbit, t) {
    var x = orbit.rx * Math.cos(t);
    var y = orbit.ry * Math.sin(t);
    var c = Math.cos(orbit.rot);
    var s = Math.sin(orbit.rot);
    return {
      x: orbit.cx + x * c - y * s,
      y: orbit.cy + x * s + y * c,
      depth: Math.sin(t),
      tx: -orbit.rx * Math.sin(t),
      ty: orbit.ry * Math.cos(t)
    };
  }

  function heading(orbit, t) {
    var p = ellipsePoint(orbit, t);
    var c = Math.cos(orbit.rot);
    var s = Math.sin(orbit.rot);
    var dx = p.tx * c - p.ty * s;
    var dy = p.tx * s + p.ty * c;
    return Math.atan2(dy, dx);
  }

  function arcPath(orbit, from, to, steps) {
    var d = "";
    for (var i = 0; i <= steps; i++) {
      var t = from + (to - from) * (i / steps);
      var p = ellipsePoint(orbit, t);
      d += (i === 0 ? "M" : "L") + p.x.toFixed(2) + " " + p.y.toFixed(2);
    }
    return d;
  }

  function setPath(svg, selector, d) {
    var node = svg.querySelector(selector);
    if (node) node.setAttribute("d", d);
  }

  function moonOrbit(base, moon) {
    return {
      cx: base.cx,
      cy: base.cy,
      rx: base.rx * moon.radius,
      ry: base.ry * moon.radius,
      rot: base.rot
    };
  }

  function measure() {
    if (!visible()) {
      layout = null;
      return;
    }

    var copyBox = copy.getBoundingClientRect();
    var satBox = satRow.getBoundingClientRect();
    var planetBox = planetRow.getBoundingClientRect();
    var title = planetRow.querySelector(".name");
    titleRange.selectNodeContents(title);
    var titleLeft = titleRange.getBoundingClientRect().left;
    var saturnW = Math.min(146, Math.max(78, (titleLeft - 18) * 0.62));
    var satRx = saturnW * 0.6;
    var saturnScreenLeft = Math.max(6, satRx - saturnW * 0.5 + 8);
    if (titleLeft < 118 || saturnScreenLeft + saturnW * 0.5 + satRx + 22 > titleLeft - 4) {
      system.style.display = "none";
      layout = null;
      return;
    }
    system.style.display = "";
    var saturnH = saturnW * (310 / 720);
    var satRy = Math.max((satBox.height + planetBox.height) * 0.46, saturnH * 1.2);
    var padX = satRx + 22;
    var top = satBox.top - copyBox.top - 8;
    var height = planetBox.bottom - satBox.top + 28;
    var width = padX * 2;
    var left = saturnScreenLeft - copyBox.left - (padX - saturnW * 0.5);

    system.style.top = top + "px";
    system.style.left = left + "px";
    system.style.width = width + "px";
    system.style.height = height + "px";

    saturn.style.width = saturnW + "px";
    saturn.style.height = "auto";

    var saturnLeft = padX - saturnW * 0.5;
    var planetCenter = planetBox.top - copyBox.top - top + planetBox.height * 0.5;
    var saturnTop = planetCenter - saturnH * 0.52;
    saturn.style.left = saturnLeft + "px";
    saturn.style.top = saturnTop + "px";

    var cx = saturnLeft + saturnW * 0.5;
    var cy = saturnTop + saturnH * 0.52;
    var satOrbit = {
      cx: cx,
      cy: cy,
      rx: satRx,
      ry: satRy,
      rot: -18 * Math.PI / 180
    };
    var moonBase = {
      cx: cx,
      cy: cy,
      rx: saturnW * 0.7,
      ry: saturnH * 0.5,
      rot: -12 * Math.PI / 180
    };

    layout = {
      satOrbit: satOrbit,
      moonBase: moonBase,
      saturnBox: {
        left: saturnLeft,
        top: saturnTop,
        right: saturnLeft + saturnW,
        bottom: saturnTop + saturnH,
        cx: cx,
        cy: cy,
        rx: saturnW * 0.28,
        ry: saturnH * 0.42
      }
    };

    backSvg.setAttribute("viewBox", "0 0 " + width + " " + height);
    frontSvg.setAttribute("viewBox", "0 0 " + width + " " + height);
    backSvg.setAttribute("width", width);
    backSvg.setAttribute("height", height);
    frontSvg.setAttribute("width", width);
    frontSvg.setAttribute("height", height);

    setPath(backSvg, ".orbit-sat-back", arcPath(satOrbit, 0, Math.PI, 48));
    setPath(frontSvg, ".orbit-sat-front", arcPath(satOrbit, Math.PI, Math.PI * 2, 48));

    moons.forEach(function (moon) {
      var orbit = moonOrbit(moonBase, moon);
      setPath(backSvg, '.orbit-moon-back[data-moon="' + moon.id + '"]', arcPath(orbit, 0, Math.PI, 36));
      setPath(frontSvg, '.orbit-moon-front[data-moon="' + moon.id + '"]', arcPath(orbit, Math.PI, Math.PI * 2, 36));
      var el = system.querySelector('.saturn-moon[data-moon="' + moon.id + '"]');
      if (el) {
        el.style.width = moon.size + "px";
        el.style.height = moon.size + "px";
      }
    });
  }

  function placeBody(el, orbit, t, extraScale) {
    var p = ellipsePoint(orbit, t);
    var front = p.depth >= 0;
    var depthScale = 0.78 + 0.22 * ((p.depth + 1) / 2);
    var scale = depthScale * (extraScale || 1);
    el.style.transform = "translate(" + p.x.toFixed(2) + "px," + p.y.toFixed(2) + "px) translate(-50%,-50%) scale(" + scale.toFixed(3) + ")";
    el.style.opacity = front ? "1" : "0.58";
    el.classList.toggle("is-behind", !front);
    el.classList.toggle("is-front", front);
    return p;
  }

  function hitsSaturn(p) {
    if (!layout) return false;
    var box = layout.saturnBox;
    var dx = (p.x - box.cx) / box.rx;
    var dy = (p.y - box.cy) / box.ry;
    return dx * dx + dy * dy < 1.15;
  }

  function render(time) {
    if (!layout) return;
    var satT = reduceMotion.matches ? 1.15 : (time / 1000) * (Math.PI * 2 / 13.5);
    var satPoint = placeBody(craft, layout.satOrbit, satT, 1);
    var angle = heading(layout.satOrbit, satT) * 180 / Math.PI;
    craft.style.transform += " rotate(" + angle.toFixed(2) + "deg)";
    if (hitsSaturn(satPoint)) {
      craft.style.opacity = "0.35";
    }

    moons.forEach(function (moon) {
      var el = system.querySelector('.saturn-moon[data-moon="' + moon.id + '"]');
      if (!el) return;
      var t = moon.phase + (reduceMotion.matches ? 0 : (time / 1000) * (Math.PI * 2 / moon.period));
      placeBody(el, moonOrbit(layout.moonBase, moon), t, 1);
    });
  }

  function tick(now) {
    if (!running) return;
    if (!start) start = now;
    render(now - start);
    raf = window.requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  }

  function startLoop() {
    stop();
    measure();
    if (!layout) return;
    if (reduceMotion.matches) {
      render(0);
      return;
    }
    running = true;
    start = 0;
    raf = window.requestAnimationFrame(tick);
  }

  function onChange() {
    startLoop();
  }

  if (typeof desktop.addEventListener === "function") {
    desktop.addEventListener("change", onChange);
    reduceMotion.addEventListener("change", onChange);
  } else if (typeof desktop.addListener === "function") {
    desktop.addListener(onChange);
    reduceMotion.addListener(onChange);
  }

  window.addEventListener("resize", onChange);
  window.addEventListener("load", onChange);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(onChange);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else startLoop();
  });

  startLoop();
})();
