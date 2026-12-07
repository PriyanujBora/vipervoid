// Applies the saved/host/OS theme before first paint (no flash). Kept as a file so
// the Content-Security-Policy needs no inline-script hashes.
var dark = matchMedia('(prefers-color-scheme: dark)').matches
try {
  var paramTheme = new URLSearchParams(location.search).get('theme')
  var savedTheme = (paramTheme === 'light' || paramTheme === 'dark') ? paramTheme : null
  if (!savedTheme && window.parent !== window) {
    var hostPrefs = JSON.parse(localStorage.getItem('vipervoid.preferences') || 'null')
    if (hostPrefs && (hostPrefs.theme === 'light' || hostPrefs.theme === 'dark')) savedTheme = hostPrefs.theme
  }
  if (!savedTheme) {
    savedTheme = localStorage.getItem('vipervoid:pdf-editor-theme')
    if (savedTheme !== 'light' && savedTheme !== 'dark') {
      savedTheme = localStorage.getItem('vise:pdf-editor-theme') || localStorage.getItem('jellykit:pdf-editor-theme')
      if (savedTheme === 'light' || savedTheme === 'dark') localStorage.setItem('vipervoid:pdf-editor-theme', savedTheme)
    }
    localStorage.removeItem('vise:pdf-editor-theme')
    localStorage.removeItem('jellykit:pdf-editor-theme')
  }
  if (savedTheme === 'light' || savedTheme === 'dark') dark = savedTheme === 'dark'
} catch {
  // The OS theme still applies when storage is unavailable.
}
document.documentElement.classList.toggle('dark', dark)
document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0e1310' : '#fafafa')
