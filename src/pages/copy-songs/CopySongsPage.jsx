import { useEffect, useState } from 'react'
import { useBand } from '../../auth/BandContext'
import { canCopySongs } from '../../auth/canCopySongs'
import { listCopyBands, copySongs } from '../../api/copySongs'
import BySongTab from './BySongTab'
import BySetlistTab from './BySetlistTab'

const panel = 'bg-[#2a2640] border border-purple-800/30 rounded-xl'
const selectCls =
  'w-full bg-[#1e1b2e] border border-purple-800/40 rounded-lg px-3 py-2 text-white text-sm disabled:opacity-50'

function errorMessageFor(err) {
  const status = err?.response?.status
  if (status === 403) return "You don't have permission to copy between those bands."
  if (status === 404) return 'Band not found.'
  if (status === 422) {
    return err.response?.data?.error?.message || 'Source and target bands must be different.'
  }
  return 'Copy failed. Please try again.'
}

export default function CopySongsPage() {
  const { role, bands } = useBand()
  const eligible = canCopySongs({ role, bands })

  const [eligibleBands, setEligibleBands] = useState([])
  const [loading, setLoading] = useState(eligible)
  const [loadError, setLoadError] = useState('')
  const [sourceBandId, setSourceBandId] = useState('')
  const [targetBandId, setTargetBandId] = useState('')
  const [tab, setTab] = useState('songs')
  const [status, setStatus] = useState('idle')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!eligible) return
    let cancelled = false
    setLoading(true)
    listCopyBands()
      .then((res) => {
        if (cancelled) return
        const list = [...(res.data || [])].sort((a, b) =>
          String(a.name || '').localeCompare(String(b.name || ''))
        )
        setEligibleBands(list)
      })
      .catch(() => {
        if (!cancelled) setLoadError('Failed to load bands. Please try again.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [eligible])

  if (!eligible) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className={`${panel} p-6 text-gray-300 text-sm`}>
          Copy Songs isn&apos;t available for your account. You need to be a system
          administrator or an administrator of two or more bands.
        </div>
      </div>
    )
  }

  function handleSourceChange(e) {
    setSourceBandId(e.target.value)
    setTargetBandId('')
    setStatus('idle')
    setResult(null)
    setError('')
  }

  async function handleCopy(songIds) {
    setStatus('copying')
    setError('')
    try {
      const response = await copySongs({ sourceBandId, targetBandId, songIds })
      setResult(response.data)
      setStatus('done')
    } catch (err) {
      setError(errorMessageFor(err))
      setStatus('error')
    }
  }

  function handleCopyMore() {
    setStatus('idle')
    setResult(null)
    setError('')
    setTargetBandId('')
  }

  const targetOptions = eligibleBands.filter((b) => b._id !== sourceBandId)
  const copying = status === 'copying'
  const tabBtn = (active) =>
    `px-4 py-2 text-sm font-medium rounded-lg ${
      active ? 'bg-purple-700 text-white' : 'text-gray-300 hover:text-white'
    }`

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Copy Songs</h1>
        <p className="text-gray-400 text-sm">
          Copy songs and their charts from one of your bands to another.
        </p>
      </div>

      {loading && <p className="text-gray-400 text-sm">Loading bands…</p>}
      {loadError && (
        <p role="alert" className="text-red-400 text-sm">
          {loadError}
        </p>
      )}

      {!loading && !loadError && status === 'done' && result && (
        <div className={`${panel} p-6 space-y-3`}>
          <p className="text-white font-medium">
            Copied {result.copied} {result.copied === 1 ? 'song' : 'songs'}
          </p>
          {result.skipped > 0 && (
            <p className="text-gray-300 text-sm">Skipped {result.skipped}</p>
          )}
          <button
            type="button"
            onClick={handleCopyMore}
            className="bg-purple-700 hover:bg-purple-600 text-white text-sm font-medium px-4 py-2 rounded-lg"
          >
            Copy More
          </button>
        </div>
      )}

      {!loading && !loadError && status !== 'done' && (
        <div className={`${panel} p-4 space-y-4`}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="copy-source" className="block text-sm text-gray-300 mb-1">
                Source band
              </label>
              <select
                id="copy-source"
                className={selectCls}
                value={sourceBandId}
                onChange={handleSourceChange}
              >
                <option value="">Choose a source band</option>
                {eligibleBands.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="copy-target" className="block text-sm text-gray-300 mb-1">
                Target band
              </label>
              <select
                id="copy-target"
                className={selectCls}
                value={targetBandId}
                disabled={!sourceBandId}
                onChange={(e) => setTargetBandId(e.target.value)}
              >
                <option value="">Choose a target band</option>
                {targetOptions.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div role="tablist" className="flex gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'songs'}
              className={tabBtn(tab === 'songs')}
              onClick={() => setTab('songs')}
            >
              By Song
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'setlists'}
              className={tabBtn(tab === 'setlists')}
              onClick={() => setTab('setlists')}
            >
              By Setlist
            </button>
          </div>

          {status === 'error' && (
            <p role="alert" className="text-red-400 text-sm">
              {error}
            </p>
          )}

          {!sourceBandId ? (
            <p className="text-gray-400 text-sm">Choose a source band to begin</p>
          ) : tab === 'songs' ? (
            <BySongTab
              key={'songs-' + sourceBandId}
              sourceBandId={sourceBandId}
              targetBandId={targetBandId}
              copying={copying}
              onCopy={handleCopy}
            />
          ) : (
            <BySetlistTab
              key={'setlists-' + sourceBandId}
              sourceBandId={sourceBandId}
              targetBandId={targetBandId}
              copying={copying}
              onCopy={handleCopy}
            />
          )}
        </div>
      )}
    </div>
  )
}
