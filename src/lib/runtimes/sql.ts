import type { RuntimeDefinition } from "./types";

export const sqlRuntime: RuntimeDefinition = {
  id: "sql",
  name: "SQL Database Playground",
  shortName: "SQL",
  tagline: "Create tables, insert records, and run live SQL queries",
  badgeColor: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  accentHex: "#f59e0b",
  fileExtension: ".sql",
  defaultWidth: 600,
  defaultHeight: 450,
  status: "active",
  starterCode: `-- Classic KA-style SQL Playground
CREATE TABLE creators (
  id INTEGER PRIMARY KEY,
  name TEXT,
  specialty TEXT,
  programs INTEGER,
  votes INTEGER
);

INSERT INTO creators VALUES (1, 'Ada', 'PJS Games', 42, 3180);
INSERT INTO creators VALUES (2, 'Nova', 'CSS Art', 29, 2740);
INSERT INTO creators VALUES (3, 'Kairo', '3D Raycasters', 18, 4120);
INSERT INTO creators VALUES (4, 'Mina', 'SQL & Data', 35, 1890);

SELECT name, specialty, votes
FROM creators
WHERE votes > 2000
ORDER BY votes DESC;

SELECT specialty, COUNT(*) AS total_creators, SUM(votes) AS total_votes
FROM creators
GROUP BY specialty;
`,
  docs: [
    {
      signature: "CREATE TABLE name (col TYPE, ...)",
      description: "Defines a new database table in memory.",
      example: "CREATE TABLE scores (id INTEGER, player TEXT, pts INTEGER);",
    },
    {
      signature: "INSERT INTO table VALUES (...)",
      description: "Adds a new row to a table.",
      example: "INSERT INTO scores VALUES (1, 'Alex', 950);",
    },
    {
      signature: "SELECT cols FROM table WHERE ... ORDER BY ...",
      description: "Queries rows with filtering, sorting, grouping, and aggregates.",
      example: "SELECT player, pts FROM scores WHERE pts >= 500 ORDER BY pts DESC;",
    },
  ],
  buildSandboxHtml(code) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 16px;
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    background: #0b1120;
    color: #e2e8f0;
    font-size: 13px;
  }
  h3 {
    margin: 14px 0 6px;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #fbbf24;
  }
  .schema-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
  }
  .schema-pill {
    background: #1e293b;
    border: 1px solid #334155;
    border-radius: 8px;
    padding: 6px 10px;
    font-size: 12px;
  }
  .schema-pill strong { color: #38bdf8; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 16px;
    background: #111827;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid #1f2937;
  }
  th, td {
    text-align: left;
    padding: 8px 10px;
    border-bottom: 1px solid #1f2937;
  }
  th {
    background: #1e293b;
    color: #93c5fd;
    font-weight: 600;
    font-size: 12px;
  }
  tr:hover td { background: rgba(56, 189, 248, 0.06); }
  .error {
    background: rgba(239, 68, 68, 0.14);
    border: 1px solid rgba(239, 68, 68, 0.4);
    color: #fca5a5;
    padding: 10px 12px;
    border-radius: 8px;
    margin-bottom: 12px;
    font-family: ui-monospace, monospace;
  }
  .muted { color: #94a3b8; font-size: 12px; }
</style>
</head>
<body>
<div id="root"></div>
<script>
(function() {
  const root = document.getElementById("root");
  const sqlText = ${JSON.stringify(code)};

  function post(type, payload) {
    try { window.parent.postMessage({ source: "spinoff-sandbox", type, payload }, "*"); } catch (_) {}
  }

  // Lightweight KA-compatible in-browser SQL interpreter
  const tables = {};
  const results = [];
  const errors = [];

  function stripComments(sql) {
    return sql
      .replace(/--[^\\n]*/g, "")
      .replace(/\\/\\*[\\s\\S]*?\\*\\//g, "");
  }

  function splitStatements(sql) {
    const out = [];
    let cur = "";
    let inSingle = false;
    for (let i = 0; i < sql.length; i++) {
      const ch = sql[i];
      if (ch === "'" && sql[i - 1] !== "\\\\") inSingle = !inSingle;
      if (ch === ";" && !inSingle) {
        if (cur.trim()) out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function parseValue(raw) {
    const t = raw.trim();
    if (/^NULL$/i.test(t)) return null;
    if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) {
      return t.slice(1, -1).replace(/''/g, "'");
    }
    const n = Number(t);
    return Number.isNaN(n) ? t : n;
  }

  function splitCSV(str) {
    const res = [];
    let cur = "", inQ = false, depth = 0;
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (c === "'") inQ = !inQ;
      else if (!inQ && c === "(") depth++;
      else if (!inQ && c === ")") depth--;
      if (c === "," && !inQ && depth === 0) {
        res.push(cur.trim());
        cur = "";
      } else {
        cur += c;
      }
    }
    if (cur.trim()) res.push(cur.trim());
    return res;
  }

  function evalWhere(row, clause) {
    if (!clause) return true;
    const orParts = clause.split(/\\s+OR\\s+/i);
    return orParts.some((orPart) => {
      const andParts = orPart.split(/\\s+AND\\s+/i);
      return andParts.every((cond) => {
        const m = cond.trim().match(/^([a-zA-Z0-9_.]+)\\s*(=|!=|<>|>=|<=|>|<|LIKE)\\s*(.+)$/i);
        if (!m) return true;
        const left = row[m[1].includes(".") ? m[1].split(".")[1] : m[1]];
        const op = m[2].toUpperCase();
        const right = parseValue(m[3]);
        if (op === "=") return left == right;
        if (op === "!=" || op === "<>") return left != right;
        if (op === ">") return Number(left) > Number(right);
        if (op === "<") return Number(left) < Number(right);
        if (op === ">=") return Number(left) >= Number(right);
        if (op === "<=") return Number(left) <= Number(right);
        if (op === "LIKE") {
          const rx = new RegExp("^" + String(right).replace(/%/g, ".*").replace(/_/g, ".") + "$", "i");
          return rx.test(String(left ?? ""));
        }
        return true;
      });
    });
  }

  function computeAgg(expr, rows) {
    const m = expr.match(/^(COUNT|SUM|AVG|MIN|MAX)\\s*\\(([^)]+)\\)$/i);
    if (!m) return null;
    const fn = m[1].toUpperCase();
    const col = m[2].trim();
    if (fn === "COUNT") return col === "*" ? rows.length : rows.filter(r => r[col] !== null && r[col] !== undefined).length;
    const vals = rows.map(r => Number(r[col])).filter(v => !Number.isNaN(v));
    if (vals.length === 0) return null;
    if (fn === "SUM") return vals.reduce((a, b) => a + b, 0);
    if (fn === "AVG") return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
    if (fn === "MIN") return Math.min(...vals);
    if (fn === "MAX") return Math.max(...vals);
    return null;
  }

  const statements = splitStatements(stripComments(sqlText));
  for (const stmt of statements) {
    try {
      const createMatch = stmt.match(/^CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?([a-zA-Z0-9_]+)\\s*\\(([\\s\\S]+)\\)$/i);
      if (createMatch) {
        const name = createMatch[1];
        const cols = splitCSV(createMatch[2]).map(def => def.trim().split(/\\s+/)[0]);
        tables[name] = { name, cols, rows: [] };
        continue;
      }

      const insertMatch = stmt.match(/^INSERT\\s+INTO\\s+([a-zA-Z0-9_]+)(?:\\s*\\(([^)]+)\\))?\\s+VALUES\\s*\\(([\\s\\S]+)\\)$/i);
      if (insertMatch) {
        const tbl = tables[insertMatch[1]];
        if (!tbl) throw new Error("Table not found: " + insertMatch[1]);
        const cols = insertMatch[2] ? splitCSV(insertMatch[2]) : tbl.cols;
        const vals = splitCSV(insertMatch[3]).map(parseValue);
        const row = {};
        tbl.cols.forEach(c => (row[c] = null));
        cols.forEach((c, idx) => (row[c] = vals[idx] ?? null));
        tbl.rows.push(row);
        continue;
      }

      const selectMatch = stmt.match(/^SELECT\\s+([\\s\\S]+?)\\s+FROM\\s+([a-zA-Z0-9_]+)(?:\\s+(?:INNER\\s+|LEFT\\s+)?JOIN\\s+([a-zA-Z0-9_]+)\\s+ON\\s+([a-zA-Z0-9_.]+)\\s*=\\s*([a-zA-Z0-9_.]+))?(?:\\s+WHERE\\s+([\\s\\S]+?))?(?:\\s+GROUP\\s+BY\\s+([a-zA-Z0-9_,\\s]+?))?(?:\\s+ORDER\\s+BY\\s+([a-zA-Z0-9_.,\\s]+?))?(?:\\s+LIMIT\\s+(\\d+))?$/i);
      if (selectMatch) {
        const [, selectColsRaw, tableName, joinTable, joinL, joinR, whereClause, groupByRaw, orderByRaw, limitRaw] = selectMatch;
        const tbl = tables[tableName];
        if (!tbl) throw new Error("Table not found: " + tableName);
        let rows = tbl.rows.map(r => ({ ...r }));

        if (joinTable) {
          const jt = tables[joinTable];
          if (!jt) throw new Error("Joined table not found: " + joinTable);
          const lCol = joinL.includes(".") ? joinL.split(".")[1] : joinL;
          const rCol = joinR.includes(".") ? joinR.split(".")[1] : joinR;
          const joined = [];
          for (const r1 of rows) {
            for (const r2 of jt.rows) {
              if (r1[lCol] == r2[rCol]) joined.push({ ...r2, ...r1 });
            }
          }
          rows = joined;
        }

        if (whereClause) rows = rows.filter(r => evalWhere(r, whereClause));

        const colSpecs = splitCSV(selectColsRaw).map(spec => {
          const asMatch = spec.match(/^([\\s\\S]+?)\\s+AS\\s+([a-zA-Z0-9_]+)$/i);
          return asMatch ? { expr: asMatch[1].trim(), label: asMatch[2].trim() } : { expr: spec.trim(), label: spec.trim() };
        });

        const hasAgg = colSpecs.some(c => /^(COUNT|SUM|AVG|MIN|MAX)\\s*\\(/i.test(c.expr));
        let outCols = [];
        let outRows = [];

        if (groupByRaw || hasAgg) {
          const groupKey = groupByRaw ? groupByRaw.trim().split(",")[0].trim() : null;
          const groups = new Map();
          for (const r of rows) {
            const k = groupKey ? String(r[groupKey]) : "__ALL__";
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(r);
          }
          outCols = colSpecs.map(c => c.label);
          for (const [, grpRows] of groups) {
            const outRow = {};
            for (const c of colSpecs) {
              if (/^(COUNT|SUM|AVG|MIN|MAX)\\s*\\(/i.test(c.expr)) {
                outRow[c.label] = computeAgg(c.expr, grpRows);
              } else {
                outRow[c.label] = grpRows[0]?.[c.expr] ?? null;
              }
            }
            outRows.push(outRow);
          }
        } else {
          if (colSpecs.length === 1 && colSpecs[0].expr === "*") {
            outCols = rows.length ? Object.keys(rows[0]) : tbl.cols;
            outRows = rows;
          } else {
            outCols = colSpecs.map(c => c.label);
            outRows = rows.map(r => {
              const o = {};
              for (const c of colSpecs) {
                const key = c.expr.includes(".") ? c.expr.split(".")[1] : c.expr;
                o[c.label] = r[key];
              }
              return o;
            });
          }
        }

        if (orderByRaw) {
          const parts = orderByRaw.trim().split(/\\s+/);
          const col = parts[0];
          const desc = (parts[1] || "").toUpperCase() === "DESC";
          outRows.sort((a, b) => {
            if (a[col] === b[col]) return 0;
            return (a[col] > b[col] ? 1 : -1) * (desc ? -1 : 1);
          });
        }

        if (limitRaw) outRows = outRows.slice(0, Number(limitRaw));
        results.push({ sql: stmt, cols: outCols, rows: outRows });
        continue;
      }

      const updateMatch = stmt.match(/^UPDATE\\s+([a-zA-Z0-9_]+)\\s+SET\\s+([a-zA-Z0-9_]+)\\s*=\\s*(.+?)(?:\\s+WHERE\\s+([\\s\\S]+))?$/i);
      if (updateMatch) {
        const tbl = tables[updateMatch[1]];
        if (!tbl) throw new Error("Table not found: " + updateMatch[1]);
        const val = parseValue(updateMatch[3]);
        tbl.rows.forEach(r => { if (evalWhere(r, updateMatch[4])) r[updateMatch[2]] = val; });
        continue;
      }

      const deleteMatch = stmt.match(/^DELETE\\s+FROM\\s+([a-zA-Z0-9_]+)(?:\\s+WHERE\\s+([\\s\\S]+))?$/i);
      if (deleteMatch) {
        const tbl = tables[deleteMatch[1]];
        if (!tbl) throw new Error("Table not found: " + deleteMatch[1]);
        tbl.rows = tbl.rows.filter(r => !evalWhere(r, deleteMatch[2]));
        continue;
      }

      throw new Error("Unsupported SQL statement: " + stmt.slice(0, 60));
    } catch (err) {
      errors.push(err.message);
      post("error", err.message);
    }
  }

  // Render schema & query results
  let html = "";
  const tableList = Object.values(tables);
  if (tableList.length > 0) {
    html += "<h3>Database Schema</h3><div class='schema-bar'>";
    for (const t of tableList) {
      html += "<div class='schema-pill'><strong>" + t.name + "</strong> (" + t.cols.join(", ") + ") · <span class='muted'>" + t.rows.length + " rows</span></div>";
    }
    html += "</div>";
  }

  for (const err of errors) {
    html += "<div class='error'>SQL Error: " + err.replace(/</g, "&lt;") + "</div>";
  }

  results.forEach((res, idx) => {
    html += "<h3>Query Result #" + (idx + 1) + " (" + res.rows.length + " rows)</h3>";
    html += "<table><thead><tr>" + res.cols.map(c => "<th>" + c + "</th>").join("") + "</tr></thead><tbody>";
    if (res.rows.length === 0) {
      html += "<tr><td colspan='" + res.cols.length + "' class='muted'>No rows returned</td></tr>";
    } else {
      for (const r of res.rows) {
        html += "<tr>" + res.cols.map(c => "<td>" + String(r[c] ?? "NULL").replace(/</g, "&lt;") + "</td>").join("") + "</tr>";
      }
    }
    html += "</tbody></table>";
  });

  if (!html) {
    html = "<p class='muted'>Write CREATE TABLE, INSERT INTO, and SELECT statements to see live results.</p>";
  }
  root.innerHTML = html;
  post("log", "Executed " + statements.length + " SQL statement(s), " + results.length + " result set(s).");
})();
</script>
</body>
</html>`;
  },
};
