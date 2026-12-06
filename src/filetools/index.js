import { fileTools } from './files.js'
import { imageExtra } from './image-extra.js'
import { imageTools } from './images.js'
import { mediaTools } from './media.js'
import { pdfTools } from './pdf.js'
import { pdfExtra } from './pdf-extra.js'
import { lazyMount } from '../lazy-mount.js'
import { printTool } from './print-source.js'

const imageWorkspaces = new Set(['photo-editor', 'screenshot-studio', 'image-compress'])
const pageWorkspaces = new Set(['pdf-studio', 'pdf-editor', 'pdf-organizer', 'pdf-reorder', 'pdf-sign', 'pdf-annotate'])
const mediaWorkspaces = new Set(['video-inspector', 'video-frames', 'video-thumbnails', 'video-to-gif', 'video-trim', 'video-crop', 'video-compress', 'video-resize', 'video-rotate', 'video-speed', 'video-converter', 'mute-video', 'audio-trimmer', 'audio-inspector', 'audio-waveform', 'audio-volume', 'audio-fade', 'extract-audio'])
export const tools = [...imageTools, ...imageExtra, ...pdfTools, ...pdfExtra, ...fileTools, ...mediaTools].map(tool => {
  const mount = load => ({ ...tool, mount: lazyMount(load) })
  if (['batch-images','batch-resize','batch-crop','batch-compress','batch-rotate','batch-convert','image-transform'].includes(tool.id)) return mount(() => import('./batch-workspace.js').then(module => module.batchEditor(tool)))
  if (['text-to-pdf','html-to-pdf','markdown-to-pdf'].includes(tool.id)) return printTool(tool)
  if (tool.id === 'image-resize') return mount(() => import('./resize-workspace.js').then(module => module.resizeEditor(tool)))
  if (tool.id === 'image-crop') return mount(() => import('./image-crop-workspace.js').then(module => module.imageCropWorkspace(tool)))
  if (tool.id === 'gif-maker') return mount(() => import('./gif-workspace.js').then(module => module.gifWorkspace(tool)))
  if (imageWorkspaces.has(tool.id)) return mount(() => import('./studio.js').then(module => module.imageStudio(tool)))
  if (pageWorkspaces.has(tool.id)) return mount(() => import('./studio.js').then(module => module.pageStudio(tool.id)))
  if (['pdf-viewer', 'pdf-presentation'].includes(tool.id)) return mount(() => import('./studio.js').then(module => module.pdfView(tool.id === 'pdf-presentation')))
  if (tool.id === 'pdf-redact') return mount(() => import('./redaction.js').then(module => module.secureRedaction(tool)))
  if (tool.id === 'pdf-compare') return mount(() => import('./pdf-comparison.js').then(module => module.comparisonWorkspace()))
  if (['zip-tool', 'zip-browser'].includes(tool.id)) return mount(() => import('./archive.js').then(module => module.archiveBrowser()))
  if (tool.id === 'zip-create') return mount(() => import('./archive.js').then(module => module.archiveCreator()))
  if (['folder-inspector', 'file-size-analyzer'].includes(tool.id)) return mount(() => import('./folder.js').then(module => module.folderWorkspace(tool.id)))
  if (mediaWorkspaces.has(tool.id)) return mount(() => import('./media-workspace.js').then(module => module.mediaWorkspace(tool, mediaTools)))
  if (['screen-recorder', 'webcam-recorder', 'voice-recorder'].includes(tool.id)) return mount(() => import('./recorder-workspace.js').then(module => module.recordingWorkspace(tool.id)))
  return tool
})
export default tools

