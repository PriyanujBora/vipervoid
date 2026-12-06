// Applies the saved/OS theme before first paint (no flash). Kept as a file so
// the Content-Security-Policy needs no inline-script hashes.
var dark = matchMedia('(prefers-color-scheme: dark)').matches
try {
  var savedTheme = localStorage.getItem('vipervoid:pdf-editor-theme')
  if (savedTheme !== 'light' && savedTheme !== 'dark') {
    savedTheme = localStorage.getItem('vise:pdf-editor-theme') || localStorage.getItem('jellykit:pdf-editor-theme')
    if (savedTheme === 'light' || savedTheme === 'dark') localStorage.setItem('vipervoid:pdf-editor-theme', savedTheme)
  }
  localStorage.removeItem('vise:pdf-editor-theme')
  localStorage.removeItem('jellykit:pdf-editor-theme')
  if (savedTheme === 'light' || savedTheme === 'dark') dark = savedTheme === 'dark'
} catch {
  // The OS theme still applies when storage is unavailable.
}
document.documentElement.classList.toggle('dark', dark)
document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0d0e10' : '#ffffff')
