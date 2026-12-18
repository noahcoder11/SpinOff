export interface RuntimeDocItem {
  signature: string;
  description: string;
  example: string;
}

export interface RuntimeBuildOptions {
  width: number;
  height: number;
}

export interface RuntimeDefinition {
  /** Unique identifier stored in Program.environment (e.g. "pjs", "webpage", "sql", "p5js", "python") */
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  badgeColor: string;
  accentHex: string;
  fileExtension: string;
  defaultWidth: number;
  defaultHeight: number;
  status: "active" | "coming-soon";
  starterCode: string;
  docs: RuntimeDocItem[];
  /** Builds a self-contained HTML document for the sandboxed iframe runner. */
  buildSandboxHtml: (code: string, options: RuntimeBuildOptions) => string;
}
