window.__ModuleLoader__.load({
  id: 'dsh-acp-watch',
  factory(require) {
    const React = require('react')
    const { useEffect, useRef, useState, useSyncExternalStore } = React
    const h = React.createElement

    const NS = 'acpWatch'
    const PANEL_ID = 'acp-watch'
    const API = '/api/acp-watch'

    const DICTIONARIES = {
      en: {
        'nav.label': 'ACP sessions',
        'nav.tooltip': 'Open ACP session watch',
        'page.eyebrow': 'ACP WATCH',
        'page.title': 'ACP session watch',
        'page.subtitle': 'Read-only live view of sessions created by other DSH profiles.',
        'page.refresh': 'Refresh',
        'page.refreshing': 'Refreshing…',
        'page.updated': 'Updated {time}',
        'page.updatedNow': 'Updated just now',
        'page.watching': 'Watching {paths}',
        'time.unknown': 'unknown',
        'time.justNow': 'just now',
        'status.all': 'All states',
        'status.running': 'Running',
        'status.idle': 'Idle',
        'status.finished': 'Finished',
        'status.unknown': 'Unknown',
        'filter.all': 'All',
        'filter.origin': 'Origin',
        'filter.workspace': 'Workspace',
        'filter.allOrigins': 'All origins',
        'filter.allWorkspaces': 'All workspaces',
        'filter.clear': 'Clear filters',
        'filter.state': 'State',
        'origin.bridge': 'Bridge',
        'origin.gui': 'GUI',
        'origin.other': 'Other',
        'origin.legend': 'Bridge = recorded in the bridge log · GUI = live in this GUI process · Other = stored without a live match',
        'originHelp.bridge': 'Recorded in the bridge log',
        'originHelp.gui': 'Live in this GUI process',
        'originHelp.other': 'Stored without a live match',
        'search.label': 'Search sessions',
        'search.placeholder': 'Search titles, ids, and transcripts',
        'search.searching': 'Searching transcripts…',
        'search.indexing': 'Transcript index is still building. Results may be incomplete.',
        'search.more': 'Showing the best transcript matches. Refine the search to see others.',
        'search.failed': 'Transcript search failed. Showing title, id, and workspace matches only.',
        'loading.sessions': 'Reading sessions…',
        'error.title': 'Could not load sessions',
        'error.body': 'The GUI could not reach the ACP watch host route.',
        'error.tryAgain': 'Retry',
        'banner.store': 'The session store could not be read. Showing the last successful snapshot.',
        'banner.bridge': 'The bridge status endpoint is unavailable. Liveness is estimated.',
        'banner.log': 'The bridge log is unavailable. Liveness falls back to the status endpoint.',
        'banner.stale': 'The bridge log has an open connection with no matching child process.',
        'banner.unmatched': 'An ACP child process is alive, but no bridge connection matched it.',
        'banner.limit': 'Only the newest {count} sessions are shown.',
        'list.groupCount': 'Sessions: {count}',
        'list.matched': '{shown} of {total} shown',
        'list.showMore': 'Show {count} more',
        'list.emptyTitle': 'No sessions in the watched workspaces',
        'list.emptyBody': 'New bridge sessions appear here automatically.',
        'list.noMatchTitle': 'No sessions match these filters',
        'list.noMatchBody': 'Clear the search or choose another filter.',
        'list.readOnly': 'Read-only. Session files are never changed.',
        'row.untitled': 'Untitled session',
        'row.open': 'Open transcript: {title}',
        'row.started': 'Started {time}',
        'row.active': 'Active {time}',
        'row.process': 'PID {pid} · up {time}',
        'row.guiProcess': 'This GUI process',
        'row.noProcess': 'No live process',
        'row.stale': 'stale',
        'row.id': 'Session id',
        'detail.back': 'All sessions',
        'detail.transcript': 'Transcript',
        'detail.details': 'Session details',
        'detail.sessionId': 'Session id',
        'detail.workspacePath': 'Workspace path',
        'detail.started': 'Started',
        'detail.lastActivity': 'Last activity',
        'detail.process': 'Process',
        'detail.turn': 'Turn',
        'detail.turnOpen': 'A turn is in progress',
        'detail.turnClosed': 'No turn is in progress',
        'detail.turnUnknown': 'Turn state is unavailable',
        'detail.logPath': 'Log file',
        'detail.unknownNote': 'Liveness could not be confirmed. The bridge connection may have ended without a matching child process.',
        'detail.gone': 'That session is no longer available.',
        'detail.retry': 'Back to all sessions',
        'transcript.loading': 'Loading transcript…',
        'transcript.error': 'The transcript could not be read.',
        'transcript.tryAgain': 'Retry transcript',
        'transcript.empty': 'This session has no readable messages yet.',
        'transcript.loadEarlier': 'Load earlier',
        'transcript.loadLater': 'Load later',
        'transcript.jumpLatest': 'Jump to latest',
        'transcript.newActivity': 'New activity was recorded.',
        'transcript.reload': 'Reload transcript',
        'transcript.truncated': 'This entry is truncated.',
        'transcript.count': '{shown} of {total} entries shown',
        'transcript.toolArgs': 'Arguments',
        'role.user': 'User',
        'role.assistant': 'Assistant',
        'role.reasoning': 'Reasoning',
        'role.toolCall': 'Tool call',
        'role.toolResult': 'Tool result',
        'role.attachment': 'Attachment',
        'role.context': 'Injected context',
        'badge.error': 'Error',
        'badge.live': 'Live',
      },
      zh: {
        'nav.label': 'ACP 会话',
        'nav.tooltip': '打开 ACP 会话监视',
        'page.eyebrow': 'ACP 监视',
        'page.title': 'ACP 会话监视',
        'page.subtitle': '只读实时查看其他 DSH 配置创建的会话。',
        'page.refresh': '刷新',
        'page.refreshing': '正在刷新…',
        'page.updated': '更新于 {time}',
        'page.updatedNow': '刚刚更新',
        'page.watching': '正在监视 {paths}',
        'time.unknown': '未知',
        'time.justNow': '刚刚',
        'status.all': '所有状态',
        'status.running': '运行中',
        'status.idle': '空闲',
        'status.finished': '已结束',
        'status.unknown': '未知',
        'filter.all': '全部',
        'filter.origin': '来源',
        'filter.workspace': '工作区',
        'filter.allOrigins': '所有来源',
        'filter.allWorkspaces': '所有工作区',
        'filter.clear': '清除筛选',
        'filter.state': '状态',
        'origin.bridge': '桥接',
        'origin.gui': 'GUI',
        'origin.other': '其他',
        'origin.legend': '桥接 = 桥接日志中有记录 · GUI = 当前 GUI 进程中的活动会话 · 其他 = 没有活动匹配的已存储会话',
        'originHelp.bridge': '桥接日志中有记录',
        'originHelp.gui': '当前 GUI 进程中的活动会话',
        'originHelp.other': '没有活动匹配的已存储会话',
        'search.label': '搜索会话',
        'search.placeholder': '搜索标题、ID 和会话内容',
        'search.searching': '正在搜索会话内容…',
        'search.indexing': '会话内容索引仍在构建，结果可能不完整。',
        'search.more': '仅显示最相关的内容匹配。请细化搜索以查看其他结果。',
        'search.failed': '会话内容搜索失败，仅显示标题、ID 和工作区匹配。',
        'loading.sessions': '正在读取会话…',
        'error.title': '无法加载会话',
        'error.body': 'GUI 无法访问 ACP watch 宿主路由。',
        'error.tryAgain': '重试',
        'banner.store': '无法读取会话存储，正在显示上次成功的快照。',
        'banner.bridge': '桥接状态端点不可用，活动状态为估算。',
        'banner.log': '桥接日志不可用，活动状态回退到状态端点。',
        'banner.stale': '桥接日志中有未匹配到子进程的连接。',
        'banner.unmatched': '存在活动的 ACP 子进程，但没有匹配到桥接连接。',
        'banner.limit': '仅显示最新的 {count} 个会话。',
        'list.groupCount': '会话：{count}',
        'list.matched': '显示 {shown} / {total}',
        'list.showMore': '再显示 {count} 个',
        'list.emptyTitle': '监视的工作区中没有会话',
        'list.emptyBody': '新的桥接会话会自动出现在这里。',
        'list.noMatchTitle': '没有符合筛选条件的会话',
        'list.noMatchBody': '清除搜索或选择其他筛选条件。',
        'list.readOnly': '只读。不会修改会话文件。',
        'row.untitled': '未命名会话',
        'row.open': '打开对话记录：{title}',
        'row.started': '开始于 {time}',
        'row.active': '最近活动 {time}',
        'row.process': 'PID {pid} · 已运行 {time}',
        'row.guiProcess': '当前 GUI 进程',
        'row.noProcess': '无活动进程',
        'row.stale': '过期',
        'row.id': '会话 ID',
        'detail.back': '全部会话',
        'detail.transcript': '对话记录',
        'detail.details': '会话详情',
        'detail.sessionId': '会话 ID',
        'detail.workspacePath': '工作区路径',
        'detail.started': '开始时间',
        'detail.lastActivity': '最近活动',
        'detail.process': '进程',
        'detail.turn': '轮次',
        'detail.turnOpen': '有一轮正在进行',
        'detail.turnClosed': '当前没有进行中的轮次',
        'detail.turnUnknown': '轮次状态不可用',
        'detail.logPath': '日志文件',
        'detail.unknownNote': '无法确认活动状态。桥接连接可能已经结束，且没有匹配的子进程。',
        'detail.gone': '该会话已不可用。',
        'detail.retry': '返回全部会话',
        'transcript.loading': '正在加载对话记录…',
        'transcript.error': '无法读取对话记录。',
        'transcript.tryAgain': '重试读取记录',
        'transcript.empty': '此会话尚无可用消息。',
        'transcript.loadEarlier': '加载更早内容',
        'transcript.loadLater': '加载更晚内容',
        'transcript.jumpLatest': '跳到最新',
        'transcript.newActivity': '检测到新的活动。',
        'transcript.reload': '重新加载记录',
        'transcript.truncated': '此条目已截断。',
        'transcript.count': '显示 {shown} / {total} 条',
        'transcript.toolArgs': '参数',
        'role.user': '用户',
        'role.assistant': '助手',
        'role.reasoning': '推理',
        'role.toolCall': '工具调用',
        'role.toolResult': '工具结果',
        'role.attachment': '附件',
        'role.context': '注入的上下文',
        'badge.error': '错误',
        'badge.live': '活动',
      },
    }

    const CSS = `
.aw-root { height:100%; overflow:auto; padding:28px clamp(16px,3.5vw,40px) 46px; box-sizing:border-box; color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-base); font:inherit; font-size:13px; line-height:1.45; }
.aw-root *, .aw-footer, .aw-footer * { box-sizing:border-box; }
.aw-shell { width:100%; max-width:1180px; margin:0 auto; }
.aw-head { display:flex; align-items:flex-start; justify-content:space-between; gap:20px; }
.aw-eyebrow { margin:0 0 6px; color:var(--dsw-alias-label-secondary); font-size:11px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; }
.aw-title { margin:0; font-size:26px; line-height:1.2; font-weight:650; letter-spacing:-.02em; }
.aw-subtitle { margin:8px 0 0; max-width:76ch; color:var(--dsw-alias-label-secondary); }
.aw-head-actions { display:flex; flex:0 0 auto; align-items:center; gap:10px; }
.aw-updated { color:var(--dsw-alias-label-secondary); font-size:12px; white-space:nowrap; }
.aw-btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:6px 11px; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; cursor:pointer; }
.aw-btn:hover { background:var(--dsw-alias-bg-layer-2); }
.aw-btn:focus-visible, .aw-metric:focus-visible, .aw-row:focus-visible, .aw-footer:focus-visible, .aw-link:focus-visible, .aw-select:focus-visible, .aw-search:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.aw-btn:disabled { cursor:default; opacity:.55; }
.aw-btn--quiet { background:transparent; }
.aw-banner { display:flex; gap:8px; align-items:flex-start; margin:14px 0 0; padding:10px 12px; border:1px solid var(--dsw-alias-state-warn-primary); border-radius:9px; color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-layer-1); }
.aw-banner--error { border-color:var(--dsw-alias-state-error-primary); }
.aw-banner-icon { flex:0 0 auto; margin-top:1px; color:var(--dsw-alias-state-warn-primary); }
.aw-banner--error .aw-banner-icon { color:var(--dsw-alias-state-error-primary); }
.aw-metrics { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:10px; margin:22px 0 14px; }
.aw-metric { padding:10px 13px 9px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; text-align:left; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; cursor:pointer; }
.aw-metric:hover { background:var(--dsw-alias-bg-layer-2); }
.aw-metric[aria-pressed="true"] { border-color:var(--dsw-alias-brand-primary); }
.aw-metric-num { display:block; font-size:22px; line-height:1.15; font-weight:650; font-variant-numeric:tabular-nums; }
.aw-metric-label { display:block; margin-top:3px; color:var(--dsw-alias-label-secondary); font-size:12px; }
.aw-toolbar { display:grid; grid-template-columns:minmax(190px,1.5fr) minmax(150px,240px) minmax(135px,180px) auto; gap:10px; align-items:end; padding:12px 0 4px; }
.aw-field { display:flex; flex-direction:column; gap:4px; min-width:0; }
.aw-field-label { color:var(--dsw-alias-label-secondary); font-size:11px; font-weight:600; }
.aw-search, .aw-select { width:100%; height:32px; padding:0 9px; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; }
.aw-search::placeholder { color:var(--dsw-alias-label-secondary); opacity:.82; }
.aw-filter-note { display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:25px; margin-top:4px; color:var(--dsw-alias-label-secondary); font-size:12px; }
.aw-link { padding:0; border:0; background:transparent; color:var(--dsw-alias-brand-primary); font:inherit; font-size:12px; cursor:pointer; text-decoration:underline; text-underline-offset:2px; }
.aw-link:hover { opacity:.8; }
.aw-list { margin-top:8px; }
.aw-group { margin-top:18px; }
.aw-group-head { display:flex; align-items:baseline; gap:8px; flex-wrap:wrap; padding:0 10px 7px; }
.aw-group-title { margin:0; font-size:14px; line-height:1.25; font-weight:650; }
.aw-group-path { color:var(--dsw-alias-label-secondary); font:11px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; overflow-wrap:anywhere; }
.aw-group-count { margin-left:auto; color:var(--dsw-alias-label-secondary); font-size:11px; white-space:nowrap; }
.aw-rows { border-top:1px solid var(--dsw-alias-border-l1); }
.aw-row { display:grid; grid-template-columns:94px minmax(0,1fr) 126px 142px 10px; align-items:center; gap:10px; width:100%; padding:10px 10px; border:0; border-bottom:1px solid var(--dsw-alias-border-l1); border-radius:0; background:transparent; color:inherit; text-align:left; font:inherit; cursor:pointer; }
.aw-row:hover { background:var(--dsw-alias-bg-layer-2); }
.aw-row:last-child { border-bottom-left-radius:8px; border-bottom-right-radius:8px; }
.aw-row-main { min-width:0; display:flex; flex-direction:column; gap:3px; }
.aw-row-title { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:14px; font-weight:560; }
.aw-row-sub { display:flex; align-items:center; gap:7px; min-width:0; color:var(--dsw-alias-label-secondary); font-size:11px; }
.aw-row-snippet { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--dsw-alias-label-secondary); font-size:12px; }
.aw-row-snippet mark { background:transparent; color:var(--dsw-alias-brand-primary); font-weight:600; }
.aw-row-id { flex:0 0 auto; }
.aw-id { padding:1px 5px; border-radius:4px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; overflow-wrap:anywhere; }
.aw-row-activity, .aw-row-process { display:flex; flex-direction:column; gap:3px; min-width:0; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.35; }
.aw-row-activity > span:first-child, .aw-row-process > span:first-child { color:var(--dsw-alias-label-primary); }
.aw-row-chevron { color:var(--dsw-alias-label-secondary); font-size:18px; line-height:1; text-align:right; }
.aw-state { display:inline-flex; align-items:center; gap:5px; width:max-content; max-width:100%; font-size:12px; font-weight:600; white-space:nowrap; }
.aw-state--running { color:var(--dsw-alias-state-success-primary); }
.aw-state--idle { color:var(--dsw-alias-state-warn-primary); }
.aw-state--finished { color:var(--dsw-alias-label-secondary); }
.aw-state--finished .aw-dot { background:var(--dsw-alias-state-idle-primary); }
.aw-state--unknown { color:var(--dsw-alias-state-warn-primary); }
.aw-dot { width:7px; height:7px; flex:0 0 auto; border-radius:50%; background:currentColor; }
.aw-stale-tag { color:var(--dsw-alias-label-secondary); font-size:10px; font-weight:500; }
.aw-origin { display:inline-flex; align-items:center; width:max-content; padding:1px 6px; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; color:var(--dsw-alias-label-secondary); font-size:10px; line-height:1.35; white-space:nowrap; }
.aw-origin--bridge { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-brand-primary); }
.aw-footer { display:inline-flex; align-items:center; gap:7px; max-width:100%; padding:6px 8px; border:0; border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; line-height:1.2; cursor:pointer; }
.aw-footer:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.aw-footer-label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.aw-footer-badge { display:inline-flex; align-items:center; justify-content:center; min-width:16px; height:16px; padding:0 4px; border-radius:999px; background:var(--dsw-alias-state-success-primary); color:var(--dsw-alias-bg-base); font-size:10px; font-weight:700; font-variant-numeric:tabular-nums; }
.aw-more-row { display:flex; justify-content:center; padding:16px 0 0; }
.aw-empty { margin:24px 0 0; padding:34px 20px; border:1px solid var(--dsw-alias-border-l1); border-radius:12px; background:var(--dsw-alias-bg-layer-1); text-align:center; color:var(--dsw-alias-label-secondary); }
.aw-empty-title { margin:0 0 6px; color:var(--dsw-alias-label-primary); font-size:15px; font-weight:600; }
.aw-empty-body { margin:0; }
.aw-footnote { display:flex; justify-content:space-between; gap:16px; flex-wrap:wrap; margin:20px 0 0; color:var(--dsw-alias-label-secondary); font-size:11px; }
.aw-readonly { display:inline-flex; align-items:center; gap:6px; }
.aw-statecard { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; min-height:220px; margin-top:24px; padding:28px; border:1px solid var(--dsw-alias-border-l1); border-radius:12px; background:var(--dsw-alias-bg-layer-1); text-align:center; color:var(--dsw-alias-label-secondary); }
.aw-statecard-title { margin:0; color:var(--dsw-alias-label-primary); font-size:15px; font-weight:600; }
.aw-statecard-body { margin:0; }
.aw-statecard-detail { max-width:70ch; margin:0; color:var(--dsw-alias-label-secondary); font:11px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; overflow-wrap:anywhere; }
.aw-spinner { display:inline-block; width:16px; height:16px; flex:0 0 auto; border:2px solid var(--dsw-alias-border-l2); border-top-color:var(--dsw-alias-brand-primary); border-radius:50%; animation:aw-spin .9s linear infinite; }
@keyframes aw-spin { to { transform:rotate(360deg); } }
.aw-detail-top { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.aw-back { display:inline-flex; align-items:center; gap:5px; padding:4px 0; border:0; background:transparent; color:var(--dsw-alias-brand-primary); font:inherit; font-size:12px; cursor:pointer; }
.aw-back:hover { text-decoration:underline; text-underline-offset:2px; }
.aw-detail { margin-top:10px; }
.aw-detail-title { margin:0; min-width:0; font-size:24px; line-height:1.25; font-weight:650; letter-spacing:-.01em; overflow-wrap:anywhere; }
.aw-detail-tags { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:9px; }
.aw-detail-summary { margin:12px 0 0; padding:16px 18px; border:1px solid var(--dsw-alias-border-l1); border-radius:12px; background:var(--dsw-alias-bg-layer-1); }
.aw-detail-summary-title { margin:0 0 10px; color:var(--dsw-alias-label-secondary); font-size:11px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
.aw-dl { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px 22px; margin:0; }
.aw-dl > div { min-width:0; }
.aw-dl dt { margin:0 0 3px; color:var(--dsw-alias-label-secondary); font-size:11px; }
.aw-dl dd { margin:0; overflow-wrap:anywhere; }
.aw-code { display:block; color:var(--dsw-alias-label-primary); font:11px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; overflow-wrap:anywhere; }
.aw-note { margin:12px 0 0; color:var(--dsw-alias-label-secondary); font-size:12px; }
.aw-origin-legend { margin:6px 0 0; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.4; }
.aw-transcript-head { display:flex; align-items:baseline; justify-content:space-between; gap:12px; flex-wrap:wrap; margin:24px 0 8px; }
.aw-transcript-title { margin:0; font-size:16px; font-weight:650; }
.aw-transcript-count { color:var(--dsw-alias-label-secondary); font-size:12px; }
.aw-transcript { padding-bottom:10px; }
.aw-entry { margin:12px 0; padding:0 0 0 12px; border-left:2px solid var(--dsw-alias-border-l2); }
.aw-entry--user { padding:10px 12px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-1); }
.aw-entry--assistant { border-left-color:var(--dsw-alias-brand-primary); }
.aw-entry--context, .aw-entry--reasoning, .aw-entry--tool-call, .aw-entry--tool-result { border-left-color:var(--dsw-alias-border-l1); }
.aw-entry--target { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:6px; border-radius:4px; }
.aw-entry mark { background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); border-radius:3px; }
.aw-entry-head { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:5px; color:var(--dsw-alias-label-secondary); font-size:11px; font-weight:600; }
.aw-entry-name { padding:1px 5px; border-radius:4px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; }
.aw-entry-time { margin-left:auto; font-weight:400; }
.aw-entry-error { color:var(--dsw-alias-state-error-primary); }
.aw-text { margin:0; white-space:pre-wrap; overflow-wrap:anywhere; }
.aw-pre { margin:8px 0 0; white-space:pre-wrap; overflow-wrap:anywhere; font:12px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; }
.aw-truncated { margin:5px 0 0; color:var(--dsw-alias-state-warn-primary); font-size:11px; }
details.aw-entry { padding-left:12px; }
details.aw-entry > summary { list-style:none; cursor:pointer; }
details.aw-entry > summary::-webkit-details-marker { display:none; }
details.aw-entry > summary::before { content:'▸'; display:inline-block; width:13px; color:var(--dsw-alias-label-secondary); }
details.aw-entry[open] > summary::before { content:'▾'; }
details.aw-entry > summary .aw-entry-head { display:inline-flex; margin:0; }
.aw-transcript-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin:8px 0 14px; }
.aw-transcript-empty { margin:12px 0; padding:20px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; color:var(--dsw-alias-label-secondary); text-align:center; }
.aw-sr { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
@media (max-width:920px) {
  .aw-head { flex-wrap:wrap; }
  .aw-toolbar { grid-template-columns:1fr 1fr; }
  .aw-toolbar .aw-field:first-child { grid-column:1 / -1; }
  .aw-toolbar .aw-btn { justify-self:start; }
  .aw-row { grid-template-columns:94px minmax(0,1fr) 132px 12px; }
  .aw-row-activity { display:none; }
}
@media (max-width:620px) {
  .aw-root { padding-top:20px; }
  .aw-title { font-size:22px; }
  .aw-metrics { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .aw-toolbar { grid-template-columns:1fr; }
  .aw-row { grid-template-columns:86px minmax(0,1fr) 12px; }
  .aw-row-process { display:none; }
  .aw-dl { grid-template-columns:1fr; }
  .aw-group-count { margin-left:0; }
}
@media (prefers-reduced-motion: reduce) { .aw-spinner { animation:none; } }
`

    function createWatchStore() {
      let state = {
        phase: 'loading',
        snapshot: null,
        error: null,
        fetching: false,
        lastFetchAt: 0,
      }
      const listeners = new Set()
      let active = null
      let timer = null
      let started = false
      let visibilityHandler = null

      function emit() {
        for (const listener of [...listeners]) listener()
      }

      function setState(patch) {
        state = { ...state, ...patch }
        emit()
      }

      async function fetchJson(url) {
        const response = await fetch(url, {
          method: 'GET',
          headers: { accept: 'application/json' },
          credentials: 'same-origin',
          cache: 'no-store',
        })
        let payload = null
        try {
          payload = await response.json()
        } catch {
          // Report the HTTP failure below.
        }
        if (!response.ok) {
          const detail = payload?.error?.message || ('HTTP ' + response.status)
          throw new Error(detail)
        }
        return payload
      }

      function refresh(manual = false) {
        if (active) return active
        setState({ fetching: true })
        active = (async () => {
          try {
            const data = await fetchJson(API + '/snapshot' + (manual ? '?refresh=1' : ''))
            if (!data || !Array.isArray(data.sessions)) throw new Error('Invalid snapshot payload')
            setState({
              phase: 'ready',
              snapshot: data,
              error: null,
              fetching: false,
              lastFetchAt: Date.now(),
            })
          } catch (error) {
            setState({
              phase: state.snapshot ? 'ready' : 'error',
              error: error?.message || String(error),
              fetching: false,
            })
          } finally {
            active = null
          }
        })()
        return active
      }

      function start() {
        if (started) return
        started = true
        void refresh()
        timer = setInterval(() => {
          if (!document.hidden) void refresh()
        }, 1500)
        visibilityHandler = () => {
          if (!document.hidden) void refresh()
        }
        document.addEventListener('visibilitychange', visibilityHandler)
      }

      function stop() {
        started = false
        if (timer) clearInterval(timer)
        timer = null
        if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler)
        visibilityHandler = null
      }

      function subscribe(listener) {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }

      function getSnapshot() {
        return state
      }

      return { subscribe, getSnapshot, refresh, start, stop }
    }

    const store = createWatchStore()

    function relativeTime(timestamp, now, locale, t) {
      if (!Number.isFinite(timestamp)) return t('time.unknown')
      const seconds = Math.round((timestamp - now) / 1000)
      if (Math.abs(seconds) < 5) return t('time.justNow')
      const absolute = Math.abs(seconds)
      let unit = 'second'
      let value = seconds
      if (absolute >= 60 * 60 * 24 * 30) {
        unit = 'month'
        value = Math.round(seconds / (60 * 60 * 24 * 30))
      } else if (absolute >= 60 * 60 * 24) {
        unit = 'day'
        value = Math.round(seconds / (60 * 60 * 24))
      } else if (absolute >= 3600) {
        unit = 'hour'
        value = Math.round(seconds / 3600)
      } else if (absolute >= 60) {
        unit = 'minute'
        value = Math.round(seconds / 60)
      }
      try {
        return new Intl.RelativeTimeFormat(locale || 'en', { numeric: 'always' }).format(value, unit)
      } catch {
        return value + ' ' + unit
      }
    }

    function absoluteTime(timestamp, locale) {
      if (!Number.isFinite(timestamp)) return '—'
      try {
        return new Intl.DateTimeFormat(locale || 'en', {
          dateStyle: 'medium',
          timeStyle: 'medium',
        }).format(timestamp)
      } catch {
        return new Date(timestamp).toLocaleString()
      }
    }

    function watchGlyph(size) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 36 36',
          fill: 'none',
          xmlns: 'http://www.w3.org/2000/svg',
          'aria-hidden': true,
          focusable: false,
        },
        h('rect', { x: 11.2, y: 6.2, width: 17.4, height: 14.6, rx: 2.8, fill: '#A5C8FF', fillOpacity: 0.55 }),
        h('path', { d: 'M17 10.2H22.6', stroke: '#7396D9', strokeWidth: 1.6, strokeLinecap: 'round' }),
        h('rect', { x: 6.4, y: 12.6, width: 22.8, height: 17.2, rx: 3, fill: 'url(#acp-watch-panel-inline)' }),
        h('circle', { cx: 24.6, cy: 17.4, r: 1.8, fill: '#B9F7D1' }),
        h('path', { d: 'M10.6 17.5H20.3M10.6 21.1H18.2M10.6 24.7H15.8', stroke: '#FFFFFF', strokeWidth: 1.7, strokeLinecap: 'round' }),
        h(
          'defs',
          null,
          h(
            'linearGradient',
            { id: 'acp-watch-panel-inline', x1: 9, y1: 13, x2: 28, y2: 30, gradientUnits: 'userSpaceOnUse' },
            h('stop', { stopColor: '#7AC2FF' }),
            h('stop', { offset: 1, stopColor: '#4A65E8' }),
          ),
        ),
      )
    }

    function Styles() {
      return h('style', null, CSS)
    }

    function Spinner() {
      return h('span', { className: 'aw-spinner', 'aria-hidden': true })
    }

    function StateBadge({ state, stale, t }) {
      return h(
        'span',
        { className: 'aw-state aw-state--' + state, 'data-state': state },
        h('span', { className: 'aw-dot', 'aria-hidden': true }),
        h('span', null, t('status.' + state)),
        stale ? h('span', { className: 'aw-stale-tag' }, '· ' + t('row.stale')) : null,
      )
    }

    function OriginBadge({ origin, t }) {
      return h('span', { className: 'aw-origin aw-origin--' + origin, title: t('originHelp.' + origin) }, t('origin.' + origin))
    }

    function Banner({ tone, children }) {
      return h(
        'div',
        { className: 'aw-banner' + (tone === 'error' ? ' aw-banner--error' : ''), role: 'status' },
        h('span', { className: 'aw-banner-icon', 'aria-hidden': true }, '!'),
        h('span', null, children),
      )
    }

    function SidebarAction({ wide, t, open }) {
      const watchState = useSyncExternalStore(store.subscribe, store.getSnapshot)
      const running = watchState.snapshot?.summary?.running ?? 0
      const label = t('nav.tooltip')
      const accessible = running > 0
        ? label + ' · ' + t('status.running') + ': ' + running
        : label
      return h(
        React.Fragment,
        null,
        h(Styles),
        h(
          'button',
          {
            type: 'button',
            className: 'aw-footer',
            onClick: open,
            title: label,
            'aria-label': accessible,
            'data-acp-watch': 'nav',
          },
          watchGlyph(18),
          wide ? h('span', { className: 'aw-footer-label' }, t('nav.label')) : null,
          running > 0
            ? h('span', { className: 'aw-footer-badge', 'aria-label': t('status.running') + ': ' + running }, String(running))
            : null,
        ),
      )
    }

    /** Split a snippet into text and <mark> nodes from ascending [start, end) spans. */
    function highlighted(snippet, spans) {
      const nodes = []
      let at = 0
      for (const span of spans || []) {
        if (span.start > at) nodes.push(snippet.slice(at, span.start))
        nodes.push(h('mark', { key: span.start }, snippet.slice(span.start, span.end)))
        at = span.end
      }
      if (at < snippet.length) nodes.push(snippet.slice(at))
      return nodes
    }

    /**
     * Find a search match inside the full entry text. The index stores NFC text
     * with collapsed whitespace, so the snippet is matched with flexible spaces.
     * Returns nodes with the match marked and how many snippet parts were found,
     * or null when no highlighted part is in this entry.
     */
    function locateMatch(entryText, hit) {
      const source = entryText.normalize('NFC')
      let parts = []
      let at = 0
      for (const span of hit.highlights || []) {
        parts.push({ text: hit.snippet.slice(at, span.start) }, { text: hit.snippet.slice(span.start, span.end), mark: true })
        at = span.end
      }
      if (parts.length === 0) return null
      // The text before the first highlight tells repeated words apart.
      parts[0].text = parts[0].text.replace(/^…/, '').trimStart()
      // The snippet can begin with text this entry lacks, such as a tool name.
      // Drop leading parts until the rest is found.
      while (parts.length > 0) {
        const match = new RegExp(parts
          .map(part => '(' + part.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') + ')')
          .join('')).exec(source)
        if (match) {
          return {
            found: parts.length,
            nodes: [
              source.slice(0, match.index),
              ...parts.map((part, index) => (part.mark ? h('mark', { key: index }, match[index + 1]) : match[index + 1])),
              source.slice(match.index + match[0].length),
            ],
          }
        }
        parts = parts.slice(parts[0].mark ? 2 : 1)
      }
      return null
    }

    /**
     * Pick the entry to open for a search match. The index joins all text blocks
     * of one message, while the transcript shows an entry for each block.
     */
    function findTarget(page, hit) {
      const first = hit && page.targetId ? page.entries.find(entry => entry.id === page.targetId) : null
      if (!first) return null
      let best = { id: first.id, found: 0, nodes: null }
      for (const entry of page.entries) {
        if (entry.seq !== first.seq || entry.kind !== first.kind) continue
        const located = locateMatch(entry.text, hit)
        if (located && located.found > best.found) best = { id: entry.id, ...located }
      }
      return best
    }

    const NO_HITS = { query: '', phase: 'idle', byId: new Map(), hasMore: false, indexing: false }

    /** Debounced full-text search. Re-queries for a while when the index is still building. */
    function useTranscriptSearch(query) {
      const [result, setResult] = useState(NO_HITS)
      useEffect(() => {
        // One character matches nearly every transcript.
        if (query.length < 2) {
          setResult(NO_HITS)
          return undefined
        }
        const controller = new AbortController()
        let timer = null
        let retries = 15
        async function run() {
          try {
            const response = await fetch(API + '/search?' + new URLSearchParams({ q: query }), {
              headers: { accept: 'application/json' },
              credentials: 'same-origin',
              cache: 'no-store',
              signal: controller.signal,
            })
            // A host still running an older plugin version has no search route.
            if (response.status === 404) {
              if (!controller.signal.aborted) setResult({ ...NO_HITS, query, phase: 'ready' })
              return
            }
            const data = await response.json()
            if (!response.ok) throw new Error(data?.error?.message || ('HTTP ' + response.status))
            if (controller.signal.aborted) return
            setResult({
              query,
              phase: 'ready',
              byId: new Map(data.items.map(item => [item.id, item])),
              hasMore: data.hasMore,
              indexing: data.indexing,
            })
            if (data.indexing && retries-- > 0) timer = setTimeout(run, 2000)
          } catch {
            if (controller.signal.aborted) return
            // A failed retry keeps the hits already shown for this query.
            setResult(current => (current.query === query && current.phase === 'ready'
              ? { ...current, indexing: false }
              : { ...NO_HITS, query, phase: 'error' }))
          }
        }
        timer = setTimeout(run, 250)
        return () => {
          clearTimeout(timer)
          controller.abort()
        }
      }, [query])
      if (query.length < 2) return NO_HITS
      // Keep the previous hits until new ones arrive, so rows do not flicker while typing.
      return result.query === query ? result : { ...result, phase: 'loading' }
    }

    function SessionRow({ session, hit, t, locale, now, onOpen }) {
      const title = session.title || t('row.untitled')
      const active = relativeTime(session.lastActivityAt, now, locale, t)
      const started = relativeTime(session.startedAt, now, locale, t)
      let processText = t('row.noProcess')
      let processDetail = ''
      if (session.child) {
        processText = t('row.process', { pid: String(session.child.pid), time: session.child.etime || '—' })
      } else if (session.live) {
        processText = t('row.guiProcess')
      }
      if (session.turnOpen) processDetail = t('detail.turnOpen')
      const rowLabel = [
        t('row.open', { title }),
        t('status.' + session.state),
        t('origin.' + session.origin),
        t('row.active', { time: active }),
        t('row.started', { time: started }),
        processText,
        ...(hit && hit.field !== 'title' ? [hit.snippet] : []),
      ].join(' · ')
      return h(
        'button',
        {
          type: 'button',
          className: 'aw-row',
          onClick: () => onOpen(session.id, hit),
          'aria-label': rowLabel,
          'data-session-id': session.id,
        },
        h(StateBadge, { state: session.state, stale: session.stale, t }),
        h(
          'span',
          { className: 'aw-row-main' },
          h('span', { className: 'aw-row-title' }, title),
          hit && hit.field !== 'title'
            ? h('span', { className: 'aw-row-snippet' }, ...highlighted(hit.snippet, hit.highlights))
            : null,
          h(
            'span',
            { className: 'aw-row-sub' },
            h('code', { className: 'aw-id aw-row-id', title: session.id }, session.id.slice(0, 8)),
            h(OriginBadge, { origin: session.origin, t }),
            h('span', null, session.cwd),
          ),
        ),
        h(
          'span',
          { className: 'aw-row-activity' },
          h('span', { title: absoluteTime(session.lastActivityAt, locale) }, active),
          h('span', { title: absoluteTime(session.startedAt, locale) }, t('row.started', { time: started })),
        ),
        h(
          'span',
          { className: 'aw-row-process' },
          h('span', { title: processDetail }, processText),
          processDetail ? h('span', null, processDetail) : null,
        ),
        h('span', { className: 'aw-row-chevron', 'aria-hidden': true }, '›'),
      )
    }

    function sessionMatches(session, term, hits, originFilter, workspaceFilter, statusFilter) {
      if (originFilter !== 'all' && session.origin !== originFilter) return false
      if (workspaceFilter !== 'all' && session.cwd !== workspaceFilter) return false
      if (statusFilter !== 'all' && session.state !== statusFilter) return false
      if (!term || hits.has(session.id)) return true
      const haystack = [session.title, session.id, session.cwd, session.workspace].join(' ').toLowerCase()
      return haystack.includes(term)
    }

    function snapshotBanners(snapshot, error, t) {
      const banners = []
      if (error) banners.push({ tone: 'error', text: t('error.body') + ' ' + error })
      if (snapshot?.health?.store?.ok === false) banners.push({ tone: 'error', text: t('banner.store') })
      if (snapshot?.health?.bridge?.ok === false) banners.push({ tone: 'warn', text: t('banner.bridge') })
      if (snapshot?.health?.log?.ok === false) banners.push({ tone: 'warn', text: t('banner.log') })
      if (snapshot?.warnings?.includes('stale-connection')) banners.push({ tone: 'warn', text: t('banner.stale') })
      if (snapshot?.warnings?.includes('unmatched-child')) banners.push({ tone: 'warn', text: t('banner.unmatched') })
      if (snapshot?.warnings?.includes('session-limit-reached')) {
        banners.push({ tone: 'warn', text: t('banner.limit', { count: String(snapshot.sessions.length) }) })
      }
      return banners
    }

    function SessionList({ t, locale, onRefresh, refreshBusy, updatedAt, snapshot, error, phase, onOpen }) {
      const [search, setSearch] = useState('')
      const [originFilter, setOriginFilter] = useState('all')
      const [workspaceFilter, setWorkspaceFilter] = useState('all')
      const [statusFilter, setStatusFilter] = useState('all')
      const [visibleLimit, setVisibleLimit] = useState(50)
      const now = Date.now()
      const transcriptSearch = useTranscriptSearch(search.trim())

      useEffect(() => {
        setVisibleLimit(50)
      }, [search, originFilter, workspaceFilter, statusFilter])

      if (!snapshot) {
        const failed = phase === 'error'
        return h(
          'div',
          { className: 'aw-shell' },
            h(
              'header',
              { className: 'aw-head' },
              h('div', null, h('p', { className: 'aw-eyebrow' }, t('page.eyebrow')), h('h1', { className: 'aw-title' }, t('page.title')), h('p', { className: 'aw-subtitle' }, t('page.subtitle'))),
              h('div', { className: 'aw-head-actions' }, h('button', { type: 'button', className: 'aw-btn', onClick: () => onRefresh(true), disabled: refreshBusy }, refreshBusy ? t('page.refreshing') : t('page.refresh'))),
            ),
            h(
              'div',
              { className: 'aw-statecard', role: 'status' },
              failed ? null : h(Spinner),
              h('p', { className: 'aw-statecard-title' }, failed ? t('error.title') : t('loading.sessions')),
              failed ? h('p', { className: 'aw-statecard-body' }, t('error.body')) : null,
              failed && error ? h('p', { className: 'aw-statecard-detail' }, error) : null,
              failed ? h('button', { type: 'button', className: 'aw-btn', onClick: () => onRefresh(false) }, t('error.tryAgain')) : null,
            ),
        )
      }

      const term = search.trim().toLowerCase()
      const allSessions = snapshot.sessions
      const matched = allSessions.filter(session => sessionMatches(session, term, transcriptSearch.byId, originFilter, workspaceFilter, statusFilter))
      const groups = []
      let remaining = visibleLimit
      let shown = 0
      const workspaceRows = snapshot.workspaces || []
      const workspaceSeen = new Set()
      for (const workspace of workspaceRows) {
        workspaceSeen.add(workspace.path)
        if (remaining <= 0) continue
        const rows = matched
          .filter(session => session.cwd === workspace.path)
          .sort((left, right) => Number(right.lastActivityAt ?? 0) - Number(left.lastActivityAt ?? 0))
        if (rows.length === 0) continue
        const page = rows.slice(0, remaining)
        groups.push({ workspace, rows: page })
        remaining -= page.length
        shown += page.length
      }
      for (const session of matched) {
        if (workspaceSeen.has(session.cwd) || remaining <= 0) continue
        groups.push({
          workspace: { path: session.cwd, label: session.workspace, count: 1 },
          rows: [session],
        })
        remaining -= 1
        shown += 1
      }
      const hiddenCount = matched.length - shown
      const searchNote = transcriptSearch.phase === 'loading'
        ? t('search.searching')
        : transcriptSearch.phase === 'error'
          ? t('search.failed')
          : transcriptSearch.indexing
            ? t('search.indexing')
            : transcriptSearch.hasMore
              ? t('search.more')
              : ''
      const filtersActive = Boolean(search.trim()) || originFilter !== 'all' || workspaceFilter !== 'all' || statusFilter !== 'all'
      const banners = snapshotBanners(snapshot, error, t)
      const summary = snapshot.summary || { running: 0, idle: 0, finished: 0, unknown: 0, total: 0 }
      const originCounts = summary.origins || {}
      const watching = (snapshot.watching || []).map(item => item.label || item.path).join(', ')

      return h(
        'div',
        { className: 'aw-shell' },
          h(
            'header',
            { className: 'aw-head' },
            h(
              'div',
              null,
              h('p', { className: 'aw-eyebrow' }, t('page.eyebrow')),
              h('h1', { className: 'aw-title' }, t('page.title')),
              h('p', { className: 'aw-subtitle' }, t('page.subtitle')),
              watching ? h('p', { className: 'aw-note' }, t('page.watching', { paths: watching })) : null,
            ),
            h(
              'div',
              { className: 'aw-head-actions' },
              updatedAt
                ? h('span', { className: 'aw-updated' }, t('page.updated', { time: relativeTime(updatedAt, now, locale, t) }))
                : null,
              h(
                'button',
                { type: 'button', className: 'aw-btn', onClick: () => onRefresh(true), disabled: refreshBusy },
                refreshBusy ? t('page.refreshing') : t('page.refresh'),
              ),
            ),
          ),
          banners.length > 0
            ? h('div', { 'aria-live': 'polite' }, ...banners.map((banner, index) => h(Banner, { key: index, tone: banner.tone }, banner.text)))
            : null,
          h(
            'div',
            { className: 'aw-metrics', role: 'group', 'aria-label': t('filter.state') },
            ['running', 'idle', 'finished', 'unknown'].map(state =>
              h(
                'button',
                {
                  key: state,
                  type: 'button',
                  className: 'aw-metric',
                  'aria-pressed': statusFilter === state ? 'true' : 'false',
                  onClick: () => setStatusFilter(current => (current === state ? 'all' : state)),
                },
                h('span', { className: 'aw-metric-num' }, String(summary[state] ?? 0)),
                h('span', { className: 'aw-metric-label' }, t('status.' + state)),
              ),
            ),
          ),
          h(
            'div',
            { className: 'aw-toolbar' },
            h(
              'label',
              { className: 'aw-field' },
              h('span', { className: 'aw-field-label' }, t('search.label')),
              h('input', {
                className: 'aw-search',
                type: 'search',
                value: search,
                placeholder: t('search.placeholder'),
                maxLength: 500,
                onChange: event => setSearch(event.target.value),
              }),
            ),
            h(
              'label',
              { className: 'aw-field' },
              h('span', { className: 'aw-field-label' }, t('filter.workspace')),
              h(
                'select',
                {
                  className: 'aw-select',
                  value: workspaceFilter,
                  onChange: event => setWorkspaceFilter(event.target.value),
                },
                h('option', { value: 'all' }, t('filter.allWorkspaces')),
                ...(snapshot.workspaces || []).map(workspace =>
                  h('option', { key: workspace.path, value: workspace.path }, workspace.label + ' (' + workspace.count + ')'),
                ),
              ),
            ),
            h(
              'label',
              { className: 'aw-field' },
              h('span', { className: 'aw-field-label' }, t('filter.origin')),
              h(
                'select',
                {
                  className: 'aw-select',
                  value: originFilter,
                  onChange: event => setOriginFilter(event.target.value),
                },
                h('option', { value: 'all' }, t('filter.allOrigins')),
                ['bridge', 'gui', 'other'].map(origin =>
                  h('option', { key: origin, value: origin }, t('origin.' + origin) + ' (' + (originCounts[origin] ?? 0) + ')'),
                ),
              ),
            ),
            h(
              'span',
              { className: 'aw-field' },
              h('span', { className: 'aw-field-label', 'aria-hidden': true }, ' '),
              filtersActive
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'aw-btn aw-btn--quiet',
                      onClick: () => {
                        setSearch('')
                        setOriginFilter('all')
                        setWorkspaceFilter('all')
                        setStatusFilter('all')
                      },
                    },
                    t('filter.clear'),
                  )
                : null,
            ),
          ),
          h(
            'div',
            { className: 'aw-filter-note', 'aria-live': 'polite' },
            h('span', null, t('list.matched', { shown: String(shown), total: String(matched.length) })),
            searchNote ? h('span', null, searchNote) : null,
            statusFilter !== 'all' ? h('span', null, t('status.' + statusFilter)) : null,
          ),
          h('p', { className: 'aw-origin-legend' }, t('origin.legend')),
          matched.length === 0 && transcriptSearch.phase !== 'loading'
            ? h(
                'div',
                { className: 'aw-empty' },
                h('p', { className: 'aw-empty-title' }, allSessions.length === 0 ? t('list.emptyTitle') : t('list.noMatchTitle')),
                h('p', { className: 'aw-empty-body' }, allSessions.length === 0 ? t('list.emptyBody') : t('list.noMatchBody')),
              )
            : h(
                'div',
                { className: 'aw-list' },
                ...groups.map(group =>
                  h(
                    'section',
                    { key: group.workspace.path, className: 'aw-group', 'aria-label': group.workspace.label },
                    h(
                      'div',
                      { className: 'aw-group-head' },
                      h('h2', { className: 'aw-group-title' }, group.workspace.label),
                      h('span', { className: 'aw-group-path' }, group.workspace.path),
                      h('span', { className: 'aw-group-count' }, t('list.groupCount', { count: String(group.rows.length) })),
                    ),
                    h(
                      'div',
                      { className: 'aw-rows' },
                      ...group.rows.map(session =>
                        h(SessionRow, { key: session.id, session, hit: transcriptSearch.byId.get(session.id), t, locale, now, onOpen }),
                      ),
                    ),
                  ),
                ),
              ),
          hiddenCount > 0
            ? h(
                'div',
                { className: 'aw-more-row' },
                h(
                  'button',
                  { type: 'button', className: 'aw-btn', onClick: () => setVisibleLimit(current => current + 50) },
                  t('list.showMore', { count: String(Math.min(50, hiddenCount)) }),
                ),
              )
            : null,
          h(
            'div',
            { className: 'aw-footnote' },
            h('span', { className: 'aw-readonly' }, '● ', t('list.readOnly')),
            h('span', null, t('page.eyebrow')),
        ),
      )
    }

    /** `target` and `targetRef` are set only on the entry a search result opened. */
    function TranscriptEntry({ entry, target, targetRef, t, locale }) {
      const time = entry.time ? absoluteTime(entry.time, locale) : ''
      const label =
        entry.kind === 'tool-call'
          ? t('role.toolCall')
          : entry.kind === 'tool-result'
            ? t('role.toolResult')
            : entry.kind === 'reasoning'
              ? t('role.reasoning')
              : entry.kind === 'attachment'
                ? t('role.attachment')
                : entry.kind === 'context'
                  ? t('role.context')
                : entry.kind === 'user'
                  ? t('role.user')
                  : t('role.assistant')
      const head = h(
        'div',
        { className: 'aw-entry-head' },
        h('span', null, label),
        entry.name ? h('code', { className: 'aw-entry-name' }, entry.name) : null,
        entry.isError ? h('span', { className: 'aw-entry-error' }, t('badge.error')) : null,
        time ? h('span', { className: 'aw-entry-time', title: time }, time) : null,
      )
      const content = target?.nodes ?? entry.text
      const className = 'aw-entry aw-entry--' + entry.kind + (target ? ' aw-entry--target' : '')
      const body = h('pre', { className: 'aw-pre' }, content)
      const truncated = entry.truncated ? h('p', { className: 'aw-truncated' }, t('transcript.truncated')) : null
      if (entry.kind === 'context' || entry.kind === 'reasoning' || entry.kind === 'tool-call' || entry.kind === 'tool-result') {
        return h(
          'details',
          { className, 'data-kind': entry.kind, ref: targetRef, open: target ? true : undefined },
          h('summary', null, head),
          body,
          truncated,
        )
      }
      return h(
        'article',
        { className, 'data-kind': entry.kind, ref: targetRef },
        head,
        entry.kind === 'user' || entry.kind === 'assistant'
          ? h('div', { className: 'aw-text' }, content)
          : body,
        truncated,
      )
    }

    /** Join a page onto the entries already shown, by transcript position. */
    function joinPages(current, data) {
      const byPosition = new Map()
      current.entries.forEach((entry, index) => byPosition.set(current.start + index, entry))
      data.entries.forEach((entry, index) => byPosition.set(data.start + index, entry))
      const positions = [...byPosition.keys()].sort((left, right) => left - right)
      const start = positions.length > 0 ? positions[0] : data.start
      return {
        entries: positions.map(position => byPosition.get(position)),
        start,
        hasEarlier: start > 0,
        nextBefore: start > 0 ? start : null,
      }
    }

    /** `match` is the search hit that opened this session, if any. */
    function SessionDetail({ session, match, t, locale, onBack }) {
      const [page, setPage] = useState({ phase: 'loading', entries: [], total: 0, hasEarlier: false, nextBefore: null })
      const [error, setError] = useState(null)
      const [loadingEarlier, setLoadingEarlier] = useState(false)
      const [loadingLatest, setLoadingLatest] = useState(false)
      const [loadingLater, setLoadingLater] = useState(false)
      const targetRef = useRef(null)
      const endRef = useRef(null)
      const requestId = useRef(0)
      const controller = useRef(null)
      const latestRequestRef = useRef(null)
      const detailStateRef = useRef(null)
      const loadedActivity = page.activityAt
      const hasNewActivity = Number.isFinite(session.lastActivityAt) && Number.isFinite(loadedActivity) && session.lastActivityAt > loadedActivity

      function transcriptUrl(before, mode) {
        const params = new URLSearchParams({ id: session.id, limit: '80' })
        if (before !== null && before !== undefined) params.set('before', String(before))
        if (mode === 'match') {
          params.set('at', String(match.seq))
          params.set('field', match.field)
        }
        return API + '/session?' + params.toString()
      }

      async function requestTranscript(before, mode) {
        const id = ++requestId.current
        if (controller.current) controller.current.abort()
        const local = new AbortController()
        controller.current = local
        if (mode === 'older') setLoadingEarlier(true)
        else if (mode === 'later') setLoadingLater(true)
        else if (mode === 'latest' || mode === 'jump') setLoadingLatest(true)
        try {
          const response = await fetch(transcriptUrl(before, mode), {
            method: 'GET',
            headers: { accept: 'application/json' },
            credentials: 'same-origin',
            cache: 'no-store',
            signal: local.signal,
          })
          const data = await response.json()
          if (!response.ok) throw new Error(data?.error?.message || ('HTTP ' + response.status))
          if (id !== requestId.current) return
          const freshActivityAt = data.session?.lastActivityAt ?? session.lastActivityAt ?? data.readAt
          if (mode === 'older') {
            setPage(current => ({
              ...current,
              phase: 'ready',
              entries: [...data.entries, ...current.entries],
              total: data.total,
              totalEvents: data.totalEvents,
              hasEarlier: data.hasEarlier,
              nextBefore: data.nextBefore,
              start: data.start,
              end: current.end ?? data.end,
            }))
          } else if (mode === 'later') {
            setPage(current => ({
              ...current,
              ...joinPages(current, data),
              total: data.total,
              totalEvents: data.totalEvents,
              end: data.end,
              detached: data.end < data.total,
              activityAt: freshActivityAt,
            }))
          } else if (mode === 'auto') {
            // Silent refresh: merge the fresh latest page over what is shown.
            // Entries keep their transcript position, so entries loaded with
            // Load earlier stay in place and only new tail entries append.
            setPage(current => {
              const fresh = {
                phase: 'ready',
                entries: data.entries,
                total: data.total,
                totalEvents: data.totalEvents,
                hasEarlier: data.hasEarlier,
                nextBefore: data.nextBefore,
                start: data.start,
                end: data.end,
                activityAt: freshActivityAt,
              }
              if (current.phase !== 'ready' || !Array.isArray(current.entries) || current.entries.length === 0 || !Number.isFinite(current.start)) {
                return fresh
              }
              const currentEnd = Number.isFinite(current.end) ? current.end : current.start + current.entries.length
              // More than a page of new entries arrived since the last load.
              // The shown window no longer joins up, so take the latest page.
              if (data.start > currentEnd) return fresh
              return { ...fresh, ...joinPages(current, data), targetId: current.targetId }
            })
          } else {
            setPage({
              phase: 'ready',
              entries: data.entries,
              total: data.total,
              totalEvents: data.totalEvents,
              hasEarlier: data.hasEarlier,
              nextBefore: data.nextBefore,
              start: data.start,
              end: data.end,
              activityAt: freshActivityAt,
              targetId: data.targetId,
              // Later entries exist below this page. Automatic refresh waits,
              // because it would replace what the reader is looking at.
              detached: data.end < data.total,
              jumpedAt: mode === 'jump' ? data.readAt : null,
            })
          }
          setError(null)
        } catch (failure) {
          if (local.signal.aborted || id !== requestId.current) return
          // A failed silent refresh keeps the shown entries. The next
          // activity change or poll retries the fetch.
          if (mode === 'auto') return
          setError(failure?.message || String(failure))
          setPage(current => ({ ...current, phase: current.entries.length > 0 ? 'ready' : 'error' }))
        } finally {
          if (id === requestId.current) {
            setLoadingEarlier(false)
            setLoadingLater(false)
            setLoadingLatest(false)
          }
        }
      }

      useEffect(() => {
        setError(null)
        setPage({ phase: 'loading', entries: [], total: 0, hasEarlier: false, nextBefore: null })
        void requestTranscript(null, match ? 'match' : 'latest')
        return () => {
          requestId.current += 1
          if (controller.current) controller.current.abort()
        }
        // Each session gets a fresh transcript on open. Later activity for
        // the same session auto-refreshes in the effects below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [session.id])

      useEffect(() => {
        const entry = page.targetId ? targetRef.current : null
        if (!entry) return
        const mark = entry.querySelector('mark')
        if (mark) mark.scrollIntoView({ block: 'center' })
        else entry.scrollIntoView({ block: 'start' })
      }, [page.targetId])

      useEffect(() => {
        if (page.jumpedAt) endRef.current?.scrollIntoView({ block: 'end' })
      }, [page.jumpedAt])

      useEffect(() => {
        latestRequestRef.current = requestTranscript
        detailStateRef.current = {
          phase: page.phase,
          detached: page.detached,
          loadingLatest,
          loadingEarlier,
          isLive: Boolean(session.live || session.turnOpen || session.state === 'running'),
        }
      })

      // The snapshot poll updates session.lastActivityAt about every 1.5s.
      // When it passes the activity time of the loaded transcript, refresh
      // silently instead of asking the user to reload.
      useEffect(() => {
        if (!hasNewActivity || page.detached || page.phase !== 'ready' || loadingLatest || loadingEarlier) return
        void requestTranscript(null, 'auto')
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [session.lastActivityAt])

      // Fallback poll for live sessions whose snapshot activity time lags
      // the session log, so a running transcript still stays current.
      useEffect(() => {
        const timer = setInterval(() => {
          if (document.hidden) return
          const state = detailStateRef.current
          if (!state || !state.isLive || state.detached || state.phase !== 'ready' || state.loadingLatest || state.loadingEarlier) return
          if (typeof latestRequestRef.current === 'function') void latestRequestRef.current(null, 'auto')
        }, 3000)
        return () => clearInterval(timer)
      }, [session.id])

      function processLabel() {
        if (session.child) return t('row.process', { pid: String(session.child.pid), time: session.child.etime || '—' })
        if (session.live) return t('row.guiProcess')
        return t('row.noProcess')
      }

      const hasOlder = page.hasEarlier && page.nextBefore !== null
      const pageCount = page.total || 0
      const target = findTarget(page, match)
      return h(
        'div',
        { 'data-acp-watch': 'detail' },
        h(
          'div',
          { className: 'aw-detail-top' },
          h('button', { type: 'button', className: 'aw-back', 'aria-label': t('detail.back'), onClick: onBack }, '‹ ' + t('detail.back')),
          h(
            'button',
            {
              type: 'button',
              className: 'aw-btn',
              disabled: loadingLatest,
              onClick: () => void requestTranscript(null, page.detached ? 'jump' : 'latest'),
            },
            loadingLatest ? t('page.refreshing') : page.detached ? t('transcript.jumpLatest') : t('page.refresh'),
          ),
        ),
        h(
          'header',
          { className: 'aw-detail' },
          h('h1', { className: 'aw-detail-title' }, session.title || t('row.untitled')),
          h(
            'div',
            { className: 'aw-detail-tags' },
            h(StateBadge, { state: session.state, stale: session.stale, t }),
            h(OriginBadge, { origin: session.origin, t }),
            session.live ? h('span', { className: 'aw-origin' }, t('badge.live')) : null,
          ),
        ),
        session.stale ? h('div', { style: { marginTop: '12px' } }, h(Banner, { tone: 'warn' }, t('detail.unknownNote'))) : null,
        h(
          'section',
          { className: 'aw-detail-summary', 'aria-label': t('detail.details') },
          h('h2', { className: 'aw-detail-summary-title' }, t('detail.details')),
          h(
            'dl',
            { className: 'aw-dl' },
            h('div', null, h('dt', null, t('detail.sessionId')), h('dd', null, h('code', { className: 'aw-id' }, session.id))),
            h('div', null, h('dt', null, t('detail.workspacePath')), h('dd', null, h('code', { className: 'aw-code' }, session.cwd))),
            h(
              'div',
              null,
              h('dt', null, t('detail.started')),
              h('dd', { title: absoluteTime(session.startedAt, locale) }, absoluteTime(session.startedAt, locale)),
            ),
            h(
              'div',
              null,
              h('dt', null, t('detail.lastActivity')),
              h('dd', null, absoluteTime(session.lastActivityAt, locale)),
            ),
            h('div', null, h('dt', null, t('detail.process')), h('dd', null, processLabel())),
            h(
              'div',
              null,
              h('dt', null, t('detail.turn')),
              h('dd', null, session.metadataUnreadable ? t('detail.turnUnknown') : session.turnOpen ? t('detail.turnOpen') : t('detail.turnClosed')),
            ),
            session.logPath
              ? h('div', { style: { gridColumn: '1 / -1' } }, h('dt', null, t('detail.logPath')), h('dd', null, h('code', { className: 'aw-code' }, session.logPath)))
              : null,
          ),
        ),
        h(
          'section',
          { className: 'aw-transcript', 'aria-label': t('detail.transcript'), 'data-acp-watch': 'transcript' },
          h(
            'div',
            { className: 'aw-transcript-head' },
            h('h2', { className: 'aw-transcript-title' }, t('detail.transcript')),
            page.phase === 'ready' ? h('span', { className: 'aw-transcript-count' }, t('transcript.count', { shown: String(page.entries.length), total: String(pageCount) })) : null,
          ),
          page.phase === 'loading' && page.entries.length === 0
            ? h('div', { className: 'aw-statecard' }, h(Spinner), h('p', { className: 'aw-statecard-body' }, t('transcript.loading')))
            : null,
          page.phase === 'error' && page.entries.length === 0
            ? h(
                'div',
                { className: 'aw-statecard', role: 'alert' },
                h('p', { className: 'aw-statecard-title' }, t('transcript.error')),
                error ? h('p', { className: 'aw-statecard-detail' }, error) : null,
                h(
                  'button',
                  { type: 'button', className: 'aw-btn', onClick: () => void requestTranscript(null, match ? 'match' : 'latest') },
                  t('transcript.tryAgain'),
                ),
              )
            : null,
          page.phase === 'ready' && page.entries.length === 0 && !loadingEarlier
            ? h('div', { className: 'aw-transcript-empty' }, t('transcript.empty'))
            : null,
          (hasOlder || loadingEarlier) && page.phase === 'ready'
            ? h(
                'div',
                { className: 'aw-transcript-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'aw-btn',
                    disabled: loadingEarlier,
                    onClick: () => void requestTranscript(page.nextBefore, 'older'),
                  },
                  loadingEarlier ? t('transcript.loading') : t('transcript.loadEarlier'),
                ),
              )
            : null,
          error && page.entries.length > 0
            ? h('div', { className: 'aw-banner aw-banner--error', role: 'alert' }, h('span', { className: 'aw-banner-icon', 'aria-hidden': true }, '!'), h('span', null, t('transcript.error')))
            : null,
          page.entries.map(entry => h(TranscriptEntry, {
            key: entry.id,
            entry,
            ...(target && entry.id === target.id ? { target, targetRef } : {}),
            t,
            locale,
          })),
          page.detached && page.phase === 'ready'
            ? h(
                'div',
                { className: 'aw-transcript-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'aw-btn',
                    disabled: loadingLater,
                    onClick: () => void requestTranscript(page.end + 80, 'later'),
                  },
                  loadingLater ? t('transcript.loading') : t('transcript.loadLater'),
                ),
              )
            : null,
          loadingEarlier ? h('div', { className: 'aw-transcript-empty' }, h(Spinner), ' ', t('transcript.loading')) : null,
          h('div', { ref: endRef }),
        ),
      )
    }

    function MainPanel({ t, getLocaleId, onRefresh }) {
      const watchState = useSyncExternalStore(store.subscribe, store.getSnapshot)
      const [selectedId, setSelectedId] = useState(null)
      const [openedHit, setOpenedHit] = useState(null)
      function openSession(id, hit) {
        // A title match has no message to open at.
        setOpenedHit(hit && hit.field !== 'title' && Number.isInteger(hit.seq) ? hit : null)
        setSelectedId(id)
      }
      const snapshot = watchState.snapshot
      const selected = selectedId ? snapshot?.sessions?.find(session => session.id === selectedId) : null
      const locale = getLocaleId()
      const refreshBusy = watchState.fetching
      const updatedAt = watchState.lastFetchAt
      const banners = snapshotBanners(snapshot, watchState.error, t)

      let detail = null
      if (selectedId && selected) {
        detail = h(SessionDetail, { session: selected, match: openedHit, t, locale, onBack: () => setSelectedId(null) })
      } else if (selectedId && snapshot) {
        detail = h(
          'div',
          null,
          h('button', { type: 'button', className: 'aw-back', 'aria-label': t('detail.back'), onClick: () => setSelectedId(null) }, '‹ ' + t('detail.back')),
          h(
            'div',
            { className: 'aw-statecard' },
            h('p', { className: 'aw-statecard-title' }, t('detail.gone')),
            h('button', { type: 'button', className: 'aw-btn', onClick: () => setSelectedId(null) }, t('detail.retry')),
          ),
        )
      }

      return h(
        'div',
        { className: 'aw-root', 'data-acp-watch': 'panel' },
        h(Styles),
        h(
          'div',
          { className: 'aw-shell', hidden: selectedId !== null },
          h(SessionList, {
          t,
          locale,
          onRefresh,
          refreshBusy,
          updatedAt,
          snapshot,
          error: watchState.error,
          phase: watchState.phase,
          onOpen: openSession,
          }),
        ),
        selectedId !== null
          ? h(
              'div',
              { className: 'aw-shell' },
              banners.length > 0
                ? h('div', { 'aria-live': 'polite' }, ...banners.map((banner, index) => h(Banner, { key: index, tone: banner.tone }, banner.text)))
                : null,
              detail,
            )
          : null,
      )
    }

    function apply(ctx) {
      ctx.effect(
        () => ctx.locale.register(NS, { en: DICTIONARIES.en, zh: DICTIONARIES.zh }),
        'acp-watch: dictionaries',
      )
      ctx.effect(() => {
        store.start()
        return () => store.stop()
      }, 'acp-watch: snapshot polling')
      const tForLabel = ctx.locale.bind(NS)

      ctx.slots.inject('sidebar.footer.action', () =>
        ctx.slots.register(
          {
            name: 'sidebar.footer.action',
            id: 'acp-watch',
            order: 3,
            label: () => tForLabel('nav.label'),
            locale: NS,
            inject: () => ({ open: () => ctx.layout.selectPanel(PANEL_ID) }),
          },
          SidebarAction,
        ),
      )
      ctx.slots.inject('main', () =>
        ctx.slots.register(
          {
            name: 'main',
            key: PANEL_ID,
            locale: NS,
            inject: () => ({
              onRefresh: manual => store.refresh(Boolean(manual)),
              getLocaleId: () => ctx.locale.getLocale().active,
            }),
          },
          MainPanel,
        ),
      )
    }

    return { inject: ['slots', 'locale', 'layout'], apply }
  },
})
