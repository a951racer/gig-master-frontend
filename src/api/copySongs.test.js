import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./axiosInstance', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

import api from './axiosInstance'
import {
  listCopyBands,
  listCopyBandSongs,
  listCopyBandSetlists,
  copySongs,
} from './copySongs'

describe('copySongs api client', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('listCopyBands GETs /copy-songs/bands', async () => {
    api.get.mockResolvedValue({ data: [] })
    const res = await listCopyBands()
    expect(api.get).toHaveBeenCalledWith('/copy-songs/bands')
    expect(res).toEqual({ data: [] })
  })

  it('listCopyBandSongs GETs the band songs URL', async () => {
    api.get.mockResolvedValue({ data: [] })
    await listCopyBandSongs('b1')
    expect(api.get).toHaveBeenCalledWith('/copy-songs/bands/b1/songs')
  })

  it('listCopyBandSetlists GETs the band setlists URL', async () => {
    api.get.mockResolvedValue({ data: [] })
    await listCopyBandSetlists('b2')
    expect(api.get).toHaveBeenCalledWith('/copy-songs/bands/b2/setlists')
  })

  it('copySongs POSTs ids to /copy-songs', async () => {
    api.post.mockResolvedValue({ data: { copied: 2, skipped: 0 } })
    const res = await copySongs({
      sourceBandId: 'a',
      targetBandId: 'b',
      songIds: ['s1', 's2'],
    })
    expect(api.post).toHaveBeenCalledWith('/copy-songs', {
      sourceBandId: 'a',
      targetBandId: 'b',
      songIds: ['s1', 's2'],
    })
    expect(res.data).toEqual({ copied: 2, skipped: 0 })
  })
})
