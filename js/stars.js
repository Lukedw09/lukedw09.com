(function () {
  var svg = document.querySelector(".page-home .starfield-sky");
  if (!svg) return;

  var STAR_COUNT = 260;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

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

  function paint() {
    var width = Math.max(document.documentElement.clientWidth, 320);
    var height = Math.max(document.documentElement.scrollHeight, window.innerHeight);
    var rand = mulberry32(20261222);
    var cols = 16;
    var rows = Math.ceil(STAR_COUNT / cols);
    var markup = "";

    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));

    for (var i = 0; i < STAR_COUNT; i++) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      var x = ((col + 0.12 + rand() * 0.76) / cols) * width;
      var y = ((row + 0.1 + rand() * 0.8) / rows) * height;
      var radius = 0.5 + rand() * 1.0;
      var opacity = 0.18 + rand() * 0.47;
      var inTextColumn = x > width * 0.16 && x < width * 0.78;
      if (inTextColumn) opacity = Math.min(opacity, 0.46);
      if (radius > 1.25) opacity = Math.min(opacity, 0.55);
      var twinkle = !inTextColumn && rand() > 0.86;
      markup += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + radius.toFixed(2) + '" fill="' + starFill(rand, opacity) + '"' + (twinkle ? ' class="star-twinkle"' : "") + "/>";
    }

    svg.innerHTML = markup;
  }

  paint();
  window.addEventListener("resize", paint);
  window.addEventListener("load", paint);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
  if (typeof reduceMotion.addEventListener === "function") {
    reduceMotion.addEventListener("change", paint);
  }
})();
