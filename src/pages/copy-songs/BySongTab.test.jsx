import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import BySongTab from './BySongTab'
import { listCopyBandSongs } from '../../api/copySongs'

vi.mock('../../api/copySongs', () => ({ listCopyBandSongs: vi.fn() }))

const rock = { _id: 'g1', name: 'Rock', slug: 'rock' }
const jazz = { _id: 'g2', name: 'Jazz', slug: 'jazz' }
const songs = [
  { _id: 's1', title: 'Alpha', artist: 'A', genre: rock, tags: ['Fast', 'Live'], hasChart: true },
  { _id: 's2', title: 'Beta', artist: 'B', genre: jazz, tags: ['slow'], hasChart: false },
  { _id: 's3', title: 'Alpine', artist: 'C', genre: null, tags: [], hasChart: false },
]

async function setup(props = {}) {
  const onCopy = vi.fn()
  render(<BySongTab sourceBandId="b1" targetBandId="b2" copying={false} onCopy={onCopy} {...props} />)
  await screen.findByLabelText('Select Alpha')
  return onCopy
}

beforeEach(() => {
  listCopyBandSongs.mockResolvedValue({ data: songs })
})

describe('BySongTab', () => {
  it('filters by title, genre and tags', async () => {
    await setup()
    fireEvent.change(screen.getByLabelText('Search by title'), { target: { value: 'alp' } })
    expect(screen.queryByLabelText('Select Beta')).toBeNull()
    expect(screen.getByLabelText('Select Alpine')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Search by title'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Filter by genre'), { target: { value: 'g2' } })
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    fireEvent.change(screen.getByLabelText('Filter by genre'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Filter by tags'), { target: { value: 'fast, LIVE' } })
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    expect(screen.getByLabelText('Select Alpha')).toBeTruthy()
  })

  it('Select All / None act on the visible list and count the whole selection', async () => {
    await setup()
    fireEvent.change(screen.getByLabelText('Search by title'), { target: { value: 'alp' } })
    fireEvent.click(screen.getByText('Select All'))
    expect(screen.getByText('2 selected')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Search by title'), { target: { value: 'beta' } })
    fireEvent.click(screen.getByLabelText('Select Beta'))
    expect(screen.getByText('3 selected')).toBeTruthy()
    fireEvent.click(screen.getByText('Select None'))
    expect(screen.getByText('2 selected')).toBeTruthy()
  })

  it('enables Copy Now only with selection and target, and passes ids', async () => {
    const onCopy = await setup()
    const btn = screen.getByRole('button', { name: 'Copy Now' })
    expect(btn.disabled).toBe(true)
    fireEvent.click(screen.getByLabelText('Select Beta'))
    expect(btn.disabled).toBe(false)
    fireEvent.click(btn)
    expect(onCopy).toHaveBeenCalledWith(['s2'])
  })

  it('disables Copy Now and shows a hint without a target band', async () => {
    await setup({ targetBandId: '' })
    fireEvent.click(screen.getByLabelText('Select Beta'))
    expect(screen.getByRole('button', { name: 'Copy Now' }).disabled).toBe(true)
    expect(screen.getByText('Choose a target band to enable Copy Now')).toBeTruthy()
  })

  it('shows an empty state', async () => {
    listCopyBandSongs.mockResolvedValue({ data: [] })
    render(<BySongTab sourceBandId="b1" targetBandId="b2" copying={false} onCopy={() => {}} />)
    await waitFor(() => expect(screen.getByText('No songs in this band')).toBeTruthy())
  })
})
