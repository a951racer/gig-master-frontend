import { useEffect, useMemo, useState } from 'react'
import { listCopyBandSongs } from '../../api/copySongs'
import ChartIndicator from '../../components/ChartIndicator'

const inputCls =
  'bg-[#1e1b2e] border border-purple-800/40 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm'
const linkBtn =
  'text-sm text-purple-300 hover:text-white border border-purple-800/40 rounded-lg px-3 py-1.5 disabled:opacity-50'

export default function BySongTab({ sourceBandId, targetBandId, copying, onCopy }) {
  const [songs, setSongs] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [titleFilter, setTitleFilter] = useState('')
  const [genreFilter, setGenreFilter] = useState('')
  const [tagsFilter, setTagsFilter] = useState('')
  const [selected, setSelected] = useState(() => new Set())

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError('')
    listCopyBandSongs(sourceBandId)
      .then((res) => {
        if (!cancelled) setSongs(res.data || [])
      })
      .catch(() => {
        if (!cancelled) setLoadError('Failed to load songs. Please try again.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [sourceBandId])

  const genres = useMemo(() => {
    const map = new Map()
    for (const s of songs) if (s.genre?._id) map.set(s.genre._id, s.genre)
    return [...map.values()].sort((a, b) => String(a.name).localeCompare(String(b.name)))
  }, [songs])

  const visible = useMemo(() => {
    const title = titleFilter.trim().toLowerCase()
    const wantTags = tagsFilter
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
    return songs.filter((s) => {
      if (title && !(s.title || '').toLowerCase().includes(title)) return false
      if (genreFilter && String(s.genre?._id ?? '') !== String(genreFilter)) return false
      if (wantTags.length) {
        const songTags = (s.tags || []).map((t) => String(t).toLowerCase())
        if (!wantTags.every((t) => songTags.includes(t))) return false
      }
      return true
    })
  }, [songs, titleFilter, genreFilter, tagsFilter])

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function selectAllVisible() {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const s of visible) next.add(s._id)
      return next
    })
  }

  // Removes only the currently visible songs; selections hidden by a filter stay.
  function selectNoneVisible() {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const s of visible) next.delete(s._id)
      return next
    })
  }

  if (loading) return <p className="text-gray-400 text-sm">Loading songs…</p>
  if (loadError)
    return (
      <p role="alert" className="text-red-400 text-sm">
        {loadError}
      </p>
    )
  if (songs.length === 0) return <p className="text-gray-400 text-sm">No songs in this band</p>

  const canCopy = selected.size > 0 && Boolean(targetBandId) && !copying

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <input
          className={inputCls}
          placeholder="Search by title"
          aria-label="Search by title"
          value={titleFilter}
          onChange={(e) => setTitleFilter(e.target.value)}
        />
        <select
          className={inputCls}
          aria-label="Filter by genre"
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
        >
          <option value="">All genres</option>
          {genres.map((g) => (
            <option key={g._id} value={g._id}>
              {g.name}
            </option>
          ))}
        </select>
        <input
          className={inputCls}
          placeholder="Tags (comma-separated)"
          aria-label="Filter by tags"
          value={tagsFilter}
          onChange={(e) => setTagsFilter(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={linkBtn} onClick={selectAllVisible}>
          Select All
        </button>
        <button type="button" className={linkBtn} onClick={selectNoneVisible}>
          Select None
        </button>
        <span className="text-sm text-gray-300" aria-live="polite">
          {selected.size} selected
        </span>
      </div>

      <ul className="max-h-96 overflow-y-auto space-y-1">
        {visible.map((song) => (
          <li
            key={song._id}
            className="flex items-center gap-3 bg-[#1e1b2e] border border-purple-800/30 rounded-lg px-3 py-2"
          >
            <input
              type="checkbox"
              className="accent-purple-600 shrink-0"
              aria-label={'Select ' + song.title}
              checked={selected.has(song._id)}
              onChange={() => toggle(song._id)}
            />
            <div className="min-w-0 flex-1">
              <p className="text-white text-sm font-medium truncate">
                {song.title}
                {song.hasChart && <ChartIndicator className="ml-1.5 align-middle" />}
              </p>
              <p className="text-gray-400 text-xs truncate">{song.artist}</p>
            </div>
            {song.genre && (
              <span className="bg-purple-900/40 text-purple-300 text-xs px-2 py-0.5 rounded-full">
                {song.genre.name}
              </span>
            )}
          </li>
        ))}
        {visible.length === 0 && (
          <li className="text-gray-500 text-sm text-center py-4">No songs match the filters</li>
        )}
      </ul>

      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!canCopy}
          onClick={() => onCopy([...selected])}
          className="bg-purple-700 hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium px-4 py-2 rounded-lg"
        >
          {copying ? 'Copying…' : 'Copy Now'}
        </button>
        {!targetBandId && (
          <span className="text-xs text-gray-400">Choose a target band to enable Copy Now</span>
        )}
      </div>
    </div>
  )
}
