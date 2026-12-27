# ACP session watch

ACP session watch adds a read-only panel for sessions that another DSH profile
created in a watched workspace. The default workspace is `~/.dsh/muse`. Each
row shows the session title, workspace, origin, liveness, session start time,
last activity, and a matching ACP child process when one exists.

Open **ACP sessions** at the sidebar foot. Choose a row to read its transcript.
Search matches titles, ids, workspaces and, on DSH 0.4.0-alpha.2 and later,
transcript text. A transcript match opens at the matching message. The panel reads the session log through DSH's session query service. It never
edits, renames, archives, or deletes a session.

## State labels

- **Running**: the bridge log records an open connection for the session, and a
  live ACP child process matches that connection by start time.
- **Idle**: a live local session has no open turn, or a non-bridge session had
  recent activity without a live bridge claim.
- **Finished**: the bridge recorded this session in a closed connection, or the
  session is old and no bridge claim is active.
- **Unknown**: the liveness sources are unavailable, or the bridge log has an
  open connection without a matching child process.

The bridge log does not record a connection id. The process match is therefore
an estimate based on connection time and `ps` elapsed time. Treat liveness as a
useful signal, not as an exclusive lock.

Origin labels say **Bridge** when the session id appears in the bridge log,
**GUI** when the session is live in this GUI process, and **Other** when the
session has neither match.

## What it reads

ACP session watch reads:

- the session list and logs through the documented `sessionPersistence` and
  `sessionQuery` services;
- the bridge status endpoint at `http://127.0.0.1:8893/status.json`;
- the bridge log at `~/.dsh/state/acp-bridge/shim.log`;
- DSH's full-text session index, through the optional `sessionSearch` service;
- each watched session's projection-cache title and turn flag.

It does not read the bridge token file. All HTTP routes use the normal GUI
authentication requirement.

## Limits

- The plugin does not insert external sessions into the native session tree.
  ACP session watch is a separate panel.
- Transcript search does not cover tool results unless the DSH search index is
  configured to include them.
- It summarizes message, reasoning, tool-call, and tool-result entries. Images
  and files appear as text placeholders.
- Transcript text is capped per entry. A long entry shows a truncation note.
- Titles come from projection metadata. When that file is unreadable, the
  plugin logs the error once and tries the session title query instead.
