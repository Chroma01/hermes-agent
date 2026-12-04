import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createClientSessionState } from '@/lib/chat-runtime'

import { $activeSessionStoredIdRotation, setActiveSessionId, setActiveSessionStoredIdRotation, setSessions } from './session'
import { clearAllSessionStates, publishSessionState, rotationIsBackward } from './session-states'

const ROOT = 'local-cc3b51568bf0d9e519a813fdec14e911fc94d9179258494ae92902ef8e5a1ec3'
const TIP = '20261204_090021_670b0797'

// Real shape from the bug report: legacy rows without `_lineage_ids`, both
// outside the 300s activity window, so only `last_active` tells the direction.
const rows = [
  { id: ROOT, is_active: false, last_active: 1764_831_568 },
  { id: TIP, is_active: false, last_active: 1764_838_951 }
]

const stateFor = (storedSessionId: string) => createClientSessionState(storedSessionId)

describe('backward stored-id rotation (#86106 follow-up: resume root re-announce)', () => {
  beforeEach(() => {
    clearAllSessionStates()
    setSessions(rows as never)
    setActiveSessionId('rt-hintaseuranta')
    setActiveSessionStoredIdRotation(null)
  })

  afterEach(() => {
    clearAllSessionStates()
    setSessions([])
    setActiveSessionId(null)
    setActiveSessionStoredIdRotation(null)
  })

  it('classifies tip -> root as backward and root -> tip as forward', () => {
    expect(rotationIsBackward(TIP, ROOT)).toBe(true)
    expect(rotationIsBackward(ROOT, TIP)).toBe(false)
  })

  it('fails open when either row is unknown to the session list', () => {
    expect(rotationIsBackward('missing', ROOT)).toBe(false)
    expect(rotationIsBackward(TIP, 'missing')).toBe(false)
  })

  // Production shape (measured 4.12): the sealed root row is NOT in the
  // current list page at all while its continuation tip is on screen, so the
  // direction must come from the stored-id formats themselves.
  it('classifies tip -> root as backward when the root row is unlisted', () => {
    setSessions([{ id: TIP, is_active: false, last_active: 1764_838_951 }] as never)

    expect(rotationIsBackward(TIP, ROOT)).toBe(true)
    expect(rotationIsBackward(ROOT, TIP)).toBe(false)
  })

  it('classifies tip -> root as backward even with an empty session list', () => {
    setSessions([])

    expect(rotationIsBackward(TIP, ROOT)).toBe(true)
    expect(rotationIsBackward(ROOT, TIP)).toBe(false)
  })

  it('suppresses the resume root re-announce with no rows in the list at all', () => {
    setSessions([])

    publishSessionState('rt-hintaseuranta', stateFor(TIP))
    publishSessionState('rt-hintaseuranta', stateFor(ROOT))

    expect($activeSessionStoredIdRotation.get()).toBeNull()
  })

  it('does not emit a rotation event when a resume re-announces the sealed root', () => {
    publishSessionState('rt-hintaseuranta', stateFor(TIP))
    publishSessionState('rt-hintaseuranta', stateFor(ROOT))

    expect($activeSessionStoredIdRotation.get()).toBeNull()
  })

  it('still emits the rotation for a genuine forward auto-compression', () => {
    publishSessionState('rt-hintaseuranta', stateFor(ROOT))
    publishSessionState('rt-hintaseuranta', stateFor(TIP))

    expect($activeSessionStoredIdRotation.get()).toEqual({
      nextStoredSessionId: TIP,
      previousStoredSessionId: ROOT,
      runtimeSessionId: 'rt-hintaseuranta'
    })
  })
})
