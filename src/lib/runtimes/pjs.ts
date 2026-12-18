import type { RuntimeDefinition } from "./types";

function escapeScriptClose(code: string): string {
  return code.replace(/<\/script/gi, "<\\/script");
}

export const pjsRuntime: RuntimeDefinition = {
  id: "pjs",
  name: "Processing.js (KA JS)",
  shortName: "PJS",
  tagline: "Classic Khan Academy 2D canvas drawing, games & animations",
  badgeColor: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  accentHex: "#10b981",
  fileExtension: ".js",
  defaultWidth: 400,
  defaultHeight: 400,
  status: "active",
  starterCode: `// Welcome to SpinOff PJS!
// Classic Khan Academy Processing.js compatible canvas
var angle = 0;

draw = function() {
    background(15, 23, 42);

    // Glowing orbit rings
    noFill();
    stroke(56, 189, 248, 80);
    strokeWeight(2);
    ellipse(200, 200, 220, 220);
    ellipse(200, 200, 140, 140);

    // Rotating planet
    pushMatrix();
    translate(200, 200);
    rotate(angle);
    noStroke();
    fill(16, 185, 129);
    ellipse(110, 0, 26, 26);
    fill(250, 204, 21);
    ellipse(0, 0, 56, 56);
    popMatrix();

    // Interactive cursor spark
    fill(244, 114, 182, 200);
    noStroke();
    ellipse(mouseX, mouseY, 14, 14);

    fill(226, 232, 240);
    textSize(14);
    textAlign(CENTER, CENTER);
    text("Move your mouse & edit the code!", 200, 368);

    angle += 1.2;
};
`,
  docs: [
    {
      signature: "background(r, g, b)",
      description: "Fills the entire canvas with a solid color.",
      example: "background(15, 23, 42);",
    },
    {
      signature: "fill(r, g, b, [a])",
      description: "Sets the interior color for shapes and text.",
      example: "fill(16, 185, 129);",
    },
    {
      signature: "ellipse(x, y, w, h)",
      description: "Draws a circle or oval centered at (x, y).",
      example: "ellipse(200, 200, 80, 80);",
    },
    {
      signature: "rect(x, y, w, h, [radius])",
      description: "Draws a rectangle with optional rounded corners.",
      example: "rect(50, 50, 120, 80, 12);",
    },
    {
      signature: "draw = function() { ... }",
      description: "Runs every frame (~60 FPS) for animations and games.",
      example: "draw = function() {\n  background(20);\n  ellipse(mouseX, mouseY, 20, 20);\n};",
    },
    {
      signature: "noise(x, [y])",
      description: "Returns smooth Perlin-style noise between 0 and 1.",
      example: "var h = noise(x * 0.02) * 200;",
    },
  ],
  buildSandboxHtml(code, { width, height }) {
    const safeCode = escapeScriptClose(code);
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #0b1120;
    display: flex;
    align-items: center;
    justify-content: center;
    user-select: none;
  }
  canvas {
    display: block;
    background: #ffffff;
    box-shadow: 0 12px 40px rgba(0,0,0,0.45);
    max-width: 100%;
    max-height: 100%;
    image-rendering: auto;
  }
</style>
</head>
<body>
<canvas id="pjs-canvas" width="${width}" height="${height}"></canvas>
<script>
(function() {
  const canvas = document.getElementById("pjs-canvas");
  const ctx = canvas.getContext("2d");

  function post(type, payload) {
    try {
      window.parent.postMessage({ source: "spinoff-sandbox", type, payload }, "*");
    } catch (_) {}
  }

  // KA-compatible PJS global environment
  const W = ${width};
  const H = ${height};
  window.width = W;
  window.height = H;
  window.mouseX = W / 2;
  window.mouseY = H / 2;
  window.pmouseX = W / 2;
  window.pmouseY = H / 2;
  window.mouseIsPressed = false;
  window.mouseButton = 37;
  window.keyIsPressed = false;
  window.key = "";
  window.keyCode = 0;
  window.frameCount = 0;

  // Constants
  window.PI = Math.PI;
  window.TWO_PI = Math.PI * 2;
  window.HALF_PI = Math.PI / 2;
  window.QUARTER_PI = Math.PI / 4;
  window.CORNER = 0;
  window.CORNERS = 1;
  window.RADIUS = 2;
  window.CENTER = 3;
  window.LEFT = 37;
  window.UP = 38;
  window.RIGHT = 39;
  window.DOWN = 40;
  window.TOP = 101;
  window.BOTTOM = 102;
  window.BASELINE = 0;
  window.RGB = 1;
  window.HSB = 3;
  window.CLOSE = 2;
  window.OPEN = 1;
  window.ROUND = "round";
  window.SQUARE = "butt";
  window.PROJECT = "square";
  window.MITER = "miter";
  window.BEVEL = "bevel";

  let _fillEnabled = true;
  let _strokeEnabled = true;
  let _fillStyle = "rgba(255,255,255,1)";
  let _strokeStyle = "rgba(0,0,0,1)";
  let _strokeWeight = 1;
  let _rectMode = window.CORNER;
  let _ellipseMode = window.CENTER;
  let _colorMode = window.RGB;
  let _angleMode = "degrees"; // KA PJS uses degrees by default!
  let _textAlignH = "left";
  let _textAlignV = "alphabetic";
  let _textSize = 14;
  let _textFont = "sans-serif";
  let _fps = 60;
  let _startTime = performance.now();
  let _shapeVertices = [];
  let _inShape = false;
  let _looping = true;

  function hsbToRgb(h, s, b) {
    h = ((h % 255) + 255) % 255 / 255 * 360;
    s = Math.max(0, Math.min(255, s)) / 255;
    b = Math.max(0, Math.min(255, b)) / 255;
    const c = b * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = b - c;
    let r = 0, g = 0, bl = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; bl = x; }
    else if (h < 240) { g = x; bl = c; }
    else if (h < 300) { r = x; bl = c; }
    else { r = c; bl = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((bl + m) * 255)];
  }

  function parseColor(a, b, c, d) {
    if (typeof a === "object" && a && a.__isColor) {
      const alpha = b !== undefined ? b / 255 : a.a;
      return "rgba(" + a.r + "," + a.g + "," + a.b + "," + alpha + ")";
    }
    if (typeof a === "string") return a;
    if (arguments.length === 1) {
      const g = Math.round(a ?? 0);
      return "rgba(" + g + "," + g + "," + g + ",1)";
    }
    if (arguments.length === 2) {
      const g = Math.round(a ?? 0);
      return "rgba(" + g + "," + g + "," + g + "," + ((b ?? 255) / 255) + ")";
    }
    let r = a ?? 0, g = b ?? 0, bl = c ?? 0;
    if (_colorMode === window.HSB) {
      [r, g, bl] = hsbToRgb(r, g, bl);
    }
    const al = d !== undefined ? d / 255 : 1;
    return "rgba(" + Math.round(r) + "," + Math.round(g) + "," + Math.round(bl) + "," + al + ")";
  }

  window.color = function(a, b, c, d) {
    let r = 0, g = 0, bl = 0, al = 1;
    if (arguments.length === 1) { r = g = bl = a; }
    else if (arguments.length === 2) { r = g = bl = a; al = b / 255; }
    else {
      r = a; g = b; bl = c;
      if (_colorMode === window.HSB) [r, g, bl] = hsbToRgb(r, g, bl);
      al = d !== undefined ? d / 255 : 1;
    }
    return { __isColor: true, r: Math.round(r), g: Math.round(g), b: Math.round(bl), a: al };
  };

  window.red = (col) => col && col.__isColor ? col.r : 0;
  window.green = (col) => col && col.__isColor ? col.g : 0;
  window.blue = (col) => col && col.__isColor ? col.b : 0;
  window.lerpColor = function(c1, c2, amt) {
    const t = Math.max(0, Math.min(1, amt));
    return {
      __isColor: true,
      r: Math.round(c1.r + (c2.r - c1.r) * t),
      g: Math.round(c1.g + (c2.g - c1.g) * t),
      b: Math.round(c1.b + (c2.b - c1.b) * t),
      a: c1.a + (c2.a - c1.a) * t,
    };
  };

  window.colorMode = (mode) => { _colorMode = mode; };
  window.angleMode = "degrees";
  window.rectMode = (m) => { _rectMode = m; };
  window.ellipseMode = (m) => { _ellipseMode = m; };
  window.size = (w, h) => {
    canvas.width = w; canvas.height = h;
    window.width = w; window.height = h;
  };
  window.frameRate = (fps) => { _fps = Math.max(1, Math.min(120, fps)); };
  window.noLoop = () => { _looping = false; };
  window.loop = () => { _looping = true; };
  window.millis = () => Math.round(performance.now() - _startTime);

  window.background = function(a, b, c, d) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = parseColor.apply(null, arguments);
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  };

  window.fill = function() {
    _fillEnabled = true;
    _fillStyle = parseColor.apply(null, arguments);
    ctx.fillStyle = _fillStyle;
  };
  window.noFill = () => { _fillEnabled = false; };

  window.stroke = function() {
    _strokeEnabled = true;
    _strokeStyle = parseColor.apply(null, arguments);
    ctx.strokeStyle = _strokeStyle;
  };
  window.noStroke = () => { _strokeEnabled = false; };
  window.strokeWeight = (w) => { _strokeWeight = w; ctx.lineWidth = w; };
  window.strokeCap = (c) => { ctx.lineCap = c; };
  window.strokeJoin = (j) => { ctx.lineJoin = j; };

  function applyPaint() {
    if (_fillEnabled) { ctx.fillStyle = _fillStyle; ctx.fill(); }
    if (_strokeEnabled && _strokeWeight > 0) {
      ctx.strokeStyle = _strokeStyle;
      ctx.lineWidth = _strokeWeight;
      ctx.stroke();
    }
  }

  window.rect = function(x, y, w, h, r) {
    let rx = x, ry = y, rw = w, rh = h;
    if (_rectMode === window.CENTER) { rx = x - w / 2; ry = y - h / 2; }
    else if (_rectMode === window.RADIUS) { rx = x - w; ry = y - h; rw = w * 2; rh = h * 2; }
    else if (_rectMode === window.CORNERS) { rw = w - x; rh = h - y; }
    ctx.beginPath();
    if (r && r > 0 && ctx.roundRect) {
      ctx.roundRect(rx, ry, rw, rh, r);
    } else {
      ctx.rect(rx, ry, rw, rh);
    }
    applyPaint();
  };

  window.ellipse = function(x, y, w, h) {
    const eh = h === undefined ? w : h;
    let cx = x, cy = y, rx = Math.abs(w) / 2, ry = Math.abs(eh) / 2;
    if (_ellipseMode === window.CORNER) { cx = x + rx; cy = y + ry; }
    else if (_ellipseMode === window.RADIUS) { rx = Math.abs(w); ry = Math.abs(eh); }
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    applyPaint();
  };

  window.point = function(x, y) {
    if (!_strokeEnabled) return;
    ctx.fillStyle = _strokeStyle;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.75, _strokeWeight / 2), 0, Math.PI * 2);
    ctx.fill();
  };

  window.line = function(x1, y1, x2, y2) {
    if (!_strokeEnabled) return;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = _strokeStyle;
    ctx.lineWidth = _strokeWeight;
    ctx.stroke();
  };

  window.triangle = function(x1, y1, x2, y2, x3, y3) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    applyPaint();
  };

  window.quad = function(x1, y1, x2, y2, x3, y3, x4, y4) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();
    applyPaint();
  };

  function toRad(a) {
    return (window.angleMode === "radians") ? a : (a * Math.PI / 180);
  }
  function fromRad(a) {
    return (window.angleMode === "radians") ? a : (a * 180 / Math.PI);
  }

  window.arc = function(x, y, w, h, start, stop) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(w) / 2, Math.abs(h) / 2, 0, toRad(start), toRad(stop));
    applyPaint();
  };

  window.bezier = function(x1, y1, x2, y2, x3, y3, x4, y4) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(x2, y2, x3, y3, x4, y4);
    applyPaint();
  };

  window.beginShape = () => { _shapeVertices = []; _inShape = true; };
  window.vertex = (x, y) => { if (_inShape) _shapeVertices.push([x, y]); };
  window.curveVertex = (x, y) => { if (_inShape) _shapeVertices.push([x, y]); };
  window.endShape = (mode) => {
    if (!_inShape || _shapeVertices.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(_shapeVertices[0][0], _shapeVertices[0][1]);
    for (let i = 1; i < _shapeVertices.length; i++) {
      ctx.lineTo(_shapeVertices[i][0], _shapeVertices[i][1]);
    }
    if (mode === window.CLOSE) ctx.closePath();
    applyPaint();
    _inShape = false;
  };

  window.pushMatrix = () => ctx.save();
  window.popMatrix = () => ctx.restore();
  window.resetMatrix = () => ctx.setTransform(1, 0, 0, 1, 0, 0);
  window.translate = (x, y) => ctx.translate(x, y);
  window.rotate = (a) => ctx.rotate(toRad(a));
  window.scale = (x, y) => ctx.scale(x, y === undefined ? x : y);

  window.textSize = (s) => { _textSize = s; };
  window.createFont = (name, size) => ({ name, size });
  window.textFont = (f, size) => {
    if (typeof f === "string") _textFont = f;
    else if (f && f.name) _textFont = f.name;
    if (size) _textSize = size;
  };
  window.textAlign = (h, v) => {
    if (h === window.CENTER) _textAlignH = "center";
    else if (h === window.RIGHT) _textAlignH = "right";
    else _textAlignH = "left";
    if (v === window.CENTER) _textAlignV = "middle";
    else if (v === window.TOP) _textAlignV = "top";
    else if (v === window.BOTTOM) _textAlignV = "bottom";
    else _textAlignV = "alphabetic";
  };
  window.text = function(str, x, y) {
    if (!_fillEnabled) return;
    ctx.font = _textSize + "px " + _textFont;
    ctx.textAlign = _textAlignH;
    ctx.textBaseline = _textAlignV;
    ctx.fillStyle = _fillStyle;
    const lines = String(str).split("\\n");
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, y + i * (_textSize * 1.25));
    }
  };
  window.textWidth = (str) => {
    ctx.font = _textSize + "px " + _textFont;
    return ctx.measureText(String(str)).width;
  };

  // Math helpers (KA PJS uses degrees for trig)
  window.sin = (a) => Math.sin(toRad(a));
  window.cos = (a) => Math.cos(toRad(a));
  window.tan = (a) => Math.tan(toRad(a));
  window.asin = (v) => fromRad(Math.asin(v));
  window.acos = (v) => fromRad(Math.acos(v));
  window.atan = (v) => fromRad(Math.atan(v));
  window.atan2 = (y, x) => fromRad(Math.atan2(y, x));
  window.radians = (d) => d * Math.PI / 180;
  window.degrees = (r) => r * 180 / Math.PI;
  window.abs = Math.abs;
  window.floor = Math.floor;
  window.ceil = Math.ceil;
  window.round = Math.round;
  window.min = Math.min;
  window.max = Math.max;
  window.pow = Math.pow;
  window.sqrt = Math.sqrt;
  window.sq = (n) => n * n;
  window.exp = Math.exp;
  window.log = Math.log;
  window.mag = (a, b) => Math.hypot(a, b);
  window.dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  window.constrain = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  window.lerp = (a, b, t) => a + (b - a) * t;
  window.norm = (v, lo, hi) => (v - lo) / (hi - lo);
  window.map = (v, a, b, c, d) => c + ((v - a) / (b - a)) * (d - c);
  window.random = function(a, b) {
    if (arguments.length === 0) return Math.random();
    if (arguments.length === 1) return Math.random() * a;
    return a + Math.random() * (b - a);
  };

  // Smooth value noise
  const perm = new Uint8Array(512);
  for (let i = 0; i < 256; i++) perm[i] = i;
  let seed = 1337;
  for (let i = 255; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    const tmp = perm[i]; perm[i] = perm[j]; perm[j] = tmp;
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function grad1(hash, x) { return (hash & 1) === 0 ? x : -x; }
  function grad2(hash, x, y) {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) ? -u : u) + ((h & 2) ? -2 * v : 2 * v);
  }
  window.noise = function(x, y) {
    if (y === undefined) {
      const xi = Math.floor(x) & 255;
      const xf = x - Math.floor(x);
      const u = fade(xf);
      const val = window.lerp(grad1(perm[xi], xf), grad1(perm[xi + 1], xf - 1), u);
      return (val + 1) * 0.5;
    }
    const xi = Math.floor(x) & 255, yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x), yf = y - Math.floor(y);
    const u = fade(xf), v = fade(yf);
    const aa = perm[perm[xi] + yi], ab = perm[perm[xi] + yi + 1];
    const ba = perm[perm[xi + 1] + yi], bb = perm[perm[xi + 1] + yi + 1];
    const x1 = window.lerp(grad2(aa, xf, yf), grad2(ba, xf - 1, yf), u);
    const x2 = window.lerp(grad2(ab, xf, yf - 1), grad2(bb, xf - 1, yf - 1), u);
    return window.constrain((window.lerp(x1, x2, v) * 0.35 + 0.5), 0, 1);
  };

  window.PVector = function(x, y, z) {
    this.x = x || 0;
    this.y = y || 0;
    this.z = z || 0;
  };
  window.PVector.prototype = {
    add(v) { this.x += v.x; this.y += v.y; this.z += (v.z || 0); return this; },
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= (v.z || 0); return this; },
    mult(n) { this.x *= n; this.y *= n; this.z *= n; return this; },
    div(n) { if (n !== 0) { this.x /= n; this.y /= n; this.z /= n; } return this; },
    mag() { return Math.hypot(this.x, this.y, this.z); },
    normalize() { const m = this.mag(); if (m > 0) this.div(m); return this; },
    limit(max) { if (this.mag() > max) { this.normalize(); this.mult(max); } return this; },
    get() { return new window.PVector(this.x, this.y, this.z); },
  };
  window.PVector.sub = (a, b) => new window.PVector(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
  window.PVector.add = (a, b) => new window.PVector(a.x + b.x, a.y + b.y, (a.z || 0) + (b.z || 0));

  window.println = function(...args) {
    post("log", args.map(a => typeof a === "object" ? JSON.stringify(a) : String(a)).join(" "));
  };
  window.debug = window.println;
  window.cursor = (c) => { canvas.style.cursor = c || "default"; };

  // Pointer & Keyboard events
  function updateMouse(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    window.pmouseX = window.mouseX;
    window.pmouseY = window.mouseY;
    window.mouseX = Math.round((e.clientX - rect.left) * scaleX);
    window.mouseY = Math.round((e.clientY - rect.top) * scaleY);
  }
  canvas.addEventListener("mousemove", (e) => {
    updateMouse(e);
    if (window.mouseIsPressed && typeof window.mouseDragged === "function") {
      try { window.mouseDragged(); } catch (err) { post("error", err.message); }
    } else if (typeof window.mouseMoved === "function") {
      try { window.mouseMoved(); } catch (err) { post("error", err.message); }
    }
  });
  canvas.addEventListener("mousedown", (e) => {
    updateMouse(e);
    window.mouseIsPressed = true;
    window.mouseButton = e.button === 2 ? window.RIGHT : window.LEFT;
    if (typeof window.mousePressed === "function") {
      try { window.mousePressed(); } catch (err) { post("error", err.message); }
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (window.mouseIsPressed) {
      window.mouseIsPressed = false;
      if (typeof window.mouseReleased === "function") {
        try { window.mouseReleased(); } catch (err) { post("error", err.message); }
      }
    }
  });
  canvas.addEventListener("click", (e) => {
    updateMouse(e);
    if (typeof window.mouseClicked === "function") {
      try { window.mouseClicked(); } catch (err) { post("error", err.message); }
    }
  });
  window.addEventListener("keydown", (e) => {
    window.keyIsPressed = true;
    window.key = e.key;
    window.keyCode = e.keyCode;
    if ([37, 38, 39, 40, 32].includes(e.keyCode)) e.preventDefault();
    if (typeof window.keyPressed === "function") {
      try { window.keyPressed(); } catch (err) { post("error", err.message); }
    }
  });
  window.addEventListener("keyup", (e) => {
    window.keyIsPressed = false;
    window.key = e.key;
    window.keyCode = e.keyCode;
    if (typeof window.keyReleased === "function") {
      try { window.keyReleased(); } catch (err) { post("error", err.message); }
    }
  });

  // Execute user program
  window.draw = null;
  try {
    const userFn = new Function(${JSON.stringify(safeCode)});
    userFn();
  } catch (err) {
    post("error", err.toString());
  }

  // Animation loop
  let lastFrame = performance.now();
  function tick(now) {
    if (_looping && typeof window.draw === "function") {
      const interval = 1000 / _fps;
      if (now - lastFrame >= interval - 1) {
        lastFrame = now;
        window.frameCount++;
        try {
          window.draw();
        } catch (err) {
          post("error", err.toString());
          _looping = false;
        }
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
</script>
</body>
</html>`;
  },
};
