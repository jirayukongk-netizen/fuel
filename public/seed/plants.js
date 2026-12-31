// The plants: a seed, a sprout, leaves, a sapling, a little tree, and a tree in fruit for an idea that was made real.
// Flat shapes in two tones, so they sit on the dark cards like the rest of the app.
(function () {
  var LEAF = "#4ade80", SHADE = "#22a866", STEM = "#2fbf74", BARK = "#a9764f", BARK2 = "#8a5c3c", SEED = "#e8b06a", SEED2 = "#c98a45", FRUIT = "#fbbf24", SOIL = "#6d4c41", SOIL2 = "#825d50";
  function leaf(x, y, rot, s, flip) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + (flip ? -s : s) + " " + s + ") rotate(" + rot + ')">' +
      '<path d="M0 0C2-15 18-23 38-19C36-2 18 9 0 0Z" fill="' + LEAF + '"/><path d="M0 0C10-3 24-8 38-19C36-2 18 9 0 0Z" fill="' + SHADE + '"/></g>';
  }
  var stem = function (d, w) { return '<path d="' + d + '" stroke="' + STEM + '" stroke-width="' + w + '" fill="none" stroke-linecap="round"/>'; };
  var ball = function (x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'; };
  var fruit = function (x, y) { return ball(x, y, 5, FRUIT); };
  var trunk = '<path d="M44 108C47 94 47 84 46 66L56 66C55 84 56 95 60 108Z" fill="' + BARK + '"/><path d="M50 82C44 76 38 73 33 70M53 78C59 72 64 70 69 66" stroke="' + BARK2 + '" stroke-width="4" stroke-linecap="round" fill="none"/>';
  var canopy = ball(31, 56, 19, SHADE) + ball(71, 55, 19, SHADE) + ball(51, 50, 21, SHADE) + ball(38, 37, 20, LEAF) + ball(64, 35, 20, LEAF) + ball(51, 43, 17, LEAF);
  var STAGE = [
    '<g transform="translate(50 106) scale(1.45) translate(-50 -106) rotate(-24 50 98)"><ellipse cx="50" cy="97" rx="13" ry="9.500" fill="' + SEED + '"/><path d="M37 97C44 92 56 92 63 97A13 9.500 0 0 1 37 97Z" fill="' + SEED2 + '"/></g>',
    stem("M50 106C50 95 49 88 50 78", 5) + leaf(50, 79, 0, .8) + leaf(50, 80, -6, .62, 1),
    stem("M50 106C48 90 52 74 50 54", 5) + leaf(50, 86, 14, .78, 1) + leaf(50, 79, 10, .82) + leaf(50, 56, -8, .8) + leaf(50, 57, -10, .72, 1),
    stem("M50 106C46 84 54 60 50 34", 5) + leaf(49, 92, 18, .8) + leaf(49, 84, 16, .86, 1) + leaf(51, 70, 8, .92) + leaf(51, 62, 6, .88, 1) + leaf(51, 48, -2, .8) + leaf(50, 38, -14, .78, 1) + leaf(50, 35, -26, .72),
    trunk + canopy,
    trunk + canopy + fruit(30, 60) + fruit(47, 64) + fruit(70, 60) + fruit(58, 44) + fruit(37, 40) + fruit(74, 40)
  ];
  var mound = '<ellipse cx="50" cy="111" rx="27" ry="7" fill="' + SOIL + '"/><ellipse cx="46" cy="109" rx="16" ry="2.500" fill="' + SOIL2 + '"/>';
  window.PLANTS = {
    defs: "", // a page kept from before the flat look still asks for it
    names: ["Seed", "Sprout", "Leaves", "Sapling", "Little tree", "Made real"],
    svg: function (stage) { return '<svg viewBox="0 0 100 120" aria-hidden="true">' + (stage === 0 ? STAGE[0] + mound : mound + '<g class="sway">' + STAGE[stage] + "</g>") + "</svg>"; }
  };
})();
