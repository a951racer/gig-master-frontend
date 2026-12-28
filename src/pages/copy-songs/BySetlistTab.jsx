import { useEffect, useMemo, useState } from 'react'
import { listCopyBandSetlists } from '../../api/copySongs'
import { collectSongIds } from './collectSongIds'

export default function BySetlistTab({ sourceBandId, targetBandId, copying, onCopy }) {
  const [setlists, setSetlists] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selected, setSelected] = useState(() => new Set())

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError('')
    listCopyBandSetlists(sourceBandId)
      .then((res) => {
        if (!cancelled) setSetlists(res.data || [])
      })
      .catch(() => {
        if (!cancelled) setLoadError('Failed to load setlists. Please try again.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [sourceBandId])

  const songIds = useMemo(() => collectSongIds(setlists, selected), [setlists, selected])

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (loading) return <p className="text-gray-400 text-sm">Loading setlists…</p>
  if (loadError)
    return (
      <p role="alert" className="text-red-400 text-sm">
        {loadError}
      </p>
    )
  if (setlists.length === 0) return <p className="text-gray-400 text-sm">No setlists in this band</p>

  const noSongs = selected.size > 0 && songIds.length === 0
  const canCopy = selected.size > 0 && songIds.length > 0 && Boolean(targetBandId) && !copying

  return (
    <div className="space-y-3">
      <span className="text-sm text-gray-300" aria-live="polite">
        {selected.size} selected
      </span>

      <ul className="max-h-96 overflow-y-auto space-y-1">
        {setlists.map((setlist) => (
          <li
            key={setlist._id}
            className="flex items-center gap-3 bg-[#1e1b2e] border border-purple-800/30 rounded-lg px-3 py-2"
          >
            <input
              type="checkbox"
              className="accent-purple-600 shrink-0"
              aria-label={'Select ' + setlist.name}
              checked={selected.has(setlist._id)}
              onChange={() => toggle(setlist._id)}
            />
            <p className="text-white text-sm font-medium truncate min-w-0 flex-1">{setlist.name}</p>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!canCopy}
          onClick={() => onCopy(collectSongIds(setlists, selected))}
          className="bg-purple-700 hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium px-4 py-2 rounded-lg"
        >
          {copying ? 'Copying…' : 'Copy Now'}
        </button>
        {!targetBandId && (
          <span className="text-xs text-gray-400">Choose a target band to enable Copy Now</span>
        )}
        {noSongs && (
          <span className="text-xs text-gray-400">The selected setlists contain no songs.</span>
        )}
      </div>
    </div>
  )
}
