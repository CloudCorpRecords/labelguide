# Changelog

## 0.1.0 (2026-11-30)

- First release: a forwarding client for the hosted com.kintoolkit/label-reference MCP server (v1.2.0). All captured tools are answered locally for tools/list, and every tools/call is forwarded upstream over a streamable-HTTP JSON-RPC session (initialize, notifications/initialized, tools/call, honouring the Mcp-Session-Id header when the upstream issues one).
- Tools: `list_calculator_bottles`, `find_label_references`, `get_label_directions`, `list_question_guides`, `get_question_guide` — the full captured surface, 5 of 5 tools.
- Upstream results pass through verbatim, including the isError flag; upstream failures surface as `labelguide error:` text results.
- One bin serves the CLI (one subcommand per tool, plus `--version`) and the stdio MCP server (`mcp` subcommand). The registry record declares no headers on the remote, so no auth header is ever sent.
