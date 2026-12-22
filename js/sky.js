(function () {
  if (document.body.classList.contains("page-home")) return;

  var sky = document.querySelector(".starfield-sky");
  var figures = document.querySelector(".starfield-figures");
  if (!sky || !figures) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var lastWidth = 0;
  var lastHeight = 0;
  var scheduled = false;

  function mulberry32(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6d2b79f5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function starFill(rand, opacity) {
    var tint = rand();
    var alpha = opacity.toFixed(2);
    if (tint > 0.9) return "rgba(232, 204, 148, " + alpha + ")";
    if (tint > 0.62) return "rgba(186, 214, 240, " + alpha + ")";
    return "rgba(226, 234, 242, " + alpha + ")";
  }

  function pageSize() {
    var field = document.querySelector(".starfield");
    var width = field && field.clientWidth ? field.clientWidth : document.documentElement.clientWidth;
    return {
      width: Math.max(width, 320),
      height: Math.max(document.documentElement.scrollHeight, window.innerHeight)
    };
  }

  function setSvgSize(svg, width, height) {
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));
  }

  function paintStars(width, height) {
    var rand = mulberry32(20261222);
    var cell = Math.max(52, width / 16);
    var cols = Math.max(8, Math.round(width / cell));
    var rows = Math.max(8, Math.round(height / cell));
    var markup = "";
    var i;
    var col;
    var row;
    var x;
    var y;
    var radius;
    var opacity;
    var inTextColumn;
    var twinkle;

    setSvgSize(sky, width, height);

    for (row = 0; row < rows; row++) {
      for (col = 0; col < cols; col++) {
        i = row * cols + col;
        x = ((col + 0.12 + rand() * 0.76) / cols) * width;
        y = ((row + 0.1 + rand() * 0.8) / rows) * height;
        radius = 0.5 + rand() * 1.0;
        opacity = 0.18 + rand() * 0.47;
        inTextColumn = x > width * 0.16 && x < width * 0.78;
        if (inTextColumn) opacity = Math.min(opacity, 0.42);
        if (radius > 1.25) opacity = Math.min(opacity, 0.52);
        twinkle = !reduceMotion.matches && !inTextColumn && rand() > 0.86;
        markup +=
          '<circle cx="' +
          x.toFixed(1) +
          '" cy="' +
          y.toFixed(1) +
          '" r="' +
          radius.toFixed(2) +
          '" fill="' +
          starFill(rand, opacity) +
          '"' +
          (twinkle ? ' class="star-twinkle"' : "") +
          "/>";
      }
    }

    sky.innerHTML = markup;
  }

  function raHours(h, m, s) {
    return h + m / 60 + s / 3600;
  }

  function decDeg(sign, d, m, s) {
    return sign * (d + m / 60 + s / 3600);
  }

  function star(h, m, s, sign, d, dm, ds, mag) {
    return { ra: raHours(h, m, s), dec: decDeg(sign, d, dm, ds), mag: mag };
  }

  var CONSTELLATIONS = [
    {
      name: "cygnus",
      stars: [
        star(20, 41, 25.91, 1, 45, 16, 49.2, 1.25),
        star(20, 22, 13.7, 1, 40, 15, 24.1, 2.23),
        star(20, 46, 12.43, 1, 33, 58, 10.0, 2.48),
        star(19, 44, 58.44, 1, 45, 7, 50.5, 2.86),
        star(19, 30, 43.29, 1, 27, 57, 34.9, 3.05)
      ],
      lines: [
        [0, 1],
        [1, 4],
        [3, 1],
        [1, 2]
      ]
    },
    {
      name: "lyra",
      stars: [
        star(18, 36, 56.19, 1, 38, 46, 58.8, 0.03),
        star(18, 44, 46.34, 1, 37, 36, 18.2, 4.34),
        star(18, 54, 30.29, 1, 36, 53, 55.0, 4.22),
        star(18, 58, 56.62, 1, 32, 41, 22.4, 3.25),
        star(18, 50, 4.79, 1, 33, 21, 45.6, 3.52)
      ],
      lines: [
        [0, 1],
        [0, 2],
        [1, 4],
        [4, 3],
        [3, 2],
        [2, 1]
      ]
    },
    {
      name: "scorpius",
      stars: [
        star(16, 5, 26.23, -1, 19, 48, 19.4, 2.62),
        star(16, 0, 20.01, -1, 22, 37, 17.8, 2.29),
        star(15, 58, 51.12, -1, 26, 6, 50.6, 2.89),
        star(16, 21, 11.32, -1, 25, 35, 33.9, 2.9),
        star(16, 29, 24.47, -1, 26, 25, 55.0, 0.91),
        star(16, 35, 52.96, -1, 28, 12, 57.5, 2.82),
        star(16, 50, 10.24, -1, 34, 17, 33.4, 2.29),
        star(16, 51, 52.24, -1, 38, 2, 50.4, 3.0),
        star(16, 54, 35.11, -1, 42, 21, 38.7, 3.62),
        star(17, 12, 9.18, -1, 43, 14, 18.6, 3.32),
        star(17, 37, 19.13, -1, 42, 59, 52.2, 1.86),
        star(17, 42, 29.28, -1, 39, 1, 47.7, 2.39),
        star(17, 33, 36.53, -1, 37, 6, 13.5, 1.62),
        star(17, 30, 45.84, -1, 37, 17, 44.7, 2.7)
      ],
      lines: [
        [0, 1],
        [1, 2],
        [1, 3],
        [3, 4],
        [4, 5],
        [5, 6],
        [6, 7],
        [7, 8],
        [8, 9],
        [9, 10],
        [10, 11],
        [11, 12],
        [12, 13]
      ]
    },
    {
      name: "leo",
      stars: [
        star(9, 45, 51.1, 1, 23, 46, 27.4, 2.97),
        star(9, 52, 45.96, 1, 26, 0, 25.5, 3.88),
        star(10, 16, 41.4, 1, 23, 25, 2.4, 3.43),
        star(10, 19, 58.16, 1, 19, 50, 30.7, 2.37),
        star(10, 7, 19.95, 1, 16, 45, 45.6, 3.48),
        star(10, 8, 22.46, 1, 11, 58, 1.9, 1.36),
        star(11, 14, 6.41, 1, 20, 31, 26.5, 2.56),
        star(11, 14, 14.44, 1, 15, 25, 47.1, 3.33),
        star(11, 49, 3.88, 1, 14, 34, 20.4, 2.14)
      ],
      lines: [
        [1, 0],
        [0, 5],
        [5, 4],
        [4, 3],
        [3, 2],
        [2, 1],
        [3, 6],
        [6, 8],
        [8, 7],
        [7, 5]
      ]
    },
    {
      name: "taurus",
      stars: [
        star(4, 35, 55.2, 1, 16, 30, 35.1, 0.87),
        star(4, 28, 36.93, 1, 19, 10, 49.9, 3.53),
        star(4, 19, 47.53, 1, 15, 37, 39.7, 3.65),
        star(4, 28, 39.67, 1, 15, 52, 15.4, 3.4),
        star(5, 26, 17.5, 1, 28, 36, 28.3, 1.65),
        star(5, 37, 38.68, 1, 21, 8, 33.3, 2.97),
        star(4, 0, 40.82, 1, 12, 29, 25.4, 3.41)
      ],
      lines: [
        [6, 2],
        [2, 0],
        [0, 3],
        [3, 1],
        [1, 0],
        [0, 4],
        [0, 5]
      ]
    },
    {
      name: "gemini",
      stars: [
        star(7, 34, 36.0, 1, 31, 53, 19.1, 1.9),
        star(7, 45, 19.36, 1, 28, 1, 34.7, 1.16),
        star(6, 43, 55.93, 1, 25, 7, 52.2, 3.06),
        star(6, 22, 57.59, 1, 22, 30, 49.9, 2.87),
        star(6, 14, 52.7, 1, 22, 30, 24.6, 3.31),
        star(6, 37, 42.7, 1, 16, 23, 57.9, 1.93),
        star(6, 45, 17.43, 1, 12, 53, 45.8, 3.35),
        star(7, 20, 7.39, 1, 21, 58, 56.4, 3.5),
        star(7, 4, 6.54, 1, 20, 34, 13.1, 4.01)
      ],
      lines: [
        [0, 1],
        [0, 2],
        [2, 3],
        [3, 4],
        [1, 7],
        [7, 8],
        [8, 5],
        [5, 6],
        [2, 8]
      ]
    },
    {
      name: "perseus",
      stars: [
        star(2, 50, 41.79, 1, 55, 53, 43.9, 3.77),
        star(3, 4, 47.79, 1, 53, 30, 23.2, 2.91),
        star(3, 24, 19.35, 1, 49, 51, 40.5, 1.79),
        star(3, 42, 55.48, 1, 47, 47, 15.6, 3.01),
        star(3, 57, 51.22, 1, 40, 0, 37.0, 2.9),
        star(3, 54, 7.92, 1, 31, 53, 1.2, 2.84),
        star(3, 8, 10.13, 1, 40, 57, 20.3, 2.09),
        star(3, 5, 10.5, 1, 38, 50, 25.9, 3.32)
      ],
      lines: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [2, 6],
        [6, 7]
      ]
    },
    {
      name: "pegasus",
      stars: [
        star(23, 4, 45.62, 1, 15, 12, 19.3, 2.49),
        star(23, 3, 46.33, 1, 28, 4, 56.8, 2.44),
        star(0, 8, 23.3, 1, 29, 5, 26.0, 2.07),
        star(0, 13, 14.15, 1, 15, 11, 1.0, 2.83),
        star(22, 43, 0.13, 1, 30, 13, 16.7, 2.93),
        star(22, 50, 0.1, 1, 24, 36, 6.1, 3.51),
        star(21, 44, 11.14, 1, 9, 52, 30.0, 2.38),
        star(22, 41, 27.67, 1, 10, 49, 53.0, 3.41),
        star(22, 10, 12.0, 1, 6, 11, 52.3, 3.52)
      ],
      lines: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [1, 4],
        [4, 5],
        [5, 1],
        [0, 7],
        [7, 8],
        [8, 6]
      ]
    },
    {
      name: "cassiopeia",
      stars: [
        star(0, 9, 10.09, 1, 59, 9, 0.8, 2.28),
        star(0, 40, 30.39, 1, 56, 32, 14.7, 2.24),
        star(0, 56, 42.5, 1, 60, 43, 0.3, 2.47),
        star(1, 25, 48.6, 1, 60, 14, 7.5, 2.68),
        star(1, 54, 23.68, 1, 63, 40, 12.5, 3.35)
      ],
      lines: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4]
      ]
    },
    {
      name: "orion",
      stars: [
        star(5, 55, 10.31, 1, 7, 24, 25.4, 0.5),
        star(5, 25, 7.86, 1, 6, 20, 58.9, 1.64),
        star(5, 35, 8.28, 1, 9, 56, 3.0, 3.39),
        star(5, 32, 0.4, -1, 0, 17, 56.7, 2.23),
        star(5, 36, 12.81, -1, 1, 12, 6.9, 1.69),
        star(5, 40, 45.53, -1, 1, 56, 33.3, 1.77),
        star(5, 47, 45.39, -1, 9, 40, 10.6, 2.06),
        star(5, 14, 32.27, -1, 8, 12, 5.9, 0.13)
      ],
      lines: [
        [0, 2],
        [2, 1],
        [0, 3],
        [1, 5],
        [3, 4],
        [4, 5],
        [3, 7],
        [5, 6],
        [6, 7]
      ]
    },
    {
      name: "dipper",
      stars: [
        star(11, 3, 43.67, 1, 61, 45, 3.7, 1.79),
        star(11, 1, 50.48, 1, 56, 22, 56.7, 2.37),
        star(11, 53, 49.85, 1, 53, 41, 41.1, 2.44),
        star(12, 15, 25.56, 1, 57, 1, 57.4, 3.31),
        star(12, 54, 1.75, 1, 55, 57, 35.4, 1.77),
        star(13, 23, 55.54, 1, 54, 55, 31.3, 2.27),
        star(13, 47, 32.44, 1, 49, 18, 47.8, 1.86)
      ],
      lines: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [3, 4],
        [4, 5],
        [5, 6]
      ]
    }
  ];

  function unwrapRa(stars) {
    var ras = stars.map(function (item) {
      return item.ra;
    });
    var min = Math.min.apply(null, ras);
    var max = Math.max.apply(null, ras);
    if (max - min <= 12) return stars;
    return stars.map(function (item) {
      return {
        ra: item.ra < 12 ? item.ra + 24 : item.ra,
        dec: item.dec,
        mag: item.mag
      };
    });
  }

  function projectStars(stars) {
    var prepared = unwrapRa(stars);
    var ra0 = 0;
    var dec0 = 0;
    var i;
    for (i = 0; i < prepared.length; i++) {
      ra0 += prepared[i].ra;
      dec0 += prepared[i].dec;
    }
    ra0 /= prepared.length;
    dec0 /= prepared.length;
    var cosd = Math.cos((dec0 * Math.PI) / 180);
    return prepared.map(function (item) {
      return {
        x: -(item.ra - ra0) * 15 * cosd,
        y: -(item.dec - dec0),
        mag: item.mag
      };
    });
  }

  function starRadius(mag) {
    var radius = 2.55 - mag * 0.22;
    if (radius < 1.15) return 1.15;
    if (radius > 2.7) return 2.7;
    return radius;
  }

  function figureMarkup(figure, originX, originY, boxW, boxH) {
    var projected = projectStars(figure.stars);
    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;
    var i;
    var pad = 8;
    for (i = 0; i < projected.length; i++) {
      if (projected[i].x < minX) minX = projected[i].x;
      if (projected[i].y < minY) minY = projected[i].y;
      if (projected[i].x > maxX) maxX = projected[i].x;
      if (projected[i].y > maxY) maxY = projected[i].y;
    }
    var spanX = Math.max(maxX - minX, 0.001);
    var spanY = Math.max(maxY - minY, 0.001);
    var scale = Math.min((boxW - pad * 2) / spanX, (boxH - pad * 2) / spanY);
    var usedW = spanX * scale;
    var usedH = spanY * scale;
    var offsetX = originX + (boxW - usedW) / 2;
    var offsetY = originY + (boxH - usedH) / 2;
    var points = projected.map(function (item) {
      return {
        x: offsetX + (item.x - minX) * scale,
        y: offsetY + (item.y - minY) * scale,
        mag: item.mag
      };
    });
    var markup = '<g class="constellation-figure constellation-' + figure.name + '">';
    for (i = 0; i < figure.lines.length; i++) {
      var a = points[figure.lines[i][0]];
      var b = points[figure.lines[i][1]];
      markup +=
        '<path d="M' +
        a.x.toFixed(1) +
        " " +
        a.y.toFixed(1) +
        " L" +
        b.x.toFixed(1) +
        " " +
        b.y.toFixed(1) +
        '"/>';
    }
    for (i = 0; i < points.length; i++) {
      markup +=
        '<circle cx="' +
        points[i].x.toFixed(1) +
        '" cy="' +
        points[i].y.toFixed(1) +
        '" r="' +
        starRadius(points[i].mag).toFixed(2) +
        '"/>';
    }
    markup += "</g>";
    return markup;
  }

  function paintFigures(width, height) {
    setSvgSize(figures, width, height);
    if (width < 1200) {
      figures.innerHTML = "";
      return;
    }

    var wrap = document.querySelector(".wrap");
    var wrapRect = wrap ? wrap.getBoundingClientRect() : { left: width * 0.12, right: width * 0.88 };
    var leftMargin = wrapRect.left;
    var rightMargin = width - wrapRect.right;
    var margin = Math.min(leftMargin, rightMargin);
    if (margin < 72) {
      figures.innerHTML = "";
      return;
    }

    var box = Math.min(margin - 18, 148);
    var slot = Math.max(box + 86, 420);
    var top = 92;
    var usable = Math.max(height - top - 80, slot);
    var count = Math.max(2, Math.floor(usable / slot) + 1);
    var markup = "";
    var i;
    var side;
    var originX;
    var originY;
    var figure;

    for (i = 0; i < count; i++) {
      figure = CONSTELLATIONS[i % CONSTELLATIONS.length];
      side = i % 2 === 0 ? "left" : "right";
      originX = side === "left" ? Math.max(8, (leftMargin - box) / 2) : wrapRect.right + Math.max(8, (rightMargin - box) / 2);
      originY = top + i * ((usable - box) / Math.max(count - 1, 1));
      if (originY + box > height - 24) originY = height - box - 24;
      markup += figureMarkup(figure, originX, originY, box, box);
    }

    figures.innerHTML = markup;
  }

  function paint(force) {
    var size = pageSize();
    if (!force && size.width === lastWidth && size.height === lastHeight) return;
    lastWidth = size.width;
    lastHeight = size.height;
    paintStars(size.width, size.height);
    paintFigures(size.width, size.height);
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(function () {
      scheduled = false;
      paint(false);
    });
  }

  paint(true);
  window.addEventListener("resize", schedule);
  window.addEventListener("load", schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  if (typeof reduceMotion.addEventListener === "function") {
    reduceMotion.addEventListener("change", function () {
      paint(true);
    });
  }
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(schedule).observe(document.body);
  }
})();
