// The plants: a seed, a sprout, leaves, a sapling, a little tree, and a tree in fruit for an idea that was made real.
(function () {
  var DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<linearGradient id="gLeaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9f56b"/><stop offset=".5" stop-color="#6fcf3a"/><stop offset="1" stop-color="#2c8f34"/></linearGradient>' +
    '<linearGradient id="gStem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a5e04f"/><stop offset="1" stop-color="#3b9437"/></linearGradient>' +
    '<linearGradient id="gBark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b27a48"/><stop offset=".45" stop-color="#8a5a33"/><stop offset="1" stop-color="#53321b"/></linearGradient>' +
    '<radialGradient id="gCan" cx=".35" cy=".25" r=".85"><stop offset="0" stop-color="#d3f77a"/><stop offset=".45" stop-color="#6cc83e"/><stop offset="1" stop-color="#21792f"/></radialGradient>' +
    '<radialGradient id="gSeed" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#ffe3a8"/><stop offset=".5" stop-color="#d99a4e"/><stop offset="1" stop-color="#7d4a1f"/></radialGradient>' +
    '<radialGradient id="gFruit" cx=".35" cy=".28" r=".8"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffc531"/><stop offset="1" stop-color="#e07a12"/></radialGradient>' +
    '<linearGradient id="gSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a37"/><stop offset="1" stop-color="#4d2d1a"/></linearGradient></defs></svg>';
  function leaf(x, y, rot, s, flip) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + (flip ? -s : s) + " " + s + ") rotate(" + rot + ')">' +
      '<path d="M0 0C2-15 18-23 38-19C36-2 18 9 0 0Z" fill="url(#gLeaf)"/><path d="M0 0C10-3 24-8 38-19C36-2 18 9 0 0Z" fill="#1c7a30" opacity=".28"/>' +
      '<path d="M2-1C13-5 24-10 34-17" stroke="#f3ffc9" stroke-width="1.3" fill="none" opacity=".75" stroke-linecap="round"/><path d="M5-9C10-15 17-18 24-18.500" stroke="#fff" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/></g>';
  }
  var stem = function (d, w) { return '<path d="' + d + '" stroke="url(#gStem)" stroke-width="' + w + '" fill="none" stroke-linecap="round"/><path d="' + d + '" stroke="#e9ffb0" stroke-width="' + w / 4 + '" fill="none" stroke-linecap="round" opacity=".6" transform="translate(-' + w / 5 + ' 0)"/>'; };
  var ball = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#gCan)"/>'; };
  var shine = function (x, y, a, b) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="#fff" opacity=".35" transform="rotate(-28 ' + x + " " + y + ')"/>'; };
  var fruit = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="5.500" fill="url(#gFruit)"/><circle cx="' + (x - 1.7) + '" cy="' + (y - 2) + '" r="1.400" fill="#fff" opacity=".9"/>'; };
  var trunk = '<path d="M44 108C47 94 47 84 46 66L56 66C55 84 56 95 60 108Z" fill="url(#gBark)"/><path d="M50 82C44 76 38 73 33 70M53 78C59 72 64 70 69 66" stroke="#7a4d2b" stroke-width="4" stroke-linecap="round" fill="none"/>';
  var canopy = ball(31, 56, 19) + ball(71, 55, 19) + ball(38, 36, 20) + ball(64, 34, 20) + ball(51, 48, 22) + shine(33, 26, 9, 5) + shine(24, 48, 6, 3.500);
  var STAGE = [
    '<g transform="translate(50 106) scale(1.45) translate(-50 -106) rotate(-24 50 98)"><ellipse cx="50" cy="97" rx="13" ry="9.500" fill="url(#gSeed)"/><path d="M39 96C45 91 55 91 61 96" stroke="#7d4a1f" stroke-width="1.200" fill="none" opacity=".55"/><ellipse cx="45" cy="92.500" rx="4.500" ry="2" fill="#fff" opacity=".6"/></g>',
    stem("M50 106C50 95 49 88 50 78", 5) + leaf(50, 79, 0, .8) + leaf(50, 80, -6, .62, 1),
    stem("M50 106C48 90 52 74 50 54", 5) + leaf(50, 86, 14, .78, 1) + leaf(50, 79, 10, .82) + leaf(50, 56, -8, .8) + leaf(50, 57, -10, .72, 1),
    stem("M50 106C46 84 54 60 50 34", 6) + leaf(49, 92, 18, .8) + leaf(49, 84, 16, .86, 1) + leaf(51, 70, 8, .92) + leaf(51, 62, 6, .88, 1) + leaf(51, 48, -2, .8) + leaf(50, 38, -14, .78, 1) + leaf(50, 35, -26, .72),
    trunk + canopy,
    trunk + canopy + fruit(30, 60) + fruit(47, 64) + fruit(70, 60) + fruit(58, 44) + fruit(37, 40) + fruit(74, 40)
  ];
  var mound = '<ellipse cx="50" cy="111" rx="27" ry="8" fill="url(#gSoil)"/><ellipse cx="42" cy="107" rx="11" ry="2" fill="#c79468" opacity=".45"/><circle cx="66" cy="110" r="1.600" fill="#c08c60"/><circle cx="35" cy="112" r="1.300" fill="#c08c60"/>';
  window.PLANTS = {
    defs: DEFS, names: ["Seed", "Sprout", "Leaves", "Sapling", "Little tree", "Made real"],
    svg: function (stage) { return '<svg viewBox="0 0 100 120" aria-hidden="true">' + (stage === 0 ? STAGE[0] + mound.replace("<ellipse", '<ellipse class="m"') : mound + '<g class="sway">' + STAGE[stage] + "</g>") + "</svg>"; }
  };
})();
