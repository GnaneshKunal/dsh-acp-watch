# ACP session watch

ACP session watch is a DSH Web plugin. It shows a read-only live panel for
sessions that other DSH profiles created in watched workspaces. The default
workspace is `~/.dsh/muse`, the ACP bridge's bot workspace.

Open **ACP sessions** at the sidebar foot. Rows group by workspace. The panel
supports workspace, origin (bridge/GUI/other), state, and text filters. Select
a row to read its transcript.

## Behavior

- Discovers sessions without a Web restart. It lists the session store on a
  2-second cycle and reads titles from the projection cache when their files
  change.
- Shows running, idle, finished, or unknown state, start time, last activity,
  origin, and the matched ACP child process.
- Reads transcripts through `sessionQuery.readSession`. Pages can be loaded
  earlier. An open transcript refreshes automatically when new activity
  arrives, and polls on a short cycle while the session is live.
- Searches transcript text on DSH 0.4.0-alpha.2 and later, through DSH's own
  full-text index (`ctx.sessionSearch`). Matching rows show a highlighted
  excerpt, and open the transcript at the matching message. Automatic refresh
  waits there until you load the later entries or jump to the latest. On older
  releases, or when the index is disabled, the search box matches title, id,
  and workspace only.
- Labels context that DSH injects as user messages (instructions, runtime
  facts, notices) as **Injected context**, apart from what the user typed.
- Handles missing files, an unreachable bridge endpoint, corrupt projection
  metadata, and unmatched processes as warnings instead of errors.
- Never writes to the session store and never reads the bridge token file.
  All HTTP routes keep the normal GUI authentication requirement.

## Install and use

Install this directory as a local bundle in the Web profile. In the GUI, open
**Plugins**, add the local bundle, and enable **ACP session watch**. Then open
**ACP sessions** at the sidebar foot.

The plugin checks `engines.dsh` against the running DSH version.

## Configuration

Override the `acp-watch` row in the profile's patch layer. All fields are
optional.

```yaml
- id: acp-watch
  config:
    workspaces:
      - ~/.dsh/muse
    bridgeWorkspaces:
      - ~/.dsh/muse
    bridgeLogPath: ~/.dsh/state/acp-bridge/shim.log
    metadataDir: ~/.dsh/storages/session_projcache/sessions
    statusUrl: http://127.0.0.1:8893/status.json
    refreshMs: 2000
    idleAfterMs: 120000
    childMatchWindowMs: 300000
    fetchTimeoutMs: 900
    maxSessions: 500
    transcriptPageSize: 80
```

| Field | Default | Meaning |
|---|---|---:|
| `workspaces` | `["~/.dsh/muse"]` | Session cwd roots shown in the panel. |
| `bridgeWorkspaces` | same as `workspaces` | Roots eligible for bridge log origin matching. |
| `bridgeLogPath` | `~/.dsh/state/acp-bridge/shim.log` | Bridge ledger path. |
| `metadataDir` | `~/.dsh/storages/session_projcache/sessions` | Projection-cache directory. |
| `statusUrl` | `http://127.0.0.1:8893/status.json` | Loopback bridge status endpoint. |
| `refreshMs` | `2000` | Host refresh cycle. |
| `idleAfterMs` | `120000` | Recency window used for an idle fallback. |
| `childMatchWindowMs` | `300000` | Maximum time gap for a connection-to-child match. |
| `fetchTimeoutMs` | `900` | Bridge status request timeout. |
| `maxSessions` | `500` | Maximum indexed rows. |
| `transcriptPageSize` | `80` | Default transcript page size. |

## State model

- **Running**: an open bridge connection recorded the session, and a live ACP
  child process matches that connection by start time.
- **Idle**: a live local session has no open turn, or a non-bridge session had
  recent activity without a live bridge claim.
- **Finished**: a known bridge session has no active connection, or a session
  is old and no bridge claim is active.
- **Unknown**: both liveness sources are unavailable, or the log has an open
  connection record with no matching child process. The row is marked `stale`.

The bridge log has no connection id. Process matching uses approximate `ps`
elapsed time, so multi-connection concurrency can remain ambiguous.

## Origin labels

- **Bridge**: the session id appears in the bridge log.
- **GUI**: the session is live in this GUI process.
- **Other**: the session is stored in a watched workspace without either
  match.

## Routes

All routes require the GUI's normal authenticated Web session:

- `GET /api/acp-watch/snapshot` - current summary and rows. Add `refresh=1` to
  force a host refresh before responding.
- `GET /api/acp-watch/session?id=<id>&before=<index>&limit=<n>` - one transcript
  page. `before` is the opaque cursor from the previous page. Use
  `at=<seq>&field=<field>` from a search result instead to get the page around
  that match; `targetId` names the matching entry.
- `GET /api/acp-watch/search?q=<text>` - up to 50 watched sessions whose text
  matches, with one excerpt each. `available` is `false` without a search index.

## Development

```sh
npm test
npm run check
```

## Known limits

- The plugin does not add external sessions to the native sidebar session tree.
- Transcript search covers what DSH indexes: titles, prompts, responses,
  thinking, and tool calls. Tool results are not indexed by default.
- Transcripts summarize messages, reasoning, tool calls, and tool results.
  Images and files appear as text placeholders.
- Projection metadata is a fast title cache. If it is corrupt, the plugin skips
  its fields, logs once, and tries the title query.

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
