import { describe, it, expect } from 'vitest'
import { canCopySongs } from './canCopySongs'

describe('canCopySongs', () => {
  it('allows a system administrator with no bands', () => {
    expect(canCopySongs({ role: 'system_administrator', bands: [] })).toBe(true)
  })
  it('allows an admin of two bands', () => {
    const bands = [{ id: '1', isAdmin: true }, { id: '2', isAdmin: true }]
    expect(canCopySongs({ role: 'user', bands })).toBe(true)
  })
  it('rejects one admin band plus a member-only band', () => {
    const bands = [{ id: '1', isAdmin: true }, { id: '2', isAdmin: false }]
    expect(canCopySongs({ role: 'user', bands })).toBe(false)
  })
  it('rejects no bands', () => {
    expect(canCopySongs({ role: 'user', bands: [] })).toBe(false)
  })
  it('handles undefined bands', () => {
    expect(canCopySongs({ role: undefined, bands: undefined })).toBe(false)
  })
})
