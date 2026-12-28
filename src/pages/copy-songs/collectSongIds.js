// Union of song ids across the selected setlists, deduplicated, first-seen order.
export function collectSongIds(setlists, selectedIds) {
  const selected = selectedIds instanceof Set ? selectedIds : new Set(selectedIds || [])
  const seen = new Set()
  const out = []
  for (const setlist of setlists || []) {
    if (!selected.has(setlist._id)) continue
    for (const entry of setlist.songs || []) {
      const raw = entry?.song
      const id = raw && typeof raw === 'object' ? raw._id : raw
      if (id === undefined || id === null || id === '') continue
      const key = String(id)
      if (!key || seen.has(key)) continue
      seen.add(key)
      out.push(key)
    }
  }
  return out
}
