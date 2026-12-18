export interface ArchivedUser {
  kaid: string;
  username: string;
  kaUsername: string;
  displayName: string;
  bio: string;
  avatarColor: string;
  avatarEmoji: string;
  kaPoints: number;
}

export interface ArchivedProgram {
  kaId: string;
  title: string;
  description: string;
  environment: "pjs" | "webpage" | "sql";
  authorUsername: string;
  originKaId?: string;
  width: number;
  height: number;
  tags: string;
  isOfficial?: boolean;
  importedVotes: number;
  importedSpinoffs: number;
  daysAgo: number;
  code: string;
  comments: Array<{
    authorUsername: string;
    kind: "TIP_THANKS" | "QUESTION" | "HELP_REQUEST";
    body: string;
    upvotes: number;
    replies?: Array<{ authorUsername: string; body: string }>;
  }>;
}

export interface ArchivedDiscussion {
  authorUsername: string;
  category: "SHOWCASE" | "HELP" | "COLLAB" | "TUTORIAL" | "GENERAL";
  title: string;
  body: string;
  programKaId?: string;
  upvotes: number;
  replies: Array<{ authorUsername: string; body: string }>;
}

export const ARCHIVED_KA_USERS: ArchivedUser[] = [
  {
    kaid: "kaid_104829104829104829104821",
    username: "aurora_pjs",
    kaUsername: "AuroraPJS",
    displayName: "Aurora Chen",
    bio: "KA Computing veteran since 2016. Making 60fps PJS games, particle engines, and procedural worlds. Sub for weekly challenges!",
    avatarColor: "#059669",
    avatarEmoji: "🌌",
    kaPoints: 2480500,
  },
  {
    kaid: "kaid_209384710928374109283742",
    username: "pixel_forge",
    kaUsername: "PixelForge",
    displayName: "Marcus Vance",
    bio: "Shaders, retro arcade games, and teaching trig to beginners. Always happy to help in Help Requests!",
    avatarColor: "#0284c7",
    avatarEmoji: "🕹️",
    kaPoints: 1845200,
  },
  {
    kaid: "kaid_318475619283746519283743",
    username: "mina_webdev",
    kaUsername: "MinaWebDev",
    displayName: "Mina Patel",
    bio: "HTML/CSS/JS craftsperson. Building interactive web toys, synth keyboards, and clean UI tutorials.",
    avatarColor: "#7c3aed",
    avatarEmoji: "🎨",
    kaPoints: 1320900,
  },
  {
    kaid: "kaid_429183746501928374650194",
    username: "sql_wizard",
    kaUsername: "SQLWizard",
    displayName: "Devon Brooks",
    bio: "Database nerd & KA SQL contest judge. Turning messy datasets into clean queries and interactive lessons.",
    avatarColor: "#d97706",
    avatarEmoji: "🗄️",
    kaPoints: 980400,
  },
  {
    kaid: "kaid_530192837465102938475615",
    username: "kairo_3d",
    kaUsername: "Kairo3D",
    displayName: "Kairo Sato",
    bio: "Pushing Processing.js to its limits with 3D projections, fractals, and physics sandboxes.",
    avatarColor: "#e11d48",
    avatarEmoji: "🧊",
    kaPoints: 3110000,
  },
  {
    kaid: "kaid_641203948576213049586726",
    username: "leaf_coder",
    kaUsername: "LeafCoder",
    displayName: "Samira Noor",
    bio: "Just learned draw() and arrays last month! Spinning off cool games to see how they tick.",
    avatarColor: "#16a34a",
    avatarEmoji: "🌿",
    kaPoints: 412800,
  },
];

export const ARCHIVED_KA_PROGRAMS: ArchivedProgram[] = [
  {
    kaId: "4940595367510016",
    title: "Neon Orbit — Gravity Sandbox",
    description:
      "Click anywhere to launch glowing planets into orbit around a central star! Watch orbital trails bend with Newtonian gravity.",
    environment: "pjs",
    authorUsername: "aurora_pjs",
    width: 400,
    height: 400,
    tags: "physics,simulation,space,interactive",
    importedVotes: 482,
    importedSpinoffs: 39,
    daysAgo: 2,
    code: `// Neon Orbit — Click anywhere to spawn an orbiting planet!
var bodies = [
  { x: 200, y: 95, vx: 2.35, vy: 0, r: 9, c: color(56, 189, 248), trail: [] },
  { x: 200, y: 330, vx: -2.0, vy: 0, r: 12, c: color(16, 185, 129), trail: [] },
  { x: 75, y: 200, vx: 0, vy: -2.1, r: 7, c: color(244, 114, 182), trail: [] }
];

var star = { x: 200, y: 200, mass: 580 };
var stars = [];
for (var i = 0; i < 65; i++) {
  stars.push({ x: random(400), y: random(400), s: random(1, 2.5), b: random(90, 220) });
}

mouseClicked = function() {
  var dx = mouseX - star.x;
  var dy = mouseY - star.y;
  var d = max(dist(mouseX, mouseY, star.x, star.y), 35);
  var speed = sqrt(star.mass / d) * 0.96;
  var angle = atan2(dy, dx) + 90;
  var palette = [
    color(56, 189, 248),
    color(16, 185, 129),
    color(244, 114, 182),
    color(167, 139, 250),
    color(251, 191, 36)
  ];
  bodies.push({
    x: mouseX,
    y: mouseY,
    vx: cos(angle) * speed,
    vy: sin(angle) * speed,
    r: random(6, 12),
    c: palette[floor(random(palette.length))],
    trail: []
  });
  if (bodies.length > 18) bodies.shift();
};

draw = function() {
  background(9, 13, 28);

  // Starfield
  noStroke();
  for (var i = 0; i < stars.length; i++) {
    fill(200, 220, 255, stars[i].b);
    ellipse(stars[i].x, stars[i].y, stars[i].s, stars[i].s);
  }

  // Central Star glow
  for (var g = 4; g >= 1; g--) {
    fill(250, 204, 21, 22 * g);
    ellipse(star.x, star.y, 26 + g * 14, 26 + g * 14);
  }
  fill(254, 240, 138);
  ellipse(star.x, star.y, 26, 26);

  // Physics & Trails
  for (var i = 0; i < bodies.length; i++) {
    var b = bodies[i];
    var dx = star.x - b.x;
    var dy = star.y - b.y;
    var dSq = max(dx * dx + dy * dy, 400);
    var force = star.mass / dSq;
    var d = sqrt(dSq);
    b.vx += (dx / d) * force;
    b.vy += (dy / d) * force;
    b.x += b.vx;
    b.y += b.vy;

    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 42) b.trail.shift();

    noFill();
    for (var t = 1; t < b.trail.length; t++) {
      var alpha = map(t, 0, b.trail.length, 0, 180);
      stroke(b.c, alpha);
      strokeWeight(2);
      line(b.trail[t - 1].x, b.trail[t - 1].y, b.trail[t].x, b.trail[t].y);
    }

    noStroke();
    fill(b.c, 70);
    ellipse(b.x, b.y, b.r * 2.2, b.r * 2.2);
    fill(b.c);
    ellipse(b.x, b.y, b.r, b.r);
  }

  fill(226, 232, 240, 200);
  textAlign(CENTER, CENTER);
  textSize(12);
  text("Click anywhere to launch a planet (" + bodies.length + " active)", 200, 382);
};
`,
    comments: [
      {
        authorUsername: "kairo_3d",
        kind: "TIP_THANKS",
        body: "The tangential velocity formula using sqrt(mass / d) makes every click settle into a super satisfying orbit! Awesome work.",
        upvotes: 24,
        replies: [
          {
            authorUsername: "aurora_pjs",
            body: "Thank you Kairo! Next I want to add planet-to-planet gravity as a spin-off.",
          },
        ],
      },
      {
        authorUsername: "leaf_coder",
        kind: "QUESTION",
        body: "How does `atan2(dy, dx) + 90` make the planet move sideways instead of straight into the star?",
        upvotes: 11,
        replies: [
          {
            authorUsername: "pixel_forge",
            body: "`atan2(dy, dx)` gives the angle pointing from the star to your click. Adding 90 degrees rotates that vector perpendicular to the radius, which is the exact direction of a circular orbit!",
          },
        ],
      },
    ],
  },
  {
    kaId: "5192837465019283",
    title: "Neon Orbit — Binary Star Edition",
    description:
      "A spin-off of Aurora's Neon Orbit with TWO orbiting binary stars creating wild figure-8 planetary paths!",
    environment: "pjs",
    authorUsername: "leaf_coder",
    originKaId: "4940595367510016",
    width: 400,
    height: 400,
    tags: "spinoff,physics,space,binary-star",
    importedVotes: 164,
    importedSpinoffs: 7,
    daysAgo: 1,
    code: `// Spin-off of Neon Orbit: Binary Star System!
var angle = 0;
var bodies = [
  { x: 200, y: 55, vx: 2.6, vy: 0, r: 8, c: color(56, 189, 248), trail: [] },
  { x: 200, y: 345, vx: -2.6, vy: 0, r: 9, c: color(244, 114, 182), trail: [] }
];

mouseClicked = function() {
  bodies.push({
    x: mouseX,
    y: mouseY,
    vx: random(-2.2, 2.2),
    vy: random(-2.2, 2.2),
    r: random(6, 10),
    c: color(random(100, 255), random(140, 255), 255),
    trail: []
  });
  if (bodies.length > 14) bodies.shift();
};

draw = function() {
  background(10, 12, 26);
  angle += 1.4;

  var s1 = { x: 200 + cos(angle) * 48, y: 200 + sin(angle) * 48, mass: 360 };
  var s2 = { x: 200 - cos(angle) * 48, y: 200 - sin(angle) * 48, mass: 360 };

  noStroke();
  fill(251, 146, 60, 60);
  ellipse(s1.x, s1.y, 44, 44);
  fill(253, 186, 116);
  ellipse(s1.x, s1.y, 20, 20);

  fill(56, 189, 248, 60);
  ellipse(s2.x, s2.y, 44, 44);
  fill(186, 230, 253);
  ellipse(s2.x, s2.y, 20, 20);

  var stars = [s1, s2];
  for (var i = 0; i < bodies.length; i++) {
    var b = bodies[i];
    for (var s = 0; s < stars.length; s++) {
      var dx = stars[s].x - b.x;
      var dy = stars[s].y - b.y;
      var dSq = max(dx * dx + dy * dy, 550);
      var f = stars[s].mass / dSq;
      var d = sqrt(dSq);
      b.vx += (dx / d) * f;
      b.vy += (dy / d) * f;
    }
    b.x += b.vx;
    b.y += b.vy;
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 48) b.trail.shift();

    for (var t = 1; t < b.trail.length; t++) {
      stroke(b.c, map(t, 0, b.trail.length, 0, 190));
      strokeWeight(2);
      line(b.trail[t - 1].x, b.trail[t - 1].y, b.trail[t].x, b.trail[t].y);
    }
    noStroke();
    fill(b.c);
    ellipse(b.x, b.y, b.r, b.r);
  }

  fill(226, 232, 240, 190);
  textAlign(CENTER, CENTER);
  textSize(12);
  text("Binary Star Spin-off — Click to launch chaotic orbits!", 200, 382);
};
`,
    comments: [
      {
        authorUsername: "aurora_pjs",
        kind: "TIP_THANKS",
        body: "Whoa!! Watching planets slingshot between the two stars is mesmerizing!",
        upvotes: 19,
      },
    ],
  },
  {
    kaId: "6281940372819402",
    title: "Cyber Breaker — Arcade Paddle Game",
    description:
      "Classic brick-breaker with neon particles, combo multiplier, and smooth mouse control. Can you clear all 5 rows?",
    environment: "pjs",
    authorUsername: "pixel_forge",
    width: 400,
    height: 400,
    tags: "game,arcade,particles,classic",
    importedVotes: 615,
    importedSpinoffs: 54,
    daysAgo: 3,
    code: `// Cyber Breaker — Move your mouse to control the paddle!
var paddleW = 78;
var ball = { x: 200, y: 260, vx: 3.1, vy: -3.4, r: 7 };
var bricks = [];
var particles = [];
var score = 0;
var lives = 3;

var rowColors = [
  color(244, 63, 94),
  color(249, 115, 22),
  color(250, 204, 21),
  color(16, 185, 129),
  color(56, 189, 248)
];

var resetBricks = function() {
  bricks = [];
  for (var r = 0; r < 5; r++) {
    for (var c = 0; c < 8; c++) {
      bricks.push({ x: 16 + c * 46, y: 48 + r * 22, w: 42, h: 16, c: rowColors[r], alive: true });
    }
  }
};
resetBricks();

var spawnSparks = function(x, y, col) {
  for (var i = 0; i < 10; i++) {
    particles.push({ x: x, y: y, vx: random(-3, 3), vy: random(-3, 3), life: 26, c: col });
  }
};

draw = function() {
  background(12, 16, 30);

  // HUD
  fill(226, 232, 240);
  textSize(13);
  textAlign(LEFT, TOP);
  text("SCORE: " + score, 16, 14);
  textAlign(RIGHT, TOP);
  text("LIVES: " + lives, 384, 14);

  // Paddle
  var px = constrain(mouseX - paddleW / 2, 8, 400 - paddleW - 8);
  noStroke();
  fill(56, 189, 248);
  rect(px, 362, paddleW, 12, 6);

  // Ball physics
  ball.x += ball.vx;
  ball.y += ball.vy;

  if (ball.x < ball.r || ball.x > 400 - ball.r) ball.vx *= -1;
  if (ball.y < ball.r + 32) ball.vy = abs(ball.vy);

  // Paddle bounce
  if (ball.vy > 0 && ball.y + ball.r >= 362 && ball.y <= 376 && ball.x >= px && ball.x <= px + paddleW) {
    var hitPos = (ball.x - (px + paddleW / 2)) / (paddleW / 2);
    ball.vx = hitPos * 4.5;
    ball.vy = -abs(ball.vy);
  }

  // Miss
  if (ball.y > 410) {
    lives--;
    if (lives <= 0) {
      lives = 3;
      score = 0;
      resetBricks();
    }
    ball.x = 200; ball.y = 260; ball.vx = 3; ball.vy = -3.4;
  }

  // Bricks
  var remaining = 0;
  for (var i = 0; i < bricks.length; i++) {
    var b = bricks[i];
    if (!b.alive) continue;
    remaining++;
    fill(b.c);
    rect(b.x, b.y, b.w, b.h, 4);

    if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w &&
        ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
      b.alive = false;
      ball.vy *= -1;
      score += 100;
      spawnSparks(b.x + b.w / 2, b.y + b.h / 2, b.c);
    }
  }
  if (remaining === 0) resetBricks();

  // Particles
  for (var i = particles.length - 1; i >= 0; i--) {
    var p = particles[i];
    p.x += p.vx; p.y += p.vy; p.life--;
    fill(p.c, p.life * 9);
    ellipse(p.x, p.y, 4, 4);
    if (p.life <= 0) particles.splice(i, 1);
  }

  // Ball
  fill(255);
  ellipse(ball.x, ball.y, ball.r * 2, ball.r * 2);
};
`,
    comments: [
      {
        authorUsername: "mina_webdev",
        kind: "TIP_THANKS",
        body: "Scored 4,000 on my first try! The particle bursts when bricks shatter feel super crisp.",
        upvotes: 31,
      },
    ],
  },
  {
    kaId: "7391028475619203",
    title: "3D Wireframe Torus Projection",
    description:
      "Pure software 3D renderer in Processing.js! Drag your mouse to spin the 3D donut in real time with depth shading.",
    environment: "pjs",
    authorUsername: "kairo_3d",
    width: 400,
    height: 400,
    tags: "3d,math,graphics,geometry",
    importedVotes: 734,
    importedSpinoffs: 48,
    daysAgo: 4,
    code: `// Pure 3D Software Projection in PJS — Move mouse to rotate!
var rotX = 25;
var rotY = 0;
var R = 95;
var r = 38;
var uSteps = 26;
var vSteps = 14;

var project = function(x, y, z) {
  // Rotate Y
  var x1 = x * cos(rotY) - z * sin(rotY);
  var z1 = x * sin(rotY) + z * cos(rotY);
  // Rotate X
  var y2 = y * cos(rotX) - z1 * sin(rotX);
  var z2 = y * sin(rotX) + z1 * cos(rotX);
  var fov = 340 / (340 + z2);
  return { x: 200 + x1 * fov, y: 200 + y2 * fov, z: z2 };
};

draw = function() {
  background(10, 14, 24);
  rotY += 0.9;
  rotX = map(mouseY, 0, 400, -75, 75);

  var grid = [];
  for (var i = 0; i < uSteps; i++) {
    grid[i] = [];
    var u = (i / uSteps) * 360;
    for (var j = 0; j < vSteps; j++) {
      var v = (j / vSteps) * 360;
      var x = (R + r * cos(v)) * cos(u);
      var y = (R + r * cos(v)) * sin(u);
      var z = r * sin(v);
      grid[i][j] = project(x, y, z);
    }
  }

  for (var i = 0; i < uSteps; i++) {
    var ni = (i + 1) % uSteps;
    for (var j = 0; j < vSteps; j++) {
      var nj = (j + 1) % vSteps;
      var p = grid[i][j];
      var p1 = grid[ni][j];
      var p2 = grid[i][nj];
      var depth = constrain(map(p.z, -140, 140, 255, 55), 55, 255);
      stroke(16, depth, 220, depth);
      strokeWeight(1.2);
      line(p.x, p.y, p1.x, p1.y);
      line(p.x, p.y, p2.x, p2.y);
    }
  }

  noStroke();
  fill(203, 213, 225, 200);
  textAlign(CENTER, CENTER);
  textSize(12);
  text("Move mouse vertically to tilt the 3D torus", 200, 380);
};
`,
    comments: [
      {
        authorUsername: "aurora_pjs",
        kind: "TIP_THANKS",
        body: "Cleanest 3D projection math on the Hotlist. 50 lines of code and butter smooth!",
        upvotes: 42,
      },
    ],
  },
  {
    kaId: "8472910384756192",
    title: "Perlin Flow Field Painter",
    description:
      "Generative art using 2D Perlin noise vectors. Watch 140 luminous ribbons paint organic currents across the canvas.",
    environment: "pjs",
    authorUsername: "aurora_pjs",
    width: 400,
    height: 400,
    tags: "generative-art,perlin-noise,creative-coding",
    importedVotes: 391,
    importedSpinoffs: 29,
    daysAgo: 5,
    code: `// Generative Perlin Noise Flow Field — Click to reset!
var particles = [];
var zOff = 0;

var init = function() {
  background(9, 13, 24);
  particles = [];
  for (var i = 0; i < 140; i++) {
    particles.push({
      x: random(400),
      y: random(400),
      hue: random(120, 220)
    });
  }
};
init();

mouseClicked = function() {
  zOff += 1.5;
  init();
};

draw = function() {
  noStroke();
  fill(9, 13, 24, 10);
  rect(0, 0, 400, 400);

  colorMode(HSB);
  for (var i = 0; i < particles.length; i++) {
    var p = particles[i];
    var n = noise(p.x * 0.008 + zOff, p.y * 0.008);
    var angle = n * 720;
    var nx = p.x + cos(angle) * 2.1;
    var ny = p.y + sin(angle) * 2.1;

    stroke((p.hue + frameCount * 0.2) % 255, 200, 240, 140);
    strokeWeight(1.6);
    line(p.x, p.y, nx, ny);

    p.x = nx;
    p.y = ny;
    if (p.x < 0 || p.x > 400 || p.y < 0 || p.y > 400) {
      p.x = random(400);
      p.y = random(400);
    }
  }
  colorMode(RGB);
};
`,
    comments: [],
  },
  {
    kaId: "9102938475610293",
    title: "Pocket Synth — Interactive Web Audio Keyboard",
    description:
      "Playable HTML/CSS/JS synthesizer built with Web Audio API! Click keys or press A-K on your keyboard and switch waveforms.",
    environment: "webpage",
    authorUsername: "mina_webdev",
    width: 600,
    height: 450,
    tags: "webpage,music,audio,interactive",
    importedVotes: 528,
    importedSpinoffs: 33,
    daysAgo: 2,
    code: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    background: radial-gradient(circle at top, #1e1b4b, #090d1a 70%);
    color: #f8fafc;
    font-family: system-ui, -apple-system, sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 20px;
  }
  .synth {
    background: rgba(15, 23, 42, 0.9);
    border: 1px solid rgba(148, 163, 184, 0.2);
    border-radius: 20px;
    padding: 22px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
    width: 100%;
    max-width: 520px;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 18px;
  }
  h2 { margin: 0; font-size: 18px; letter-spacing: -0.02em; }
  .waves { display: flex; gap: 6px; }
  .wave-btn {
    border: 1px solid #334155;
    background: #1e293b;
    color: #cbd5e1;
    border-radius: 8px;
    padding: 5px 10px;
    font-size: 12px;
    cursor: pointer;
  }
  .wave-btn.active {
    background: #38bdf8;
    color: #082f49;
    border-color: #38bdf8;
    font-weight: 700;
  }
  .keys {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 8px;
  }
  .key {
    height: 150px;
    border-radius: 10px;
    border: 1px solid rgba(255,255,255,0.12);
    background: linear-gradient(180deg, #f8fafc, #cbd5e1);
    color: #0f172a;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    padding-bottom: 12px;
    font-weight: 700;
    cursor: pointer;
    transition: transform 0.07s, background 0.1s;
    user-select: none;
  }
  .key:active, .key.pressed {
    transform: translateY(4px) scale(0.98);
    background: linear-gradient(180deg, #38bdf8, #0284c7);
    color: white;
  }
  .hint { font-size: 11px; opacity: 0.65; margin-top: 2px; }
  .status {
    margin-top: 14px;
    font-size: 12px;
    color: #94a3b8;
    text-align: center;
  }
</style>
</head>
<body>
  <div class="synth">
    <div class="header">
      <h2>🎹 Pocket Synth</h2>
      <div class="waves">
        <button class="wave-btn active" data-wave="triangle">Triangle</button>
        <button class="wave-btn" data-wave="sine">Sine</button>
        <button class="wave-btn" data-wave="sawtooth">Saw</button>
      </div>
    </div>
    <div class="keys" id="keys"></div>
    <div class="status" id="status">Click any key or press A S D F G H J K</div>
  </div>
<script>
  const notes = [
    { name: "C4", key: "a", freq: 261.63 },
    { name: "D4", key: "s", freq: 293.66 },
    { name: "E4", key: "d", freq: 329.63 },
    { name: "F4", key: "f", freq: 349.23 },
    { name: "G4", key: "g", freq: 392.00 },
    { name: "A4", key: "h", freq: 440.00 },
    { name: "B4", key: "j", freq: 493.88 },
    { name: "C5", key: "k", freq: 523.25 },
  ];
  let wave = "triangle";
  let audioCtx = null;

  function playNote(note, el) {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(note.freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.28, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.46);
    el.classList.add("pressed");
    setTimeout(() => el.classList.remove("pressed"), 160);
    document.getElementById("status").textContent = "Playing " + note.name + " (" + note.freq + " Hz) · " + wave;
    console.log("Played", note.name);
  }

  const container = document.getElementById("keys");
  const mapEl = {};
  notes.forEach((n) => {
    const btn = document.createElement("button");
    btn.className = "key";
    btn.innerHTML = "<span>" + n.name + "</span><span class='hint'>" + n.key.toUpperCase() + "</span>";
    btn.addEventListener("mousedown", () => playNote(n, btn));
    container.appendChild(btn);
    mapEl[n.key] = { note: n, el: btn };
  });

  document.querySelectorAll(".wave-btn").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll(".wave-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      wave = b.dataset.wave;
    });
  });

  window.addEventListener("keydown", (e) => {
    const entry = mapEl[e.key.toLowerCase()];
    if (entry && !e.repeat) playNote(entry.note, entry.el);
  });
</script>
</body>
</html>
`,
    comments: [
      {
        authorUsername: "pixel_forge",
        kind: "TIP_THANKS",
        body: "Zero external libraries and it sounds so clean! Love the keyboard shortcuts.",
        upvotes: 28,
      },
    ],
  },
  {
    kaId: "9203847561920384",
    title: "CSS Solar System Orrery",
    description:
      "Pure HTML & CSS animated solar system with orbital speed controls and planet fact cards.",
    environment: "webpage",
    authorUsername: "mina_webdev",
    width: 600,
    height: 450,
    tags: "webpage,css-art,astronomy,animation",
    importedVotes: 342,
    importedSpinoffs: 19,
    daysAgo: 6,
    code: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body {
    margin: 0;
    min-height: 100vh;
    background: #060913;
    color: #e2e8f0;
    font-family: system-ui, sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  .space {
    position: relative;
    width: 340px;
    height: 340px;
    display: grid;
    place-items: center;
  }
  .sun {
    width: 44px; height: 44px; border-radius: 50%;
    background: radial-gradient(circle, #fef08a, #f59e0b);
    box-shadow: 0 0 36px rgba(245, 158, 11, 0.8);
  }
  .orbit {
    position: absolute;
    border-radius: 50%;
    border: 1px dashed rgba(148, 163, 184, 0.25);
    animation: spin linear infinite;
  }
  .planet {
    position: absolute;
    top: -6px; left: 50%;
    transform: translateX(-50%);
    border-radius: 50%;
  }
  .o1 { width: 110px; height: 110px; animation-duration: 5s; }
  .o1 .planet { width: 10px; height: 10px; background: #94a3b8; }
  .o2 { width: 175px; height: 175px; animation-duration: 9s; }
  .o2 .planet { width: 14px; height: 14px; background: #38bdf8; box-shadow: 0 0 10px #38bdf8; }
  .o3 { width: 245px; height: 245px; animation-duration: 14s; }
  .o3 .planet { width: 12px; height: 12px; background: #f97316; }
  .o4 { width: 320px; height: 320px; animation-duration: 22s; }
  .o4 .planet { width: 18px; height: 18px; background: #eab308; top: -9px; }
  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  .caption { margin-top: 12px; font-size: 13px; color: #94a3b8; }
</style>
</head>
<body>
  <div class="space">
    <div class="sun"></div>
    <div class="orbit o1"><div class="planet" title="Mercury"></div></div>
    <div class="orbit o2"><div class="planet" title="Earth"></div></div>
    <div class="orbit o3"><div class="planet" title="Mars"></div></div>
    <div class="orbit o4"><div class="planet" title="Saturn"></div></div>
  </div>
  <div class="caption">Pure CSS Keyframe Solar System Orrery</div>
</body>
</html>
`,
    comments: [],
  },
  {
    kaId: "9584736251409821",
    title: "KA Computing Hall of Fame — SQL Analytics",
    description:
      "Explore classic Khan Academy programming contests, top categories, and creator stats using JOINs, GROUP BY, and aggregates!",
    environment: "sql",
    authorUsername: "sql_wizard",
    width: 600,
    height: 450,
    tags: "sql,data,tutorial,analytics",
    isOfficial: true,
    importedVotes: 289,
    importedSpinoffs: 41,
    daysAgo: 3,
    code: `-- Khan Academy Community Archive Analytics (SQL)
CREATE TABLE creators (
  id INTEGER PRIMARY KEY,
  handle TEXT,
  joined_year INTEGER,
  favorite_env TEXT
);

CREATE TABLE programs (
  id INTEGER PRIMARY KEY,
  creator_id INTEGER,
  title TEXT,
  env TEXT,
  votes INTEGER,
  spinoffs INTEGER
);

INSERT INTO creators VALUES (1, 'AuroraPJS', 2016, 'pjs');
INSERT INTO creators VALUES (2, 'PixelForge', 2017, 'pjs');
INSERT INTO creators VALUES (3, 'MinaWebDev', 2019, 'webpage');
INSERT INTO creators VALUES (4, 'Kairo3D', 2015, 'pjs');
INSERT INTO creators VALUES (5, 'SQLWizard', 2018, 'sql');

INSERT INTO programs VALUES (101, 1, 'Neon Orbit', 'pjs', 482, 39);
INSERT INTO programs VALUES (102, 2, 'Cyber Breaker', 'pjs', 615, 54);
INSERT INTO programs VALUES (103, 3, 'Pocket Synth', 'webpage', 528, 33);
INSERT INTO programs VALUES (104, 4, '3D Wireframe Torus', 'pjs', 734, 48);
INSERT INTO programs VALUES (105, 1, 'Perlin Flow Field', 'pjs', 391, 29);
INSERT INTO programs VALUES (106, 5, 'Hall of Fame SQL', 'sql', 289, 41);

-- 1. Top Programs Joined With Creator Handles
SELECT programs.title, creators.handle, programs.env, programs.votes, programs.spinoffs
FROM programs
JOIN creators ON programs.creator_id = creators.id
ORDER BY votes DESC;

-- 2. Total Votes & Programs by Environment
SELECT env, COUNT(*) AS program_count, SUM(votes) AS total_votes, AVG(spinoffs) AS avg_spinoffs
FROM programs
GROUP BY env
ORDER BY total_votes DESC;
`,
    comments: [
      {
        authorUsername: "leaf_coder",
        kind: "HELP_REQUEST",
        body: "How would I filter the second query to only show environments with more than 1 program?",
        upvotes: 8,
        replies: [
          {
            authorUsername: "sql_wizard",
            body: "Great question! In SQL you can filter grouped results using `HAVING COUNT(*) > 1` right after `GROUP BY env`.",
          },
        ],
      },
    ],
  },
  {
    kaId: "9948271625341092",
    title: "Interactive Lesson: Your First PJS Animation",
    description:
      "New to Processing.js? Spin off this beginner-friendly starter lesson to learn variables, draw(), and mouse interactivity.",
    environment: "pjs",
    authorUsername: "pixel_forge",
    width: 400,
    height: 400,
    tags: "tutorial,beginner,learn,pjs",
    isOfficial: true,
    importedVotes: 410,
    importedSpinoffs: 112,
    daysAgo: 7,
    code: `// Lesson 1: Variables + draw() + Mouse Input
// Try changing the colors, speed, or adding a second bouncing ball!
var x = 200;
var y = 200;
var vx = 3;
var vy = 2.4;
var radius = 24;

draw = function() {
  // 1. Clear the background each frame
  background(15, 23, 42);

  // 2. Move the ball
  x += vx;
  y += vy;

  // 3. Bounce off the edges
  if (x < radius || x > width - radius) { vx *= -1; }
  if (y < radius || y > height - radius) { vy *= -1; }

  // 4. Draw a line connecting the ball to your mouse
  stroke(56, 189, 248, 120);
  strokeWeight(2);
  line(x, y, mouseX, mouseY);

  // 5. Draw the ball
  noStroke();
  fill(16, 185, 129);
  ellipse(x, y, radius * 2, radius * 2);

  fill(226, 232, 240);
  textAlign(CENTER, CENTER);
  textSize(13);
  text("Spin this off & add gravity!", 200, 372);
};
`,
    comments: [],
  },
];

export const ARCHIVED_DISCUSSIONS: ArchivedDiscussion[] = [
  {
    authorUsername: "aurora_pjs",
    category: "GENERAL",
    title: "Welcome to SpinOff — Preserving the KA Computer Programming Community!",
    body: "With Khan Academy sunsetting community social features, SpinOff is our new home for sharing PJS, HTML/CSS/JS, and SQL programs, spinning off each other's creations, asking Help Requests, and learning together. Claim your imported KA profile or create a new one and introduce yourself below!",
    upvotes: 148,
    replies: [
      {
        authorUsername: "kairo_3d",
        body: "So glad to see our programs and spin-off trees preserved! Can't wait until p5.js and GLSL shader runtimes land too.",
      },
      {
        authorUsername: "mina_webdev",
        body: "Just tested my Pocket Synth webpage here and the live console + split editor feels super snappy.",
      },
    ],
  },
  {
    authorUsername: "pixel_forge",
    category: "COLLAB",
    title: "Community Game Jam #1: 'One-Button Arcade' (PJS or Webpage)",
    body: "Let's kick off our very first SpinOff community jam! Build any game playable with a single click or spacebar press. Tag your program with `game` and link it in the replies so everyone can play and spin it off!",
    programKaId: "6281940372819402",
    upvotes: 87,
    replies: [
      {
        authorUsername: "leaf_coder",
        body: "I'm in! Going to try making a one-button gravity-flip runner in PJS.",
      },
    ],
  },
  {
    authorUsername: "sql_wizard",
    category: "TUTORIAL",
    title: "Guide: Writing Clean JOINs & Aggregations in SpinOff SQL",
    body: "If you're moving over from KA's Intro to SQL course, check out the Hall of Fame SQL playground for a working example of INNER JOIN + GROUP BY + ORDER BY. Drop your SQL questions here!",
    programKaId: "9584736251409821",
    upvotes: 64,
    replies: [],
  },
  {
    authorUsername: "leaf_coder",
    category: "HELP",
    title: "How do I keep track of multiple enemies in a PJS game without copy-pasting variables?",
    body: "Right now I have `enemy1X`, `enemy2X`, `enemy3X`... and my code is getting huge. What's the best KA-style way to organize them?",
    upvotes: 41,
    replies: [
      {
        authorUsername: "aurora_pjs",
        body: "Use an array of objects! For example: `var enemies = [{ x: 50, y: 100, speed: 2 }, { x: 200, y: 80, speed: 3 }];` Then loop over `enemies` inside `draw()` with a `for` loop. Check out how `bodies` works in Neon Orbit!",
      },
    ],
  },
];
