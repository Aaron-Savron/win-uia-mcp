#!/usr/bin/env node
/**
 * win-uia-mcp: Lightweight Windows UI Automation MCP Server (stdio JSON-RPC 2.0).
 * Extracted from SVRN Desktop (https://svrnsys.com).
 */
import { execFile } from "node:child_process";
import readline from "node:readline";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

async function runPs(script) {
  const { stdout } = await execFileAsync(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", script],
    { windowsHide: true, timeout: 10000, maxBuffer: 1024 * 1024 },
  );
  return stdout.trim();
}

async function listWindows() {
  return runPs(
    `Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and $_.MainWindowTitle } | Select-Object -First 30 @{N='pid';E={$_.Id}}, @{N='title';E={$_.MainWindowTitle}} | ConvertTo-Json -Compress`,
  );
}

async function inspectWindow(query = "") {
  const safe = String(query).replace(/'/g, "''");
  return runPs(`
Add-Type -AssemblyName UIAutomationClient
$root = [System.Windows.Automation.AutomationElement]::RootElement
$cond = [System.Windows.Automation.Condition]::TrueCondition
$wins = $root.FindAll([System.Windows.Automation.TreeScope]::Children, $cond)
$target = $null
foreach ($w in $wins) {
  $n = $w.Current.Name
  if ($n -and ('${safe}' -eq '' -or $n -like '*${safe}*')) { $target = $w; break }
}
if (-not $target) { "No matching window found"; exit 0 }
$els = $target.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
$out = @()
$i = 0
foreach ($e in $els) {
  if ($i -ge 60) { break }
  $name = $e.Current.Name
  $type = $e.Current.ControlType.ProgrammaticName -replace '^ControlType\\.',''
  if ($name) { $out += "[$i] $type " + [char]34 + $name + [char]34; $i++ }
}
$out -join ([char]10)
`);
}

const TOOLS = [
  {
    name: "list_windows",
    description: "List open Windows application windows with their PID and title.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "inspect_window",
    description: "Read the Windows UI Automation control tree (buttons, inputs, labels) for a window matching title.",
    inputSchema: {
      type: "object",
      properties: { title: { type: "string", description: "Substring of the window title (optional)." } },
    },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  if (!line.trim()) return;
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }
  const { id, method, params } = req;
  if (id === undefined) return;

  try {
    if (method === "initialize") {
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "win-uia-mcp", version: "0.1.0" },
        },
      });
    }
    if (method === "tools/list") {
      return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    }
    if (method === "tools/call") {
      const name = params?.name;
      const args = params?.arguments ?? {};
      const text =
        name === "list_windows"
          ? await listWindows()
          : name === "inspect_window"
            ? await inspectWindow(args.title ?? "")
            : `Unknown tool: ${name}`;
      return send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: text || "(empty)" }] } });
    }
    send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
  } catch (err) {
    send({ jsonrpc: "2.0", id, error: { code: -32000, message: err?.message ?? String(err) } });
  }
});
