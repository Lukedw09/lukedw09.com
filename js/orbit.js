(function () {
  var system = document.querySelector(".saturn-system");
  var moonField = document.querySelector(".moon-field");
  var copy = document.querySelector(".page-home .hero-copy");
  var list = document.querySelector(".page-home .project-index");
  var mavicRow = document.querySelector(".row-mavic");
  var satRow = document.querySelector(".row-satpass");
  var planetRow = document.querySelector(".row-planetwatch");
  var saturn = system && system.querySelector(".saturn-body");
  var craft = system && system.querySelector(".sat-craft");
  if (!system || !moonField || !copy || !list || !mavicRow || !satRow || !planetRow || !saturn || !craft) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var desktop = window.matchMedia("(min-width: 1100px)");
  var moonSvg = moonField.querySelector(".moon-orbits");
  var backSvg = system.querySelector(".orbit-back");
  var frontSvg = system.querySelector(".orbit-front");
  var moons = [
    { id: "dione", rx: 0.78, ry: 0.14, period: 22, phase: 1.05, rest: 1.05, size: 20 },
    { id: "rhea", rx: 0.8, ry: 0.64, period: 34, phase: -0.25, rest: -0.25, size: 28 },
    { id: "titan", rx: 1, ry: 1, period: 48, phase: -0.72, rest: -0.72, size: 34 }
  ];

  var layout = null;
  var raf = 0;
  var start = 0;
  var running = false;
  var textNodes = [];

  function visible() {
    return desktop.matches;
  }

  function solveKepler(meanAnomaly, eccentricity) {
    var E = meanAnomaly;
    for (var i = 0; i < 8; i++) {
      var delta = E - eccentricity * Math.sin(E) - meanAnomaly;
      E -= delta / (1 - eccentricity * Math.cos(E));
    }
    return E;
  }

  function keplerPoint(orbit, meanAnomaly) {
    var E = solveKepler(meanAnomaly, orbit.e);
    var x = orbit.a * (orbit.e - Math.cos(E));
    var y = orbit.b * Math.sin(E);
    var c = Math.cos(orbit.rot);
    var s = Math.sin(orbit.rot);
    var dx = -orbit.a * Math.sin(E);
    var dy = orbit.b * Math.cos(E);
    return {
      x: orbit.fx + x * c - y * s,
      y: orbit.fy + x * s + y * c,
      depth: Math.sin(E),
      tx: dx * c - dy * s,
      ty: dx * s + dy * c,
      E: E
    };
  }

  function keplerHeading(orbit, meanAnomaly) {
    var p = keplerPoint(orbit, meanAnomaly);
    return Math.atan2(p.ty, p.tx);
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

  function setSvgSize(svg, width, height) {
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.setAttribute("width", width);
    svg.setAttribute("height", height);
  }

  function moonOrbit(moon) {
    return {
      cx: layout.moonCx,
      cy: layout.moonCy,
      rx: layout.moonRx * moon.rx,
      ry: layout.moonRy * moon.ry,
      rot: -16 * Math.PI / 180
    };
  }

  function collectText() {
    textNodes = Array.prototype.slice.call(
      document.querySelectorAll(".page-home .project-index .idx, .page-home .project-index .name, .page-home .project-index .blurb, .page-home .ext-link, .page-home h1, .page-home .lede")
    );
  }

  function overlapsText(el) {
    var box = el.getBoundingClientRect();
    for (var i = 0; i < textNodes.length; i++) {
      var range = document.createRange();
      range.selectNodeContents(textNodes[i]);
      var text = range.getBoundingClientRect();
      if (!(box.right < text.left || text.right < box.left || box.bottom < text.top || text.bottom < box.top)) {
        return true;
      }
    }
    return false;
  }

  function measure() {
    if (!visible()) {
      layout = null;
      system.style.display = "none";
      moonField.style.display = "none";
      return;
    }

    var copyBox = copy.getBoundingClientRect();
    var listBox = list.getBoundingClientRect();
    var mavicBox = mavicRow.getBoundingClientRect();
    var satBox = satRow.getBoundingClientRect();
    var planetBox = planetRow.getBoundingClientRect();
    var saturnW = Math.min(132, Math.max(96, listBox.left - 28));
    var saturnH = saturnW * (310 / 720);
    var saturnScreenLeft = Math.max(10, listBox.left - saturnW - 8);
    var saturnScreenTop = planetBox.top + (planetBox.height - saturnH) * 0.5;
    var moonCxScreen = saturnScreenLeft + saturnW * 0.5;
    var moonCyScreen = saturnScreenTop + saturnH * 0.52;

    var title = planetRow.querySelector(".name");
    var titleRange = document.createRange();
    titleRange.selectNodeContents(title);
    var titleLeft = titleRange.getBoundingClientRect().left;
    saturnW = Math.min(saturnW, Math.max(88, titleLeft - 28));
    saturnH = saturnW * (310 / 720);
    var focusX = Math.min(titleLeft - saturnW * 0.5 - 10, Math.max(saturnW * 0.5 + 16, listBox.left - saturnW * 0.35));
    var orbitRight = Math.min(window.innerWidth - 16, listBox.right + Math.max(88, Math.min(250, window.innerWidth - listBox.right - 18)));
    var clearance = saturnW * 0.28 + 28;
    var semiMajor = ((orbitRight - focusX) + clearance) / 2;
    var eccentricity = 1 - clearance / semiMajor;
    var semiMinor = semiMajor * Math.sqrt(Math.max(0.05, 1 - eccentricity * eccentricity));
    var orbitCy = (satBox.top + planetBox.bottom) / 2;
    var orbitTop = orbitCy - semiMinor;
    var orbitBottom = orbitCy + semiMinor;
    var orbitLeft = focusX - clearance;
    if (eccentricity <= 0.2 || eccentricity >= 0.92 || orbitRight - orbitLeft < saturnW + 180) {
      layout = null;
      system.style.display = "none";
      moonField.style.display = "none";
      return;
    }

    var moonRx = Math.min(window.innerWidth - moonCxScreen - 28, Math.max(listBox.right - moonCxScreen + 120, 300));
    var moonRy = Math.max(240, moonCyScreen - (mavicBox.top + 10));
    var footer = document.querySelector(".site-footer");
    var footerTop = footer ? footer.getBoundingClientRect().top : orbitBottom + 40;
    var topScreen = Math.min(orbitTop, mavicBox.top - 8);
    var bottomScreen = Math.min(footerTop - 6, Math.max(orbitBottom + 8, moonCyScreen + 70));
    var leftScreen = Math.min(orbitLeft, moonCxScreen - moonRx - 20, 4);
    var rightScreen = Math.max(orbitRight, moonCxScreen + moonRx + 20);
    leftScreen = Math.max(0, leftScreen);
    rightScreen = Math.min(window.innerWidth, rightScreen);

    var width = rightScreen - leftScreen;
    var height = bottomScreen - topScreen;
    system.style.display = "block";
    moonField.style.display = "block";
    system.style.left = (leftScreen - copyBox.left) + "px";
    system.style.top = (topScreen - copyBox.top) + "px";
    system.style.width = width + "px";
    system.style.height = height + "px";
    moonField.style.left = system.style.left;
    moonField.style.top = system.style.top;
    moonField.style.width = system.style.width;
    moonField.style.height = system.style.height;

    saturn.style.width = saturnW + "px";
    saturn.style.left = (saturnScreenLeft - leftScreen) + "px";
    saturn.style.top = (saturnScreenTop - topScreen) + "px";

    var orbitCx = focusX + semiMajor * eccentricity;
    saturnScreenLeft = focusX - saturnW * 0.5;
    saturnScreenTop = orbitCy - saturnH * 0.52;
    saturn.style.left = (saturnScreenLeft - leftScreen) + "px";
    saturn.style.top = (saturnScreenTop - topScreen) + "px";
    moonCxScreen = focusX;
    moonCyScreen = orbitCy;
    moonRx = Math.min(window.innerWidth - moonCxScreen - 28, Math.max(listBox.right - moonCxScreen + 120, 300));
    moonRy = Math.max(240, moonCyScreen - (mavicBox.top + 10));

    var satOrbit = {
      cx: orbitCx - leftScreen,
      cy: orbitCy - topScreen,
      rx: semiMajor,
      ry: semiMinor,
      rot: 0,
      a: semiMajor,
      b: semiMinor,
      e: eccentricity,
      fx: focusX - leftScreen,
      fy: orbitCy - topScreen
    };

    layout = {
      satOrbit: satOrbit,
      moonCx: moonCxScreen - leftScreen,
      moonCy: moonCyScreen - topScreen,
      moonRx: moonRx,
      moonRy: moonRy,
      saturnBox: {
        cx: saturnScreenLeft - leftScreen + saturnW * 0.5,
        cy: saturnScreenTop - topScreen + saturnH * 0.52,
        rx: saturnW * 0.28,
        ry: saturnH * 0.42
      }
    };

    setSvgSize(moonSvg, width, height);
    setSvgSize(backSvg, width, height);
    setSvgSize(frontSvg, width, height);
    setPath(backSvg, ".orbit-sat-back", arcPath(satOrbit, 0, Math.PI, 72));
    setPath(frontSvg, ".orbit-sat-front", arcPath(satOrbit, Math.PI, Math.PI * 2, 72));

    moons.forEach(function (moon) {
      setPath(moonSvg, '.orbit-moon[data-moon="' + moon.id + '"]', arcPath(moonOrbit(moon), 0, Math.PI * 2, 96));
      var el = moonField.querySelector('.saturn-moon[data-moon="' + moon.id + '"]');
      if (el) {
        el.style.width = moon.size + "px";
        el.style.height = moon.size + "px";
      }
    });
    collectText();
  }

  function placeBody(el, orbit, t, extraScale) {
    var p = ellipsePoint(orbit, t);
    var front = p.depth >= 0;
    var depthScale = 0.82 + 0.18 * ((p.depth + 1) / 2);
    var scale = depthScale * (extraScale || 1);
    el.style.transform = "translate(" + p.x.toFixed(2) + "px," + p.y.toFixed(2) + "px) translate(-50%,-50%) scale(" + scale.toFixed(3) + ")";
    el.classList.toggle("is-behind", !front);
    el.classList.toggle("is-front", front);
    return p;
  }

  function nearSaturn(p) {
    if (!layout) return false;
    var box = layout.saturnBox;
    var dx = (p.x - box.cx) / (box.rx + 36);
    var dy = (p.y - box.cy) / (box.ry + 28);
    return dx * dx + dy * dy < 1.8;
  }

  function hitsSaturn(p) {
    if (!layout) return false;
    var box = layout.saturnBox;
    var dx = (p.x - box.cx) / box.rx;
    var dy = (p.y - box.cy) / box.ry;
    return dx * dx + dy * dy < 1.05;
  }

  function render(time) {
    if (!layout) return;
    var satM = reduceMotion.matches ? 2.4 : (time / 1000) * (Math.PI * 2 / 28);
    var satPoint = keplerPoint(layout.satOrbit, satM);
    var satFront = satPoint.depth >= 0;
    var satScale = 0.86 + 0.14 * ((satPoint.depth + 1) / 2);
    craft.style.transform = "translate(" + satPoint.x.toFixed(2) + "px," + satPoint.y.toFixed(2) + "px) translate(-50%,-50%) scale(" + satScale.toFixed(3) + ") rotate(" + (keplerHeading(layout.satOrbit, satM) * 180 / Math.PI).toFixed(2) + "deg)";
    craft.classList.toggle("is-behind", !satFront);
    craft.classList.toggle("is-front", satFront);
    var behindSaturn = satPoint.depth < 0 && nearSaturn(satPoint);
    craft.classList.toggle("is-behind", behindSaturn);
    craft.classList.toggle("is-front", !behindSaturn);
    craft.style.opacity = behindSaturn ? "0.62" : "1";
    if (hitsSaturn(satPoint)) craft.style.opacity = "0.4";

    moons.forEach(function (moon) {
      var el = moonField.querySelector('.saturn-moon[data-moon="' + moon.id + '"]');
      if (!el) return;
      var t = (reduceMotion.matches ? moon.rest : moon.phase + (time / 1000) * (Math.PI * 2 / moon.period));
      placeBody(el, moonOrbit(moon), t, 1);
      var dim = overlapsText(el);
      el.classList.toggle("is-dim", dim);
      el.style.opacity = dim ? "0.64" : "0.98";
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

  if (typeof desktop.addEventListener === "function") {
    desktop.addEventListener("change", startLoop);
    reduceMotion.addEventListener("change", startLoop);
  } else if (typeof desktop.addListener === "function") {
    desktop.addListener(startLoop);
    reduceMotion.addListener(startLoop);
  }

  window.addEventListener("resize", startLoop);
  window.addEventListener("load", startLoop);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(startLoop);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else startLoop();
  });

  startLoop();
})();
