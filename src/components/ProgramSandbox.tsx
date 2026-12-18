"use client";

import { useEffect, useMemo, useState } from "react";
import { getRuntime } from "@/lib/runtimes/registry";

export interface SandboxLogEntry {
  id: number;
  type: "log" | "error";
  text: string;
}

interface ProgramSandboxProps {
  environment: string;
  code: string;
  width: number;
  height: number;
  runKey: number;
  onLog?: (entry: SandboxLogEntry) => void;
}

export function ProgramSandbox({
  environment,
  code,
  width,
  height,
  runKey,
  onLog,
}: ProgramSandboxProps) {
  const [debouncedCode, setDebouncedCode] = useState(code);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedCode(code), 350);
    return () => clearTimeout(t);
  }, [code]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.data?.source !== "spinoff-sandbox") return;
      if (onLog && (event.data.type === "log" || event.data.type === "error")) {
        onLog({
          id: Date.now() + Math.random(),
          type: event.data.type,
          text: String(event.data.payload ?? ""),
        });
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onLog]);

  const srcDoc = useMemo(() => {
    const rt = getRuntime(environment);
    return rt.buildSandboxHtml(debouncedCode, { width, height });
  }, [environment, debouncedCode, width, height]);

  return (
    <div className="relative w-full h-full min-h-[420px] bg-[#0b1120] rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
      <iframe
        key={`${environment}-${runKey}`}
        title="SpinOff Live Program Sandbox"
        sandbox="allow-scripts"
        srcDoc={srcDoc}
        className="w-full h-full min-h-[420px] border-0 bg-[#0b1120]"
      />
    </div>
  );
}
