export const MAX_QUERY_LENGTH = 500
const RESULT_LIMIT = 50

/** Return the trimmed query, or undefined when the search service would reject it. */
export function normalizeQuery(value) {
  const query = typeof value === 'string' ? value.trim() : ''
  if (!query || query.length > MAX_QUERY_LENGTH || query.includes('\0')) return undefined
  return query
}

function unavailable() {
  return { available: false, items: [], hasMore: false, complete: true, indexing: false }
}

/**
 * Search the text of the given sessions through DSH's full-text index.
 *
 * `service` is the optional `ctx.sessionSearch` (DSH 0.4.0-alpha.2 and later).
 * The index covers every stored session, so `sessionIds` is what keeps results
 * inside the watched workspaces.
 */
export async function searchSessions(service, { query, sessionIds, signal }) {
  const capabilities = service?.capabilities?.()
  if (!capabilities?.enabled) return unavailable()

  const allowed = new Set(sessionIds)
  const items = []
  const frames = service.stream({
    query,
    // The provider's default fields can leave out tool results it does index.
    fields: capabilities.indexedFields,
    includeSessionIds: [...allowed],
    limit: Math.min(RESULT_LIMIT, capabilities.maxLimit),
  }, { signal, preferContentExcerpt: true })
  for await (const frame of frames) {
    if (frame.type === 'done') {
      return {
        available: true,
        items,
        hasMore: frame.hasMore,
        complete: frame.complete,
        indexing: !frame.complete && frame.progress?.state === 'indexing',
      }
    }
    for (const hit of frame.items) {
      if (!allowed.has(hit.sessionId)) continue
      items.push({
        id: hit.sessionId,
        field: hit.match.field,
        seq: hit.match.seq,
        snippet: hit.match.snippet,
        highlights: hit.match.highlights,
      })
    }
  }
  throw new Error('session search ended without a result')
}
