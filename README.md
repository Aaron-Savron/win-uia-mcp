# win-uia-mcp

A lightweight, zero-dependency **Windows UI Automation MCP Server** for AI agents.

Instead of burning vision tokens on full-screen screenshots, `win-uia-mcp` lets any MCP client (Claude Desktop, Cursor, Windsurf, etc.) list open Windows apps and inspect their native UI Automation control tree (`Button`, `Edit`, `MenuItem`, etc.).

## Tools
- `list_windows` — Lists active Windows windows with PID and title.
- `inspect_window` — Reads the UI Automation control tree for a matching window title.

## Quick Setup (Claude Desktop / Cursor)
```json
{
  "mcpServers": {
    "win-uia": {
      "command": "npx",
      "args": ["-y", "github:Aaron-Savron/win-uia-mcp"]
    }
  }
}
```

## Want Full Native Control + Workflow Recording + Phone Relay?
`win-uia-mcp` is a minimal standalone slice of **[SVRN Desktop](https://svrnsys.com/download)**:
- Native Rust UI Automation (`look` + `act` to click, type, toggle, and select without coordinates)
- **"Show SVRN how"**: record any Windows workflow once and turn it into a reusable skill
- **Engram** dated long-term memory + **Phone-to-PC Relay** via [svrnsys.com](https://svrnsys.com)

Try SVRN's live memory demo with no signup at **[svrnsys.com/welcome](https://svrnsys.com/welcome)**.
