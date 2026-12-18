import { pjsRuntime } from "./pjs";
import { webpageRuntime } from "./webpage";
import { sqlRuntime } from "./sql";
import type { RuntimeDefinition } from "./types";

/**
 * Extensible Runtime Registry for SpinOff.
 *
 * To add a new programming language/environment (e.g. p5.js, Python via Pyodide,
 * GLSL Shaders, Lua, Canvas TypeScript):
 * 1. Create a new file in `src/lib/runtimes/<id>.ts` implementing `RuntimeDefinition`.
 * 2. Register it in `RUNTIMES` below.
 * 3. Every editor, sandbox runner, browse filter, and importer automatically supports it!
 */
const upcomingRuntimes: RuntimeDefinition[] = [
  {
    id: "p5js",
    name: "p5.js (Modern Creative Coding)",
    shortName: "p5.js",
    tagline: "Next-gen successor to Processing.js with WebGL & sound (plug-in ready)",
    badgeColor: "bg-pink-500/15 text-pink-300 border-pink-500/30",
    accentHex: "#ec4899",
    fileExtension: ".js",
    defaultWidth: 500,
    defaultHeight: 500,
    status: "coming-soon",
    starterCode: `function setup() {\n  createCanvas(500, 500);\n}\n\nfunction draw() {\n  background(15, 23, 42);\n}`,
    docs: [],
    buildSandboxHtml: () => "",
  },
  {
    id: "python",
    name: "Python (Pyodide)",
    shortName: "Python",
    tagline: "Browser-native Python 3 with turtle & data science (plug-in ready)",
    badgeColor: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    accentHex: "#6366f1",
    fileExtension: ".py",
    defaultWidth: 600,
    defaultHeight: 450,
    status: "coming-soon",
    starterCode: `print("Hello from Python on SpinOff!")`,
    docs: [],
    buildSandboxHtml: () => "",
  },
  {
    id: "glsl",
    name: "GLSL Fragment Shaders",
    shortName: "GLSL",
    tagline: "Real-time GPU fragment shaders with uniforms & mouse input (plug-in ready)",
    badgeColor: "bg-purple-500/15 text-purple-300 border-purple-500/30",
    accentHex: "#a855f7",
    fileExtension: ".glsl",
    defaultWidth: 500,
    defaultHeight: 500,
    status: "coming-soon",
    starterCode: `precision mediump float;\nuniform vec2 u_resolution;\nvoid main() {\n  vec2 uv = gl_FragCoord.xy / u_resolution;\n  gl_FragColor = vec4(uv, 0.7, 1.0);\n}`,
    docs: [],
    buildSandboxHtml: () => "",
  },
];

export const RUNTIMES: Record<string, RuntimeDefinition> = {
  [pjsRuntime.id]: pjsRuntime,
  [webpageRuntime.id]: webpageRuntime,
  [sqlRuntime.id]: sqlRuntime,
  ...Object.fromEntries(upcomingRuntimes.map((r) => [r.id, r])),
};

export const ACTIVE_RUNTIMES: RuntimeDefinition[] = Object.values(RUNTIMES).filter(
  (r) => r.status === "active"
);

export const ALL_RUNTIMES: RuntimeDefinition[] = Object.values(RUNTIMES);

export function getRuntime(id: string): RuntimeDefinition {
  return RUNTIMES[id] ?? pjsRuntime;
}

export function isActiveRuntime(id: string): boolean {
  const r = RUNTIMES[id];
  return Boolean(r && r.status === "active");
}
