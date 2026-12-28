import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import BySetlistTab from './BySetlistTab'
import { listCopyBandSetlists } from '../../api/copySongs'

vi.mock('../../api/copySongs', () => ({ listCopyBandSetlists: vi.fn() }))

const setlists = [
  {
    _id: 'l1',
    name: 'Friday Night',
    songs: [{ song: { _id: 's1', title: 'Secret Title One' } }, { song: { _id: 's2', title: 'Two' } }],
  },
  { _id: 'l2', name: 'Saturday', songs: [{ song: 's2' }, { song: { _id: 's3', title: 'Three' } }] },
  { _id: 'l3', name: 'Empty', songs: [] },
]

async function setup(props = {}) {
  const onCopy = vi.fn()
  render(<BySetlistTab sourceBandId="b1" targetBandId="b2" copying={false} onCopy={onCopy} {...props} />)
  await screen.findByLabelText('Select Friday Night')
  return onCopy
}

beforeEach(() => {
  vi.clearAllMocks()
  listCopyBandSetlists.mockResolvedValue({ data: setlists })
})

describe('BySetlistTab', () => {
  it('lists setlists by name only, without song titles', async () => {
    await setup()
    expect(screen.getByText('Friday Night')).toBeTruthy()
    expect(screen.getByText('Saturday')).toBeTruthy()
    expect(screen.queryByText('Secret Title One')).toBeNull()
    expect(listCopyBandSetlists).toHaveBeenCalledWith('b1')
  })

  it('disables Copy Now until a setlist is selected', async () => {
    await setup()
    const btn = screen.getByRole('button', { name: 'Copy Now' })
    expect(btn.disabled).toBe(true)
    fireEvent.click(screen.getByLabelText('Select Friday Night'))
    expect(btn.disabled).toBe(false)
  })

  it('disables Copy Now and shows a hint without a target band', async () => {
    await setup({ targetBandId: '' })
    fireEvent.click(screen.getByLabelText('Select Friday Night'))
    expect(screen.getByRole('button', { name: 'Copy Now' }).disabled).toBe(true)
    expect(screen.getByText('Choose a target band to enable Copy Now')).toBeTruthy()
  })

  it('dedupes song ids shared between selected setlists', async () => {
    const onCopy = await setup()
    fireEvent.click(screen.getByLabelText('Select Friday Night'))
    fireEvent.click(screen.getByLabelText('Select Saturday'))
    fireEvent.click(screen.getByRole('button', { name: 'Copy Now' }))
    expect(onCopy).toHaveBeenCalledTimes(1)
    const ids = onCopy.mock.calls[0][0]
    expect([...ids].sort()).toEqual(['s1', 's2', 's3'])
    expect(ids).toHaveLength(3)
  })

  it('disables Copy Now and shows a hint when selected setlists have no songs', async () => {
    await setup()
    fireEvent.click(screen.getByLabelText('Select Empty'))
    expect(screen.getByRole('button', { name: 'Copy Now' }).disabled).toBe(true)
    expect(screen.getByText(/contain no songs/)).toBeTruthy()
  })

  it('shows a loading state, then an empty state', async () => {
    listCopyBandSetlists.mockResolvedValue({ data: [] })
    render(<BySetlistTab sourceBandId="b1" targetBandId="b2" copying={false} onCopy={() => {}} />)
    expect(screen.getByText('Loading setlists…')).toBeTruthy()
    await waitFor(() => expect(screen.getByText('No setlists in this band')).toBeTruthy())
  })

  it('shows an error state when loading fails', async () => {
    listCopyBandSetlists.mockRejectedValue(new Error('boom'))
    render(<BySetlistTab sourceBandId="b1" targetBandId="b2" copying={false} onCopy={() => {}} />)
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toMatch(/Failed to load setlists/)
  })
})
