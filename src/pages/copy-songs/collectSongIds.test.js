import { describe, it, expect } from 'vitest'
import { collectSongIds } from './collectSongIds'

const setlists = [
  { _id: 'a', songs: [{ song: 's1' }, { song: 's2' }] },
  { _id: 'b', songs: [{ song: 's2' }, { song: 's3' }] },
  { _id: 'c', songs: [{ song: 's9' }] },
]

describe('collectSongIds', () => {
  it('dedupes a song present in two selected setlists and preserves order', () => {
    expect(collectSongIds(setlists, new Set(['a', 'b']))).toEqual(['s1', 's2', 's3'])
  })
  it('ignores unselected setlists and accepts arrays', () => {
    expect(collectSongIds(setlists, ['c'])).toEqual(['s9'])
  })
  it('returns [] for an empty selection', () => {
    expect(collectSongIds(setlists, new Set())).toEqual([])
  })
  it('handles object-form and missing song ids', () => {
    const sl = [{ _id: 'x', songs: [{ song: { _id: 's1' } }, { song: 's1' }, { song: null }, { song: '' }, {}] }]
    expect(collectSongIds(sl, ['x'])).toEqual(['s1'])
  })
})
