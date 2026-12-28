import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import CopySongsPage from './CopySongsPage'
import { useBand } from '../../auth/BandContext'
import { listCopyBands, listCopyBandSongs, listCopyBandSetlists, copySongs } from '../../api/copySongs'

vi.mock('../../api/copySongs', () => ({
  listCopyBands: vi.fn(),
  listCopyBandSongs: vi.fn(),
  listCopyBandSetlists: vi.fn(),
  copySongs: vi.fn(),
}))
vi.mock('../../auth/BandContext', () => ({ useBand: vi.fn() }))

const eligibleUser = {
  role: 'user',
  bands: [
    { id: 'a', name: 'A', isAdmin: true },
    { id: 'b', name: 'B', isAdmin: true },
  ],
}
// Deliberately unsorted to prove the page sorts by name.
const copyBands = [
  { _id: 'c3', name: 'Charlie' },
  { _id: 'c1', name: 'Alpha' },
  { _id: 'c2', name: 'Bravo' },
]
const songs = [
  { _id: 's1', title: 'Song One', artist: 'X', genre: null, tags: [] },
  { _id: 's2', title: 'Song Two', artist: 'Y', genre: null, tags: [] },
]

const optionNames = (select) => within(select).getAllByRole('option').map((o) => o.textContent)

async function renderPage() {
  render(<CopySongsPage />)
  return {
    source: await screen.findByLabelText('Source band'),
    target: screen.getByLabelText('Target band'),
  }
}

async function reachSongs() {
  const { source, target } = await renderPage()
  fireEvent.change(source, { target: { value: 'c1' } })
  await screen.findByLabelText('Select Song One')
  fireEvent.change(target, { target: { value: 'c2' } })
  fireEvent.click(screen.getByLabelText('Select Song Two'))
  return { source, target }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(useBand).mockReturnValue(eligibleUser)
  listCopyBands.mockResolvedValue({ data: copyBands })
  listCopyBandSongs.mockResolvedValue({ data: songs })
  listCopyBandSetlists.mockResolvedValue({ data: [] })
})

describe('CopySongsPage', () => {
  it('shows the not-available message and does not load bands for an ineligible user', () => {
    vi.mocked(useBand).mockReturnValue({
      role: 'user',
      bands: [{ id: 'a', name: 'A', isAdmin: true }],
    })
    render(<CopySongsPage />)
    expect(screen.getByText(/isn't available for your account/)).toBeTruthy()
    expect(listCopyBands).not.toHaveBeenCalled()
  })

  it('lists eligible bands sorted for source, and target excludes the source', async () => {
    const { source, target } = await renderPage()
    expect(listCopyBands).toHaveBeenCalledTimes(1)
    expect(optionNames(source)).toEqual(['Choose a source band', 'Alpha', 'Bravo', 'Charlie'])
    expect(target.disabled).toBe(true)
    fireEvent.change(source, { target: { value: 'c1' } })
    expect(target.disabled).toBe(false)
    expect(optionNames(target)).toEqual(['Choose a target band', 'Bravo', 'Charlie'])
  })

  it('resets the target band when the source changes', async () => {
    const { source, target } = await renderPage()
    fireEvent.change(source, { target: { value: 'c1' } })
    fireEvent.change(target, { target: { value: 'c2' } })
    expect(target.value).toBe('c2')
    fireEvent.change(source, { target: { value: 'c3' } })
    expect(target.value).toBe('')
  })

  it('selects By Song by default and switches to By Setlist', async () => {
    const { source } = await renderPage()
    fireEvent.change(source, { target: { value: 'c1' } })
    const songsTab = screen.getByRole('tab', { name: 'By Song' })
    const setlistsTab = screen.getByRole('tab', { name: 'By Setlist' })
    expect(songsTab.getAttribute('aria-selected')).toBe('true')
    expect(setlistsTab.getAttribute('aria-selected')).toBe('false')
    fireEvent.click(setlistsTab)
    expect(setlistsTab.getAttribute('aria-selected')).toBe('true')
    expect(songsTab.getAttribute('aria-selected')).toBe('false')
  })

  it('copies selected songs and shows the result, then Copy More returns to the form', async () => {
    copySongs.mockResolvedValue({ data: { copied: 1, skipped: 0 } })
    await reachSongs()
    fireEvent.click(screen.getByRole('button', { name: 'Copy Now' }))
    expect(await screen.findByText('Copied 1 song')).toBeTruthy()
    expect(copySongs).toHaveBeenCalledWith({
      sourceBandId: 'c1',
      targetBandId: 'c2',
      songIds: ['s2'],
    })
    expect(screen.queryByText(/Skipped/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Copy More' }))
    expect(await screen.findByLabelText('Source band')).toBeTruthy()
  })

  it('shows Skipped only when skipped > 0 and pluralises songs', async () => {
    copySongs.mockResolvedValue({ data: { copied: 2, skipped: 3 } })
    await reachSongs()
    fireEvent.click(screen.getByRole('button', { name: 'Copy Now' }))
    expect(await screen.findByText('Copied 2 songs')).toBeTruthy()
    expect(screen.getByText('Skipped 3')).toBeTruthy()
  })

  it.each([
    [{ response: { status: 403 } }, /don't have permission/],
    [{ response: { status: 404 } }, /Band not found/],
    [new Error('Network Error'), /Copy failed/],
  ])('shows an error and preserves the selection on failure %#', async (err, message) => {
    copySongs.mockRejectedValue(err)
    await reachSongs()
    fireEvent.click(screen.getByRole('button', { name: 'Copy Now' }))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toMatch(message)
    await waitFor(() => expect(screen.getByLabelText('Select Song Two').checked).toBe(true))
    expect(screen.getByLabelText('Select Song One').checked).toBe(false)
  })
})
