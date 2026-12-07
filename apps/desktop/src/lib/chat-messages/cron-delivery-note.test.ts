import { describe, expect, it } from 'vitest'

import type { SessionMessage } from '@/types/hermes'

import type { ChatMessage } from './types'

import { toChatMessages } from '.'

// LAURI-PATCH: a `no_agent` watcher posts its report into the owning chat as a
// user-role internal_notification note (gateway/session_completion_notes).
// Upstream paints that row as the human's own clamped bubble; the fork hydrates
// the wrapper-marked shape as a delivered assistant message so the digest
// renders as full markdown. See hydration.ts::isCronDeliveryNote.
describe('cron delivery note hydration', () => {
  const noteRow = (content: string): SessionMessage => ({
    role: 'user',
    content,
    timestamp: 1796632680,
    row_id: 329952,
    display_kind: 'internal_notification'
  })

  const bubbleTexts = (messages: ChatMessage[]) =>
    messages.flatMap(message => message.parts.flatMap(part => (part.type === 'text' ? [part.text] : [])))

  it('hydrates a cron-posted report as its own assistant bubble with the wrapper dropped', () => {
    const messages = toChatMessages([
      noteRow(
        'Cronjob Response: New product watcher (Jimms)\n(job_id: 80aa0cb4cfe2)\n---\n' +
          '**Uusia Jimms-tuotteita: 2 (07.12.2026)**\n\n- [Näppis](https://x) — 59 € · varastossa'
      )
    ])

    expect(messages).toHaveLength(1)
    expect(messages[0].role).toBe('assistant')
    expect(messages[0].rowId).toBe(329952)
    const [body] = bubbleTexts(messages)
    expect(body).toContain('**Uusia Jimms-tuotteita: 2 (07.12.2026)**')
    expect(body).toContain('- [Näppis](https://x)')
    expect(body).not.toContain('job_id')
    expect(body).not.toContain('Cronjob Response:')
  })

  it('leaves ordinary internal wake prompts on their current user rendering', () => {
    const messages = toChatMessages([noteRow('Continue where you left off.')])

    expect(messages).toHaveLength(1)
    expect(messages[0].role).toBe('user')
  })

  it('tolerates the wrapper without a job id line', () => {
    const messages = toChatMessages([noteRow('Cronjob Response: Watcher\n---\nbody')])

    expect(messages[0].role).toBe('assistant')
    expect(bubbleTexts(messages)).toEqual(['body'])
  })

  it('keeps a delivered note standing between turns instead of joining a reply', () => {
    const messages = toChatMessages([
      { role: 'assistant', content: 'Earlier reply.', timestamp: 1796632000 },
      noteRow('Cronjob Response: Watcher\n---\ndigest body'),
      { role: 'assistant', content: 'Later reply.', timestamp: 1796633000 }
    ])

    expect(messages.map(message => [message.role, message.parts.flatMap(p => (p.type === 'text' ? [p.text] : []))]))
      .toEqual([
        ['assistant', ['Earlier reply.']],
        ['assistant', ['digest body']],
        ['assistant', ['Later reply.']]
      ])
  })
})
