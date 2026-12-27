/**
 * Host half of ACP session watch.
 *
 * It reads the shared session store through the documented persistence and
 * query services, reads the bridge's loopback status endpoint and log, and
 * serves a read-only JSON view over three routes behind the normal GUI auth
 * policy. It never writes session state.
 */
import { normalizeQuery, searchSessions } from './lib/search.js'
import { AcpWatch } from './lib/watch.js'
import { buildTranscriptPage } from './lib/transcript.js'

const ROUTE_PREFIX = '/api/acp-watch'
const SESSION_ID = /^[A-Za-z0-9._:-]{1,200}$/

export const inject = ['sessionPersistence', 'sessionQuery', 'sessions', 'webServer']

function responseJson(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

function errorBody(code, message) {
  return { error: { code, message } }
}

function integerParam(value, fallback, min, max) {
  if (value === null || value === undefined || value === '') return fallback
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) return undefined
  return parsed
}

export function apply(ctx, rawConfig = {}) {
  const watch = new AcpWatch({
    persistence: ctx.sessionPersistence,
    query: ctx.sessionQuery,
    sessions: ctx.sessions,
    config: rawConfig,
    logger: ctx.logger,
  })

  ctx.effect(() => {
    watch.start()
    return () => watch.stop()
  }, 'acp-watch: session watcher')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: `${ROUTE_PREFIX}/snapshot`,
    auth: 'required',
    resource: async request => {
      try {
        const url = new URL(request.url)
        if (url.searchParams.get('refresh') === '1') await watch.refresh('ui')
        else await watch.ensureInitial()
        return responseJson(watch.getSnapshot() ?? {})
      } catch (error) {
        watch.logOnce('snapshot-route', `snapshot request failed (${error?.message ?? error})`)
        return responseJson(errorBody('acp-watch/snapshot-failed', 'The session snapshot is unavailable.'), 500)
      }
    },
  }), 'acp-watch: snapshot route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: `${ROUTE_PREFIX}/session`,
    auth: 'required',
    resource: async request => {
      const url = new URL(request.url)
      const id = url.searchParams.get('id') ?? ''
      if (!SESSION_ID.test(id)) {
        return responseJson(errorBody('acp-watch/invalid-session-id', 'A valid session id is required.'), 400)
      }
      const before = integerParam(url.searchParams.get('before'), undefined, 0, Number.MAX_SAFE_INTEGER)
      if (url.searchParams.has('before') && before === undefined) {
        return responseJson(errorBody('acp-watch/invalid-before', 'The transcript cursor is invalid.'), 400)
      }
      const at = integerParam(url.searchParams.get('at'), undefined, 0, Number.MAX_SAFE_INTEGER)
      if (url.searchParams.has('at') && at === undefined) {
        return responseJson(errorBody('acp-watch/invalid-at', 'The transcript position is invalid.'), 400)
      }
      const limit = integerParam(url.searchParams.get('limit'), watch.config.transcriptPageSize, 1, 200)
      if (limit === undefined) {
        return responseJson(errorBody('acp-watch/invalid-limit', 'The transcript page size is invalid.'), 400)
      }

      try {
        await watch.ensureInitial()
        const session = watch.getSession(id)
        if (!session) {
          return responseJson(errorBody('acp-watch/session-not-found', 'That session is not in the watched set.'), 404)
        }
        const snapshot = await ctx.sessionQuery.readSession(id)
        const page = buildTranscriptPage(snapshot.events, {
          before,
          limit,
          at,
          field: url.searchParams.get('field') ?? '',
        })
        watch.clearLogOnce('transcript:' + id)
        return responseJson({
          version: 1,
          session,
          ...page,
          readAt: Date.now(),
        })
      } catch (error) {
        watch.logOnce('transcript:' + id, `session ${id}: transcript is unavailable (${error?.message ?? error})`)
        return responseJson(
          errorBody('acp-watch/transcript-unavailable', 'The session log could not be read.'),
          422,
        )
      }
    },
  }), 'acp-watch: transcript route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: `${ROUTE_PREFIX}/search`,
    auth: 'required',
    resource: async request => {
      const query = normalizeQuery(new URL(request.url).searchParams.get('q'))
      if (query === undefined) {
        return responseJson(errorBody('acp-watch/invalid-query', 'The search text is invalid.'), 400)
      }
      try {
        await watch.ensureInitial()
        const sessionIds = (watch.getSnapshot()?.sessions ?? []).map(session => session.id)
        // Optional: DSH releases before 0.4.0-alpha.2 have no sessionSearch service.
        const result = await searchSessions(ctx.get('sessionSearch'), { query, sessionIds, signal: request.signal })
        watch.clearLogOnce('search')
        return responseJson({ version: 1, ...result })
      } catch (error) {
        if (!request.signal.aborted) watch.logOnce('search', `transcript search failed (${error?.message ?? error})`)
        return responseJson(errorBody('acp-watch/search-failed', 'Transcript search failed.'), 500)
      }
    },
  }), 'acp-watch: search route')
}
