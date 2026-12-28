import api from './axiosInstance'

// Copy Songs between bands — /copy-songs
// NOTE: the shared instance attaches X-Band-Id from the current band. The
// /copy-songs router uses authenticate only (no bandScope), so it ignores that
// header and per-band authorization comes from the token's bands[] claim.

// Bands the caller may copy between — GET /copy-songs/bands → [{ _id, name }]
export const listCopyBands = () =>
  api.get('/copy-songs/bands')

// Songs of a band (genre populated, hasChart) — GET /copy-songs/bands/:bandId/songs
export const listCopyBandSongs = (bandId) =>
  api.get(`/copy-songs/bands/${bandId}/songs`)

// Setlists of a band — GET /copy-songs/bands/:bandId/setlists
//   → [{ _id, name, songs: [{ song: <id>, playedKey }] }]
export const listCopyBandSetlists = (bandId) =>
  api.get(`/copy-songs/bands/${bandId}/setlists`)

// Copy songs (and their charts) — POST /copy-songs → { copied, skipped }
export const copySongs = ({ sourceBandId, targetBandId, songIds }) =>
  api.post('/copy-songs', { sourceBandId, targetBandId, songIds })
