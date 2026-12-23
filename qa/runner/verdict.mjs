// Turns an agent process's stdout, stderr and exit code into a QA verdict.
// Out-of-quota errors from the LLM (agy or claude) become QUOTA rather than FAIL or ERROR, so they don't pollute
// test history or mark tests as regressions.

const QUOTA_RE =
  /\b(RESOURCE_EXHAUSTED|insufficient_quota|rate_limit_error|too many requests)\b|(individual )?quota (reached|exceeded)|out of (quota|extra usage)|(?:usage|session|weekly|5-hour|spend(?:ing)?)\s+(?:limit|cap)|(?:hit|reached) your (?:[\w-]+\s+)?limit|credit balance is too low|exceeded your current quota|rate limit(?:ed| exceeded)?|(?:api\s*error|error_code|api_error_status|status)["':\s]+429\b|\b(?:code|http)\s*429\b/i

export function isQuotaError(text) {
  return QUOTA_RE.test(String(text ?? ''))
}

export function quotaNote(raw) {
  const lines = String(raw ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const hit = lines.find((l) => isQuotaError(l) && !l.startsWith('AGY_ERROR:')) ?? lines.find((l) => isQuotaError(l))
  if (!hit) return 'out of quota'
  const beforeAgy = hit.replace(/\s*AGY_ERROR:\s*\{.*$/, '').replace(/^error:\s*/i, '').trim()
  if (beforeAgy) return beforeAgy.slice(0, 200)
  const agy = hit.match(/AGY_ERROR:\s*(\{.*\})/)
  if (agy) {
    try {
      const parsed = JSON.parse(agy[1])
      if (parsed.short_error) return String(parsed.short_error).slice(0, 200)
    } catch {}
  }
  return hit.replace(/^error:\s*/i, '').slice(0, 200)
}

/**
 * What an agent used, from its JSON output: { tokens, cached, cost }: all it read and wrote over its steps, the part
 * of it read from the cache (about a tenth of the price), and the dollars it would be at API prices. {} if not said.
 */
export function parseUsage(out) {
  try {
    const { usage: u, total_cost_usd: cost } = JSON.parse(out)
    if (!u) return {}
    const cached = u.cache_read_input_tokens ?? 0
    const tokens = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + cached + (u.output_tokens ?? 0)
    return tokens ? { tokens, cached, ...(cost == null ? {} : { cost }) } : {}
  } catch {
    return {}
  }
}

/** Parses an agent run's output into { verdict, note, text, tokens?, cached?, cost? } */
export const parseAgentOutput = (run) => ({ ...readVerdict(run), ...parseUsage(run.out) })

function readVerdict({ out = '', err = '', code = 0, stopped = false }) {
  if (stopped) return { verdict: 'STOPPED', note: 'stopped at the time limit', text: '' }
  let text = ''
  let isError = false
  let apiErrorStatus = null
  try {
    const parsed = JSON.parse(out)
    isError = Boolean(parsed.is_error)
    apiErrorStatus = parsed.api_error_status ?? null
    const errs = Array.isArray(parsed.errors) ? parsed.errors.join('\n') : ''
    text = parsed.result ?? parsed.response ?? parsed.error ?? errs ?? ''
  } catch {
    text = (out || err).trim()
  }
  const last = isError ? null : text.trim().split('\n').reverse().find((l) => /^(PASS|FAIL|SKIP)\b/.test(l.trim()))?.trim()
  const raw = [err, text, out].filter(Boolean).join('\n')
  if (apiErrorStatus === 429 || (code !== 0 && isQuotaError(err)) || (!last && isQuotaError(raw))) {
    return { verdict: 'QUOTA', note: quotaNote(raw), text: text || err.trim() }
  }
  if (!last) {
    return { verdict: 'ERROR', note: (err || text).trim().split('\n').slice(-3).join(' ') || 'no verdict', text }
  }
  const [, verdict, note = ''] = last.match(/^(PASS|FAIL|SKIP):?\s*(.*)$/)
  return { verdict, note, text }
}
