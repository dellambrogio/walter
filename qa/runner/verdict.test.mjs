import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isQuotaError, parseAgentOutput, parseUsage, quotaNote } from './verdict.mjs'

describe('LLM quota detection', () => {
  it('detects agy Individual quota reached on stderr even with empty JSON stdout', () => {
    const err =
      'error: Individual quota reached. Please upgrade your subscription to increase your limits. Resets in 3h26m45s.\n' +
      'AGY_ERROR: {"short_error":"RESOURCE_EXHAUSTED (code 429): Individual quota reached. Please upgrade your subscription to increase your limits. Resets in 3h26m45s.","status":"RESOURCE_EXHAUSTED","error_code":429,"code_kind":"http","retryable":true}\n'
    const res = parseAgentOutput({ out: '{}', err, code: 1 })
    assert.equal(res.verdict, 'QUOTA')
    assert.equal(res.note, 'Individual quota reached. Please upgrade your subscription to increase your limits. Resets in 3h26m45s.')
    assert.ok(res.text.includes('RESOURCE_EXHAUSTED'))
  })

  it('detects agy quota error when AGY_ERROR is on the same line', () => {
    const err =
      'error: Individual quota reached. Resets in 1h. AGY_ERROR: {"short_error":"RESOURCE_EXHAUSTED (code 429): Individual quota reached."}'
    assert.equal(quotaNote(err), 'Individual quota reached. Resets in 1h.')
  })

  it('detects claude usage limit, api_error_status 429, and credit balance errors from JSON output', () => {
    const out1 = JSON.stringify({ is_error: true, result: "You've hit your limit · resets 3pm (UTC)" })
    assert.deepEqual(parseAgentOutput({ out: out1, code: 1 }), {
      verdict: 'QUOTA',
      note: "You've hit your limit · resets 3pm (UTC)",
      text: "You've hit your limit · resets 3pm (UTC)",
    })

    const out2 = JSON.stringify({ is_error: true, result: 'Credit balance is too low' })
    assert.equal(parseAgentOutput({ out: out2, code: 1 }).verdict, 'QUOTA')

    const out3 = JSON.stringify({ is_error: true, result: 'API Error: 429 {"type":"error","error":{"type":"rate_limit_error"}}' })
    assert.equal(parseAgentOutput({ out: out3, code: 1 }).verdict, 'QUOTA')

    const out4 = JSON.stringify({ is_error: true, api_error_status: 429, result: 'API Error: 429' })
    assert.equal(parseAgentOutput({ out: out4, code: 0 }).verdict, 'QUOTA')

    const out5 = JSON.stringify({ is_error: true, errors: ["You've hit your 5-hour limit · resets 8pm"] })
    const res5 = parseAgentOutput({ out: out5, code: 1 })
    assert.equal(res5.verdict, 'QUOTA')
    assert.equal(res5.note, "You've hit your 5-hour limit · resets 8pm")

    const out6 = JSON.stringify({ is_error: true, result: "You're out of extra usage" })
    assert.equal(parseAgentOutput({ out: out6, code: 1 }).verdict, 'QUOTA')
  })

  it('treats non-zero exit with quota error on stderr as QUOTA even if partial text mentioned PASS/FAIL', () => {
    const out = JSON.stringify({ response: 'Checking step 1...\nFAIL: placeholder' })
    const err = 'AGY_ERROR: {"short_error":"RESOURCE_EXHAUSTED (code 429): Individual quota reached.","status":"RESOURCE_EXHAUSTED","error_code":429}'
    const res = parseAgentOutput({ out, err, code: 1 })
    assert.equal(res.verdict, 'QUOTA')
    assert.equal(res.note, 'RESOURCE_EXHAUSTED (code 429): Individual quota reached.')
  })

  it('does not misclassify real PASS/FAIL verdicts or unrelated errors as QUOTA', () => {
    const pass = parseAgentOutput({ out: JSON.stringify({ result: 'No rate limit issues.\nPASS' }), code: 0 })
    assert.equal(pass.verdict, 'PASS')

    const fail = parseAgentOutput({ out: JSON.stringify({ result: 'FAIL: external API returned 429 Too Many Requests' }), code: 0 })
    assert.equal(fail.verdict, 'FAIL')
    assert.equal(fail.note, 'external API returned 429 Too Many Requests')

    const fsErr = parseAgentOutput({ out: '', err: 'Failed to start: open /home/user/.gemini/installation_id: read-only file system', code: 1 })
    assert.equal(fsErr.verdict, 'ERROR')
    assert.equal(isQuotaError(fsErr.note), false)

    const budgetErr = parseAgentOutput({ out: JSON.stringify({ is_error: true, subtype: 'error_max_budget_usd', result: 'Exceeded USD budget' }), code: 1 })
    assert.equal(budgetErr.verdict, 'ERROR')
  })

  it('preserves STOPPED at the time limit', () => {
    const res = parseAgentOutput({ out: '', err: '', code: null, stopped: true })
    assert.equal(res.verdict, 'STOPPED')
  })
})

describe('what an agent used', () => {
  it('adds up what it read, the cache included, and wrote', () => {
    const usage = { input_tokens: 10, cache_creation_input_tokens: 200, cache_read_input_tokens: 3000, output_tokens: 40 }
    const r = parseAgentOutput({ out: JSON.stringify({ result: 'PASS', usage, total_cost_usd: 0.05 }) })
    assert.deepEqual([r.verdict, r.tokens, r.cached, r.cost], ['PASS', 3250, 3000, 0.05])
  })
  it('says nothing when the agent does not', () => {
    for (const out of ['', 'PASS', '{}', '{"usage":{}}']) assert.deepEqual(parseUsage(out), {})
  })
})
