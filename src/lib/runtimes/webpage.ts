import type { RuntimeDefinition } from "./types";

const CONSOLE_BRIDGE = `<script>
(function() {
  function post(type, payload) {
    try { window.parent.postMessage({ source: "spinoff-sandbox", type, payload }, "*"); } catch (_) {}
  }
  const origLog = console.log;
  console.log = function(...args) {
    post("log", args.map(a => typeof a === "object" ? JSON.stringify(a) : String(a)).join(" "));
    origLog.apply(console, args);
  };
  window.addEventListener("error", function(e) {
    post("error", e.message + (e.lineno ? " (line " + e.lineno + ")" : ""));
  });
})();
</script>`;

export const webpageRuntime: RuntimeDefinition = {
  id: "webpage",
  name: "HTML / CSS / JS Webpage",
  shortName: "Webpage",
  tagline: "Interactive websites, CSS art, and modern DOM apps",
  badgeColor: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  accentHex: "#38bdf8",
  fileExtension: ".html",
  defaultWidth: 600,
  defaultHeight: 450,
  status: "active",
  starterCode: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>My SpinOff Webpage</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: system-ui, -apple-system, sans-serif;
      background: linear-gradient(135deg, #0f172a, #1e1b4b);
      color: #f8fafc;
    }
    .card {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 18px;
      padding: 28px 34px;
      text-align: center;
      backdrop-filter: blur(12px);
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
    }
    button {
      margin-top: 14px;
      padding: 10px 20px;
      border-radius: 999px;
      border: none;
      background: #38bdf8;
      color: #082f49;
      font-weight: 700;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>Hello, SpinOff!</h1>
    <p>Edit HTML, CSS, and JavaScript live.</p>
    <button id="btn">Clicked 0 times</button>
  </div>
  <script>
    let clicks = 0;
    const btn = document.getElementById("btn");
    btn.addEventListener("click", () => {
      clicks++;
      btn.textContent = "Clicked " + clicks + " times";
      console.log("Button clicked:", clicks);
    });
  </script>
</body>
</html>
`,
  docs: [
    {
      signature: "<style> ... </style>",
      description: "Style elements with modern CSS, Flexbox, Grid, and animations.",
      example: "body { background: #0f172a; color: white; }",
    },
    {
      signature: "<script> ... </script>",
      description: "Add interactive JavaScript with full DOM APIs.",
      example: "document.querySelector('h1').textContent = 'Updated!';",
    },
    {
      signature: "console.log(value)",
      description: "Prints output directly to the SpinOff console panel.",
      example: "console.log('Score:', 42);",
    },
  ],
  buildSandboxHtml(code) {
    if (/<head[^>]*>/i.test(code)) {
      return code.replace(/<head[^>]*>/i, (match) => `${match}\n${CONSOLE_BRIDGE}`);
    }
    return `<!DOCTYPE html><html><head><meta charset="utf-8">${CONSOLE_BRIDGE}</head><body>${code}</body></html>`;
  },
};
