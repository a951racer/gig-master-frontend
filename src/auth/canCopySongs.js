// True when the user may use Copy Songs: a system administrator, or an
// administrator of two or more bands.
export function canCopySongs({ role, bands }) {
  return (
    role === 'system_administrator' ||
    (bands || []).filter((b) => b.isAdmin).length >= 2
  )
}
