(function () {
  var system = document.querySelector(".saturn-system");
  var copy = document.querySelector(".page-home .hero-copy");
  var list = document.querySelector(".page-home .project-index");
  var satRow = document.querySelector(".row-satpass");
  var planetRow = document.querySelector(".row-planetwatch");
  var lowerRow = document.querySelector(".row-differentialequations") || planetRow;
  var saturn = system && system.querySelector(".saturn-body");
  var craft = system && system.querySelector(".sat-craft");
  if (!system || !copy || !list || !satRow || !planetRow || !lowerRow || !saturn || !craft) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var desktop = window.matchMedia("(min-width: 1100px)");
  var backSvg = system.querySelector(".orbit-back");
  var frontSvg = system.querySelector(".orbit-front");
  var moons = [
    { id: "enceladus", radius: 0.545, period: 18, phase: 0.55, rest: 0.7, size: 5 },
    { id: "rhea", radius: 0.60, period: 26, phase: 2.45, rest: 2.7, size: 6.5 },
    { id: "titan", radius: 0.655, period: 38, phase: 4.55, rest: 4.9, size: 8 }
  ];

  var layout = null;
  var raf = 0;
  var start = 0;
  var running = false;
  var orbitPeriod = 28;
  var trailSeconds = 1.8;
  var trailSteps = 18;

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
    var dx = -orbit.a * Math.sin(E);
    var dy = orbit.b * Math.cos(E);
    return {
      x: orbit.fx + x,
      y: orbit.fy + y,
      depth: Math.sin(E),
      tx: dx,
      ty: dy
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
      depth: Math.sin(t)
    };
  }

  function setSvgSize(svg, width, height) {
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.setAttribute("width", width);
    svg.setAttribute("height", height);
  }

  function moonOrbit(moon) {
    return {
      cx: layout.saturnBox.cx,
      cy: layout.saturnBox.cy,
      rx: layout.saturnW * moon.radius,
      ry: layout.saturnH * moon.radius * 0.42,
      rot: -10 * Math.PI / 180
    };
  }

  function measure() {
    if (!visible()) {
      layout = null;
      system.style.display = "none";
      backSvg.replaceChildren();
      frontSvg.replaceChildren();
      return;
    }

    var copyBox = copy.getBoundingClientRect();
    var listBox = list.getBoundingClientRect();
    var satBox = satRow.getBoundingClientRect();
    var lowerBox = lowerRow.getBoundingClientRect();
    var clearLeft = planetRow.querySelector(".idx").getBoundingClientRect().left;
    var moonReach = 0.655;
    var edge = 8;
    var saturnW = Math.min(124, Math.max(84, listBox.left - 28));
    var fitW = (clearLeft - edge - 16) / (moonReach * 2);
    saturnW = Math.min(saturnW, Math.max(84, fitW));
    var saturnH = saturnW * (310 / 720);
    var minFocus = edge + saturnW * moonReach + 6;
    var maxFocus = clearLeft - 8 - saturnW * moonReach - 6;
    var focusX = Math.min(maxFocus, Math.max(minFocus, listBox.left - saturnW * 0.42));
    var orbitRight = Math.min(window.innerWidth - 16, listBox.right + Math.max(88, Math.min(250, window.innerWidth - listBox.right - 18)));
    var clearance = saturnW * 0.28 + 28;
    var semiMajor = ((orbitRight - focusX) + clearance) / 2;
    var eccentricity = 1 - clearance / semiMajor;
    var semiMinor = semiMajor * Math.sqrt(Math.max(0.05, 1 - eccentricity * eccentricity));
    var orbitCy = (satBox.top + lowerBox.bottom) / 2;
    var orbitTop = orbitCy - semiMinor;
    var orbitBottom = orbitCy + semiMinor;
    var orbitLeft = focusX - clearance;
    if (eccentricity <= 0.2 || eccentricity >= 0.92 || orbitRight - orbitLeft < saturnW + 180) {
      layout = null;
      system.style.display = "none";
      backSvg.replaceChildren();
      frontSvg.replaceChildren();
      return;
    }

    var leftScreen = Math.max(0, orbitLeft - 24);
    var rightScreen = Math.min(window.innerWidth, orbitRight + 24);
    var topScreen = orbitTop - 24;
    var bottomScreen = orbitBottom + 24;
    var width = rightScreen - leftScreen;
    var height = bottomScreen - topScreen;

    system.style.display = "block";
    system.style.left = (leftScreen - copyBox.left) + "px";
    system.style.top = (topScreen - copyBox.top) + "px";
    system.style.width = width + "px";
    system.style.height = height + "px";

    var orbitCx = focusX + semiMajor * eccentricity;
    var saturnScreenLeft = focusX - saturnW * 0.5;
    var saturnScreenTop = orbitCy - saturnH * 0.52;
    saturn.style.width = saturnW + "px";
    saturn.style.left = (saturnScreenLeft - leftScreen) + "px";
    saturn.style.top = (saturnScreenTop - topScreen) + "px";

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
      saturnW: saturnW,
      saturnH: saturnH,
      saturnBox: {
        cx: saturnScreenLeft - leftScreen + saturnW * 0.5,
        cy: saturnScreenTop - topScreen + saturnH * 0.52,
        rx: saturnW * 0.28,
        ry: saturnH * 0.42
      }
    };

    setSvgSize(backSvg, width, height);
    setSvgSize(frontSvg, width, height);
    backSvg.replaceChildren();
    frontSvg.replaceChildren();

    moons.forEach(function (moon) {
      var el = system.querySelector('.saturn-moon[data-moon="' + moon.id + '"]');
      if (el) {
        el.style.width = moon.size + "px";
        el.style.height = moon.size + "px";
      }
    });
  }

  function placeMoon(el, orbit, t) {
    var p = ellipsePoint(orbit, t);
    var front = p.depth >= 0;
    var scale = 0.86 + 0.14 * ((p.depth + 1) / 2);
    el.style.transform = "translate(" + p.x.toFixed(2) + "px," + p.y.toFixed(2) + "px) translate(-50%,-50%) scale(" + scale.toFixed(3) + ")";
    el.style.opacity = front ? "0.95" : "0.7";
    el.classList.toggle("is-behind", !front);
    el.classList.toggle("is-front", front);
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

  function satelliteAnomaly(time) {
    return reduceMotion.matches ? 2.4 : (time / 1000) * (Math.PI * 2 / orbitPeriod);
  }

  function trailSegment(orbit, fromM, toM) {
    var d = "";
    for (var i = 0; i <= 4; i++) {
      var p = keplerPoint(orbit, fromM + (toM - fromM) * (i / 4));
      d += (i === 0 ? "M" : "L") + p.x.toFixed(2) + " " + p.y.toFixed(2);
    }
    return d;
  }

  function drawTrail(time) {
    var orbit = layout.satOrbit;
    var headM = satelliteAnomaly(time);
    var span = (trailSeconds / orbitPeriod) * Math.PI * 2;
    backSvg.replaceChildren();
    frontSvg.replaceChildren();
    for (var i = 0; i < trailSteps; i++) {
      var fromM = headM - span * (1 - i / trailSteps);
      var toM = headM - span * (1 - (i + 1) / trailSteps);
      var mid = keplerPoint(orbit, (fromM + toM) / 2);
      var along = (i + 1) / trailSteps;
      var fade = Math.pow(along, 1.45);
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("class", "orbit-track sat-trail");
      path.setAttribute("d", trailSegment(orbit, fromM, toM));
      path.setAttribute("stroke", "rgba(244, 232, 196, " + (0.74 * fade).toFixed(3) + ")");
      path.setAttribute("stroke-width", (0.4 + 1.7 * fade).toFixed(2));
      (mid.depth < 0 ? backSvg : frontSvg).appendChild(path);
    }
  }

  function render(time) {
    if (!layout) return;
    var satM = satelliteAnomaly(time);
    var satPoint = keplerPoint(layout.satOrbit, satM);
    drawTrail(time);
    var satScale = 0.86 + 0.14 * ((satPoint.depth + 1) / 2);
    craft.style.transform = "translate(" + satPoint.x.toFixed(2) + "px," + satPoint.y.toFixed(2) + "px) translate(-50%,-50%) scale(" + satScale.toFixed(3) + ") rotate(" + (keplerHeading(layout.satOrbit, satM) * 180 / Math.PI).toFixed(2) + "deg)";
    var behindSaturn = satPoint.depth < 0 && nearSaturn(satPoint);
    craft.classList.toggle("is-behind", behindSaturn);
    craft.classList.toggle("is-front", !behindSaturn);
    craft.style.opacity = behindSaturn ? "0.62" : "1";
    if (hitsSaturn(satPoint)) craft.style.opacity = "0.4";

    moons.forEach(function (moon) {
      var el = system.querySelector('.saturn-moon[data-moon="' + moon.id + '"]');
      if (!el) return;
      var t = reduceMotion.matches ? moon.rest : moon.phase + (time / 1000) * (Math.PI * 2 / moon.period);
      placeMoon(el, moonOrbit(moon), t);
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
