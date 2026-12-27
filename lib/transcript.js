const DEFAULT_MAX_TEXT = 12000

function asText(value) {
  return typeof value === 'string' ? value : ''
}

function clip(text, max) {
  if (text.length <= max) return { text, truncated: false }
  let cut = max
  const last = text.charCodeAt(cut - 1)
  if (last >= 0xd800 && last <= 0xdbff) cut -= 1
  return { text: text.slice(0, cut) + '…', truncated: true }
}

function blockText(block) {
  switch (block?.type) {
    case 'text':
      return asText(block.text)
    case 'image':
      return '[image]'
    case 'file':
      return '[file' + (block.attachment?.name ? ': ' + block.attachment.name : '') + ']'
    default:
      return ''
  }
}

function messageContent(message) {
  return Array.isArray(message?.content) ? message.content : []
}

/** Turn validated Session events into a compact, bounded transcript. */
export function transcriptEntries(events, options = {}) {
  const maxText = Number.isFinite(options.maxText) && options.maxText > 0
    ? Math.floor(options.maxText)
    : DEFAULT_MAX_TEXT
  const entries = []
  const toolNames = new Map()

  const push = (event, kind, text, meta = {}) => {
    const source = asText(text)
    if (!source.trim()) return
    const clipped = clip(source, maxText)
    entries.push({
      id: String(event.seq) + ':' + entries.length,
      seq: Number.isFinite(event.seq) ? event.seq : null,
      time: Number.isFinite(event.time) ? event.time : null,
      kind,
      text: clipped.text,
      truncated: clipped.truncated,
      ...meta,
    })
  }

  for (const event of Array.isArray(events) ? events : []) {
    if (!event || typeof event.type !== 'string') continue
    const data = event.data ?? {}
    switch (event.type) {
      case 'user/message': {
        // The event data is the message itself. DSH also records injected
        // context (instructions, runtime facts, notices) as user messages.
        const source = asText(data.source?.kind)
        const injected = source !== '' && source !== 'user'
        for (const block of messageContent(data)) {
          if (block?.type === 'text') push(event, injected ? 'context' : 'user', blockText(block), injected ? { name: source } : {})
          else if (block?.type === 'image' || block?.type === 'file') push(event, 'attachment', blockText(block))
        }
        break
      }
      case 'assistant/message': {
        const blocks = messageContent(data.message)
        for (const block of blocks) {
          if (block?.type === 'text') {
            push(event, 'assistant', blockText(block), data.interrupted ? { interrupted: true } : {})
          } else if (block?.type === 'reasoning') {
            push(event, 'reasoning', asText(block.text))
          } else if (block?.type === 'image' || block?.type === 'file') {
            push(event, 'attachment', blockText(block))
          }
        }
        break
      }
      case 'tool/call': {
        toolNames.set(data.callId, asText(data.name))
        push(event, 'tool-call', asText(data.arguments), {
          name: asText(data.name),
          callId: asText(data.callId),
        })
        break
      }
      case 'tool/result': {
        const blocks = messageContent(data.message)
        const callId = asText(data.message?.toolCallId)
        const errorText = data.error?.reason || data.error?.name || ''
        const text = blocks.map(blockText).filter(Boolean).join('\n\n') || errorText
        if (text.trim()) {
          push(event, 'tool-result', text, {
            name: toolNames.get(callId) ?? '',
            callId,
            isError: Boolean(data.message?.isError || data.error),
          })
        }
        break
      }
      default:
        break
    }
  }
  return entries
}

/** Entry kind that shows each text field of DSH's search index. */
const FIELD_KINDS = {
  prompt: 'user',
  response: 'assistant',
  thinking: 'reasoning',
  'tool-call': 'tool-call',
  'tool-result': 'tool-result',
}

/** Index of the entry for a search match, or -1. One event can produce several entries. */
function findEntry(entries, seq, field) {
  const exact = entries.findIndex(entry => entry.seq === seq && entry.kind === FIELD_KINDS[field])
  return exact === -1 ? entries.findIndex(entry => entry.seq === seq) : exact
}

/**
 * Return the transcript page around event `at`, the page before a cursor, or
 * the latest page when neither is given or `at` has no entry.
 */
export function buildTranscriptPage(events, options = {}) {
  const entries = transcriptEntries(events, options)
  const total = entries.length
  const limit = Number.isFinite(options.limit) ? Math.max(1, Math.floor(options.limit)) : 80
  const requestedBefore = options.before === undefined || options.before === null
    ? total
    : Math.max(0, Math.min(total, Math.floor(Number(options.before))))
  let end = Number.isFinite(requestedBefore) ? requestedBefore : total
  const target = options.at === undefined ? -1 : findEntry(entries, options.at, options.field)
  // Show some of what led up to the match, and more of what followed it.
  if (target !== -1) end = Math.min(total, Math.max(0, target - Math.floor(limit / 4)) + limit)
  const start = Math.max(0, end - limit)
  return {
    entries: entries.slice(start, end),
    total,
    totalEvents: Array.isArray(events) ? events.length : 0,
    start,
    end,
    hasEarlier: start > 0,
    nextBefore: start > 0 ? start : null,
    targetId: target === -1 ? null : entries[target].id,
  }
}
