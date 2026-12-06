const ICONS = {
  // PDF & Documents
  pdfMerge: '<rect x="3" y="4" width="8" height="10" rx="1.5"/><rect x="13" y="10" width="8" height="10" rx="1.5"/><path d="M11 9h4m-2-2 2 2-2 2"/>',
  pdfSplit: '<path d="M5 4h5v16H5zM14 4h5v16h-5z"/><path d="M12 2v20" stroke-dasharray="2 2"/>',
  pdfCompress: '<path d="M7 3h7l4 4v14H6V4a1 1 0 0 1 1-1Z"/><path d="M12 9v5m-2-2 2 2 2-2M12 19v-2m-2 1 2-1 2 1"/>',
  pdfRotate: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 9"/><path d="M20 4v5h-5"/><rect x="8" y="10" width="8" height="9" rx="1.5"/>',
  pdfLock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.2"/>',
  pdfUnlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/><circle cx="12" cy="16" r="1.2"/>',
  pdfWatermark: '<path d="M7 3h7l4 4v14H6V4a1 1 0 0 1 1-1Z"/><path d="m9 16 6-6m-5 0h.01M14 16h.01"/>',
  pdfSign: '<path d="M3 19c2-3 4-3 5.5 0s3-4 4.5-1 3-3 5-2"/><path d="m14 5 5 5-8 8H6v-5z"/>',
  pdfRedact: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M7 10h10M7 14h6" stroke-width="2.4"/><path d="M14 14h3"/>',
  pdfCompare: '<rect x="3" y="4" width="8" height="16" rx="1.5"/><rect x="13" y="4" width="8" height="16" rx="1.5"/><path d="M6 9h2M16 9h2M6 13h2M16 15h2"/>',
  pdfPages: '<rect x="6" y="3" width="12" height="15" rx="1.5"/><path d="M4 7v12a2 2 0 0 0 2 2h10"/><path d="M9 8h6M9 12h4"/>',
  pdfExtract: '<path d="M7 3h7l4 4v7"/><path d="M6 4v16a1 1 0 0 0 1 1h5"/><path d="M14 18h7m-3-3 3 3-3 3"/>',
  pdfForm: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h4"/><rect x="8" y="15" width="8" height="2.5" rx=".8"/>',
  pdfView: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  pdfEdit: '<path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><path d="m18.5 3.5 2 2L11 15l-3 .7.7-3z"/>',
  printDoc: '<path d="M6 9V4h12v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>',
  doc: '<path d="M7 3h7l4 4v14H6V4a1 1 0 0 1 1-1ZM14 3v5h4M9 12h6M9 16h6"/>',

  // Images & Design
  crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
  resize: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 15 15 9m-4 0h4v4m-2 2H9v-4"/>',
  compress: '<path d="M4 14h6v6M20 10h-6V4M14 10l6-6M10 14l-6 6"/>',
  rotate: '<path d="M4 12a8 8 0 1 0 2.3-5.6L4 9"/><path d="M4 4v5h5"/>',
  flip: '<path d="M12 3v18M4 8l5 4-5 4zm16 0-5 4 5 4z"/>',
  wand: '<path d="m4 20 11-11m-2-2 2 2m3-6v3m-1.5-1.5H19m-6-2v2m-1-1h2m4 8v2m-1-1h2"/>',
  blur: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7" stroke-dasharray="2.5 2.5"/><circle cx="12" cy="12" r="10" stroke-dasharray="1.5 3.5"/>',
  palette: '<path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-1 2-2s-.7-1.6 0-2.4c.7-.8 1.9-.6 2.8-.6A4.2 4.2 0 0 0 21 12a9 9 0 0 0-9-9Z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/>',
  eyedropper: '<path d="m14 5 5 5m-1.5-6.5a2.1 2.1 0 0 1 3 3L17 10l-3-3z"/><path d="m14 7-9 9v3h3l9-9"/>',
  contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18Z" fill="currentColor" opacity=".28"/>',
  favicon: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/><circle cx="12" cy="14.5" r="2.2"/>',
  sprite: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
  stamp: '<path d="M5 18h14v3H5zm4-3V9a3 3 0 0 1 6 0v6"/><path d="M4 15h16"/>',
  exif: '<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="10" cy="12.5" r="3"/><path d="M16 10h2m-2 3h2m-2 3h1"/>',
  screenshot: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 20h8M12 17v3m-4-9 2.5-2.5L13 11l3-3"/>',
  bezier: '<path d="M4 17c2-7 14-7 16 0"/><circle cx="4" cy="17" r="1.5"/><circle cx="20" cy="17" r="1.5"/><path d="M6 7h12"/><circle cx="12" cy="7" r="1.5"/>',
  eraser: '<path d="m7 20 11-11a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0L3 12a2.4 2.4 0 0 0 0 3.4L6.6 20H19"/><path d="m7 11 5 5"/>',
  collage: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18M3 11h9m0 3h9"/>',
  camera: '<path d="M4 8h3l2-2.5h6L17 8h3a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 8Z"/><circle cx="12" cy="13.5" r="3.2"/>',
  shadow: '<rect x="4" y="4" width="12" height="12" rx="2"/><path d="M16 8h2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-2"/>',
  gradient: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16M13 4v16M17 4v16" opacity=".65"/>',
  gridLayout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16M3 12h18"/>',
  fontScale: '<path d="M4 18 8 6l4 12m-6.5-4h5M14 18l3-8 3 8m-4.8-2.5h3.6"/>',
  imageFile: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 5-4 4 3 4-6 5 5"/>',

  // Media & Audio & Video
  waveform: '<path d="M3 12v0m3-4v8m3-11v14m3-16v18m3-14v10m3-7v4m3-2v0"/>',
  mic: '<rect x="9" y="3" width="6" height="10" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4m-3 0h6"/>',
  volume: '<path d="M5 10v4h4l5 4V6l-5 4H5Z"/><path d="M17.5 9.5a4 4 0 0 1 0 5m2.5-7.5a7.5 7.5 0 0 1 0 10"/>',
  scissors: '<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="m8.2 8.2 11.8 7.8M8.2 15.8 20 8"/>',
  metronome: '<path d="m7 20 3-15h4l3 15Z"/><path d="M12 16 18 7"/><circle cx="12" cy="16" r="1"/>',
  sineWave: '<path d="M2 12c2.5-6 5.5-6 8 0s5.5 6 8 0c1-2.5 2-4 3-4"/>',
  filmstrip: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>',
  gifLoop: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 10h2v4H8v-4Zm4 0v4m2-4h3m-3 2h2"/>',
  captions: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 13h4m2 0h4M7 16h6m2 0h2"/>',
  clapper: '<path d="M4 11h16v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8Z"/><path d="m4 11-1-4 16-3.5 1 4zm4-1 2-3.5M14 9l2-3.5"/>',

  // Data & Developer
  braces: '<path d="M8 4a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2M16 4a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 9v11M15 9v11"/>',
  database: '<ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8V6"/><path d="M5 12v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-6"/>',
  codeTags: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-12-2 14"/>',
  yamlTree: '<circle cx="6" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="15" cy="18" r="2"/><path d="M6 8v10h7M8 12h5"/>',
  markdown: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6 15V9l2.5 3L11 9v6m5-6v6m-2-2 2 2 2-2"/>',
  barChart: '<path d="M4 20h16"/><rect x="6" y="11" width="3" height="6" rx=".7"/><rect x="11" y="7" width="3" height="10" rx=".7"/><rect x="16" y="4" width="3" height="13" rx=".7"/>',
  gitDiff: '<rect x="3" y="4" width="8" height="16" rx="1.5"/><rect x="13" y="4" width="8" height="16" rx="1.5"/><path d="M5.5 9h3M7 7.5v3M15.5 14h3"/>',
  regex: '<path d="M12 4v8m-3.5-6 7 4m0-4-7 4"/><circle cx="6" cy="17" r="2"/><path d="M12 17h7"/>',
  funnel: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
  sortArrows: '<path d="M8 5v14m-3-3 3 3 3-3M16 19V5m-3 3 3-3 3 3"/>',
  broom: '<path d="m14 4 6 6m-7-1L5 17l2 3 8-8m-6 1 3 3"/>',
  layersMinus: '<rect x="4" y="4" width="12" height="12" rx="2"/><path d="M8 20h10a2 2 0 0 0 2-2V8M7 10h6"/>',
  gitMerge: '<circle cx="7" cy="6" r="2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="14" r="2"/><path d="M7 8v8m0-6c0 4 4 4 8 4"/>',
  binary: '<rect x="4" y="5" width="5" height="6" rx="1.5"/><path d="M14 5v6m-1.5 0h3M14 14v6m-1.5 0h3"/><rect x="4" y="14" width="5" height="6" rx="1.5"/>',
  globeLink: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18 13 13 0 0 1 0-18Z"/>',
  terminalCode: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m5 0h5"/>',
  cronClock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2M4 4l2 2m14-2-2 2"/>',
  network: '<circle cx="12" cy="5" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M12 7.2V12m0 0-5 4m5-4 5 4"/>',
  httpExchange: '<path d="M4 9h14l-3-3m5 9H6l3 3"/>',
  fingerprint: '<path d="M12 3a9 9 0 0 0-9 9m18 0a9 9 0 0 0-5-8M7 12a5 5 0 0 1 10 0v3m-5-3v7m-3-3a3 3 0 0 0 6 0"/>',
  epochClock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 3h6m-3 0v2"/>',
  minifyCode: '<path d="M4 12h5m6 0h5m-13-4 2 4-2 4m10-8-2 4 2 4"/>',
  indentCode: '<path d="M4 6h16M10 10h10M10 14h10M4 18h16M4 10l3 2-3 2"/>',
  playWindow: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18m-11 3 5 3-5 3z"/>',
  jwtKey: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9m-3 0v3m-3-3v2"/>',

  // Security
  padlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  sshKey: '<path d="m14 6 4 4-9 9H5v-4z"/><circle cx="16.5" cy="7.5" r="1"/>',
  shieldHash: '<path d="m12 3 7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="M9 10h6M9 14h6m-4-6-1 8m4-8-1 8"/>',
  totpShield: '<path d="m12 3 7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><circle cx="12" cy="12" r="3"/><path d="M12 10.5v1.5l1 1"/>',
  passwordKey: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 12h.01M11 12h.01M15 12h2"/>',
  eyeOff: '<path d="M3 12s3.5-6 9-6c1.6 0 3 .4 4.2 1.1M21 12s-3.5 6-9 6c-1.6 0-3-.4-4.2-1.1M4 4l16 16"/>',

  // Business & Finance
  invoice: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  receipt: '<path d="M5 3h14v17l-2.3-1.5L14.3 20 12 18.5 9.7 20 7.3 18.5 5 20V3Z"/><path d="M9 8h6M9 12h4"/>',
  calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8v3H8zM8 14h1m3 0h1m3 0h1M8 17h1m3 0h1m3 0h1"/>',
  percent: '<line x1="18" y1="6" x2="6" y2="18"/><circle cx="7.5" cy="7.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>',
  trendUp: '<path d="M3 17 9 11l4 4 8-8"/><path d="M15 7h6v6"/>',
  currency: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9c-.6-.7-1.5-1-2.5-1-1.7 0-2.8.8-2.8 2s1.1 1.7 2.8 2 2.8.8 2.8 2-1.1 2-2.8 2c-1.1 0-2.1-.4-2.7-1.1M12 6.5v11"/>',
  loanBank: '<path d="M3 10h18M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18M12 3 3 8h18z"/>',
  taxScale: '<path d="M12 4v16M5 20h14M6 8h12"/><path d="m6 8-2.5 5h5Zm12 0-2.5 5h5Z"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 11h5v4h-5a2 2 0 0 1 0-4Z"/>',
  qrCode: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zm4 0h2v2h-2zm-4 4h6v2h-6z"/>',
  barcode: '<path d="M4 6v12M8 6v12M11 6v12M15 6v12M19 6v12"/>',
  vcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6.5 16c.5-1.5 4.5-1.5 5 0M14 10h4M14 14h3"/>',

  // Text
  caseAa: '<path d="m4 17 3.5-10L11 17m-5.5-3h4M15 17v-5.5a2.5 2.5 0 0 1 5 0V17m-5-2.5h5"/>',
  wordLines: '<path d="M4 6h16M4 11h10M4 16h14M17 11l3 3-3 3"/>',
  slugLink: '<path d="m10 14 4-4m-5 7-2 2a3 3 0 0 1-4.2-4.2l2-2M15 7l2-2a3 3 0 0 1 4.2 4.2l-2 2"/>',
  pilcrow: '<path d="M13 4v16M17 4v16M13 4h-3a4 4 0 0 0 0 8h3"/>',
  textLines: '<path d="M4 7h16M4 12h16M4 17h11"/>',
  flipText: '<path d="M7 16V4m0 0-3 3m3-3 3 3M17 8v12m0 0-3-3m3 3 3-3"/>',
  listNum: '<path d="M10 6h10M10 12h10M10 18h10M4 6h1.5v3M4 13h2l-2 2h2"/>',
  unicodeGlobe: '<circle cx="12" cy="12" r="9"/><path d="M7 10h10M7 14h10M12 3c2.5 3 2.5 15 0 18"/>',

  // Utilities, Files & Social
  ruler: '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v4M15 8v3M19 8v2"/>',
  weightScale: '<path d="M7 8h10l2 12H5z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  thermometer: '<path d="M14 14.5V5a2 2 0 1 0-4 0v9.5a3.5 3.5 0 1 0 4 0Z"/><circle cx="12" cy="17" r="1"/>',
  gauge: '<path d="M4 16a8 8 0 0 1 16 0"/><path d="m12 15 4-5"/>',
  cube3d: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12v9M12 12 4 7.5"/>',
  hardDrive: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 13h18M16 16h1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="9" cy="15" r="1"/><circle cx="15" cy="15" r="1"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15 9-2 5-5 2 2-5z"/>',
  stopwatch: '<circle cx="12" cy="13" r="8"/><path d="M12 13V9M9 3h6M19 6l-1.5 1.5"/>',
  sigmaMath: '<path d="M17 5H6l6 7-6 7h11"/>',
  zipBox: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8m-7 0v12m-2-8h4"/>',
  hexGrid: '<path d="M5 7h2v2H5zm5 0h2v2h-2zm5 0h2v2h-2zM5 12h2v2H5zm5 0h2v2h-2zm5 0h2v2h-2zM5 17h2v2H5zm5 0h2v2h-2z"/>',
  fileInspect: '<path d="M7 3h7l4 4v5"/><path d="M6 4v16a1 1 0 0 0 1 1h4"/><circle cx="16.5" cy="16.5" r="3"/><path d="m19 19 2 2"/>',
  folderTree: '<path d="M3 6h5l2 2h11v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M8 12h8M8 15h5"/>',
  renameTag: '<path d="M4 7h8M4 12h5M4 17h8M15 6v12m-2-12h4m-4 12h4"/>',
  ogCard: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M7 14h6M7 17h9"/>',
  socialPost: '<path d="M20 11a7 7 0 0 1-7 7H9l-5 3 1-5a7 7 0 0 1 5-12h3a7 7 0 0 1 7 7Z"/><path d="M9 11h6M9 14h4"/>',
  videoCard: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
};

const RULES = [
  // PDF specifics
  [/pdf.*merge|merge.*pdf/i, 'pdfMerge', 'emerald'],
  [/pdf.*split|split.*pdf/i, 'pdfSplit', 'rose'],
  [/pdf.*compress|compress.*pdf|pdf.*size/i, 'pdfCompress', 'emerald'],
  [/pdf.*rotat|rotat.*pdf/i, 'pdfRotate', 'amber'],
  [/pdf.*unlock|unlock.*pdf|remove.*password/i, 'pdfUnlock', 'amber'],
  [/pdf.*lock|protect.*pdf|encrypt.*pdf|password.*pdf/i, 'pdfLock', 'rose'],
  [/watermark/i, 'pdfWatermark', 'teal'],
  [/sign.*pdf|signature/i, 'pdfSign', 'indigo'],
  [/redact/i, 'pdfRedact', 'rose'],
  [/pdf.*compar|compare.*pdf/i, 'pdfCompare', 'cyan'],
  [/pdf.*extract|extract.*pdf|pdf.*images/i, 'pdfExtract', 'teal'],
  [/pdf.*form|fill.*pdf/i, 'pdfForm', 'indigo'],
  [/pdf.*view|view.*pdf/i, 'pdfView', 'cyan'],
  [/pdf.*editor|edit.*pdf/i, 'pdfEdit', 'emerald'],
  [/pdf.*(page|delete|reorder|number|header|footer|blank|flatten|gray)/i, 'pdfPages', 'amber'],
  [/print/i, 'printDoc', 'amber'],

  // Images & Design specifics
  [/crop/i, 'crop', 'rose'],
  [/resize/i, 'resize', 'emerald'],
  [/compress|optimiz|minify.*svg|svg.*minify/i, 'compress', 'emerald'],
  [/rotate/i, 'rotate', 'amber'],
  [/flip|mirror/i, 'flip', 'teal'],
  [/background.*remov|remove.*bg|key.?out|eraser/i, 'eraser', 'rose'],
  [/blur|pixelate|noise|glitch/i, 'blur', 'indigo'],
  [/palette|color.*extract|color.*blind|swatch/i, 'palette', 'teal'],
  [/color.?picker|eyedrop|hex.*rgb|oklch/i, 'eyedropper', 'cyan'],
  [/contrast|wcag/i, 'contrast', 'amber'],
  [/favicon/i, 'favicon', 'indigo'],
  [/sprite/i, 'sprite', 'cyan'],
  [/exif|metadata/i, 'exif', 'amber'],
  [/screenshot|code.?to.?image/i, 'screenshot', 'indigo'],
  [/svg/i, 'bezier', 'indigo'],
  [/collage|grid/i, 'collage', 'teal'],
  [/shadow/i, 'shadow', 'indigo'],
  [/gradient|mesh|pattern|background/i, 'gradient', 'teal'],
  [/clamp|rem|em|px|type.*scale|font|golden.?ratio|viewport/i, 'fontScale', 'indigo'],
  [/webcam|photo/i, 'camera', 'emerald'],
  [/filter|effect|sepia|grayscale|invert|bright|wand/i, 'wand', 'amber'],

  // Media specifics
  [/metronome/i, 'metronome', 'amber'],
  [/tone|sine|freq/i, 'sineWave', 'indigo'],
  [/waveform|spectrum|audio.*vis/i, 'waveform', 'teal'],
  [/record|mic/i, 'mic', 'rose'],
  [/volume|gain|loud|mute/i, 'volume', 'emerald'],
  [/trim|cut|split.*audio|split.*video/i, 'scissors', 'rose'],
  [/gif/i, 'gifLoop', 'amber'],
  [/subtitle|caption|srt|vtt/i, 'captions', 'cyan'],
  [/audio|mp3|wav|ogg|aac/i, 'waveform', 'teal'],
  [/video|mp4|webm|frame/i, 'filmstrip', 'rose'],

  // Security & Identity specifics
  [/ssh/i, 'sshKey', 'teal'],
  [/totp|2fa|authenticator|otp/i, 'totpShield', 'emerald'],
  [/jwt/i, 'jwtKey', 'indigo'],
  [/hmac|hash|sha|md5|crc|checksum/i, 'shieldHash', 'emerald'],
  [/password|secret|passphrase/i, 'passwordKey', 'amber'],
  [/encrypt|decrypt|aes/i, 'padlock', 'rose'],
  [/uuid|nanoid|ulid|guid/i, 'fingerprint', 'cyan'],

  // Data & Developer specifics
  [/diff|compare/i, 'gitDiff', 'amber'],
  [/regex/i, 'regex', 'rose'],
  [/sql/i, 'database', 'cyan'],
  [/csv|tsv|table|excel|xlsx/i, 'table', 'emerald'],
  [/json/i, 'braces', 'cyan'],
  [/yaml|yml|toml/i, 'yamlTree', 'indigo'],
  [/markdown|md\b/i, 'markdown', 'indigo'],
  [/chart|graph|plot|stat/i, 'barChart', 'amber'],
  [/filter|query|path/i, 'funnel', 'cyan'],
  [/sort|order/i, 'sortArrows', 'teal'],
  [/clean|strip|trim|whitespace|sanitize/i, 'broom', 'emerald'],
  [/dedup|duplicate|unique/i, 'layersMinus', 'amber'],
  [/merge|join|combine/i, 'gitMerge', 'emerald'],
  [/binary|bits|octal|ascii|base64/i, 'binary', 'cyan'],
  [/cron/i, 'cronClock', 'amber'],
  [/timestamp|epoch|unix|date|time|age|week|timezone|calendar/i, 'epochClock', 'amber'],
  [/ip\b|cidr|subnet|mac|dns|port/i, 'network', 'cyan'],
  [/http|header|curl|fetch|request|webhook|user.?agent/i, 'httpExchange', 'cyan'],
  [/playground|sandbox|preview/i, 'playWindow', 'indigo'],
  [/minify/i, 'minifyCode', 'teal'],
  [/format|beautify|indent|pretty/i, 'indentCode', 'cyan'],
  [/terminal|cli|command|shell/i, 'terminalCode', 'emerald'],
  [/html|css|js|xml|code|escape|entit/i, 'codeTags', 'indigo'],
  [/url|utm|query.?string|link/i, 'globeLink', 'cyan'],

  // Business & Codes specifics
  [/invoice/i, 'invoice', 'emerald'],
  [/receipt|quote|bill|packing|expense/i, 'receipt', 'teal'],
  [/qr/i, 'qrCode', 'emerald'],
  [/barcode|ean|upc/i, 'barcode', 'cyan'],
  [/vcard|contact/i, 'vcard', 'indigo'],
  [/loan|mortgage|amortiz/i, 'loanBank', 'amber'],
  [/tax|vat|gst|commission|salary|hourly|freelance/i, 'taxScale', 'amber'],
  [/roi|margin|markup|break.?even|revenue|profit|growth|compound/i, 'trendUp', 'emerald'],
  [/currency|money|discount|tip|cheque|amount/i, 'currency', 'teal'],
  [/percent|ratio/i, 'percent', 'amber'],

  // Text specifics
  [/camel|pascal|snake|kebab|constant|title.?case|upper|lower|sentence|case/i, 'caseAa', 'teal'],
  [/slug/i, 'slugLink', 'cyan'],
  [/word|character|read.*time|count/i, 'wordLines', 'emerald'],
  [/reverse|flip|upside|shuffle|scramble|zalgo/i, 'flipText', 'indigo'],
  [/number.*line|list|bullet|prefix|suffix/i, 'listNum', 'amber'],
  [/lorem|ipsum|paragraph|wrap/i, 'pilcrow', 'teal'],
  [/unicode|morse|nato|rot13/i, 'unicodeGlobe', 'indigo'],

  // Utilities & Files & Social specifics
  [/zip|archive|tar|extract|unzip/i, 'zipBox', 'amber'],
  [/hex/i, 'hexGrid', 'cyan'],
  [/rename|batch/i, 'renameTag', 'teal'],
  [/file|mime|folder/i, 'fileInspect', 'amber'],
  [/length|distance|angle/i, 'ruler', 'amber'],
  [/weight|mass/i, 'weightScale', 'teal'],
  [/temp|celsius|fahrenheit|kelvin/i, 'thermometer', 'rose'],
  [/speed|pace|bmi|bmr|calorie|fuel|watt|power/i, 'gauge', 'emerald'],
  [/area|volume|density|pressure/i, 'cube3d', 'indigo'],
  [/byte|storage|bitrate|bandwidth/i, 'hardDrive', 'cyan'],
  [/dice|random|coin|lottery|wheel|pick/i, 'dice', 'indigo'],
  [/timer|stopwatch|countdown|pomodoro/i, 'stopwatch', 'rose'],
  [/math|prime|gcd|lcm|factor|matrix|roman|fraction|root|log/i, 'sigmaMath', 'cyan'],
  [/og.?image|social.*card|twitter|x-post|linkedin|instagram|youtube|thumbnail/i, 'ogCard', 'indigo'],
  [/caption|hashtag|bio|social/i, 'socialPost', 'teal'],
];

const CATEGORY_FALLBACK = {
  Business: ['calculator', 'emerald'],
  Data: ['braces', 'cyan'],
  Design: ['palette', 'indigo'],
  Developer: ['codeTags', 'cyan'],
  Files: ['zipBox', 'amber'],
  Images: ['imageFile', 'emerald'],
  Media: ['videoCard', 'rose'],
  PDF: ['doc', 'emerald'],
  Security: ['padlock', 'rose'],
  Social: ['socialPost', 'indigo'],
  Text: ['textLines', 'teal'],
  Utilities: ['calculator', 'amber'],
};

const VALID_TONES = new Set(['emerald', 'cyan', 'amber', 'rose', 'indigo', 'teal']);

export function toolIconSpec(tool, size = 20) {
  const haystack = `${tool?.id || ''} ${tool?.title || ''}`;
  let iconKey;
  let tone;

  for (const [pattern, key, matchedTone] of RULES) {
    if (pattern.test(haystack)) {
      iconKey = key;
      tone = matchedTone;
      break;
    }
  }

  if (!iconKey) {
    const fallback = CATEGORY_FALLBACK[tool?.category] || ['calculator', 'emerald'];
    iconKey = fallback[0];
    tone = fallback[1];
  }

  if (!VALID_TONES.has(tone)) tone = 'emerald';
  const body = ICONS[iconKey] || ICONS.doc;
  const svg = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  return { svg, tone };
}

export function recipeIconSpec(id, size = 20) {
  if (/json/i.test(id)) return { svg: toolIconSpec({ id: 'json-formatter', category: 'Data' }, size).svg, tone: 'cyan' };
  if (/link|url/i.test(id)) return { svg: toolIconSpec({ id: 'url-inspector', category: 'Developer' }, size).svg, tone: 'indigo' };
  return { svg: toolIconSpec({ id: 'deduplicate-sort-list', category: 'Text' }, size).svg, tone: 'emerald' };
}
