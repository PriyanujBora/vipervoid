import { useState } from 'react'
import { ArrowLeft, Files, Highlighter, MousePointer2, TextCursorInput, Type } from 'lucide-react'
import { useMediaQuery } from '@/hooks/use-media-query'
import './editor-preview.css'

const previewAssets = import.meta.env.BASE_URL

export function EditorPreview() {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [videoFailed, setVideoFailed] = useState(false)

  return (
    <figure className="min-w-0">
      <div className="ss-stage editor-preview" aria-hidden="true" data-testid="editor-preview">
        <div className="editor-preview__window">
          <div className="editor-preview__bar">
            <div className="editor-preview__filename">
              <ArrowLeft /> Studio brief.pdf
            </div>
            <div className="editor-preview__tools">
              <MousePointer2 />
              <Type />
              <span>
                <TextCursorInput /> Edit text
              </span>
              <Highlighter />
            </div>
          </div>
          <div className="editor-preview__workspace">
            <div className="editor-preview__pages">
              <Files />
              <div className="editor-preview__thumbnail">
                <i />
                <i />
                <i />
              </div>
              <span>1</span>
            </div>
            <div className="editor-preview__paper">
              {reducedMotion || videoFailed ? (
                <img
                  className="editor-preview__media"
                  width={720}
                  height={400}
                  src={`${previewAssets}preview-edit-result.png`}
                  alt=""
                />
              ) : (
                <video
                  className="editor-preview__media"
                  width={720}
                  height={400}
                  src={`${previewAssets}preview-edit.mp4`}
                  poster={`${previewAssets}preview-edit-start.png`}
                  autoPlay
                  muted
                  loop
                  playsInline
                  onError={() => setVideoFailed(true)}
                />
              )}
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 px-1 text-xs text-muted-foreground sm:text-sm">
        <span className="sr-only">In the example, a due date changes from May 18 to May 24. </span>
        After opening a PDF, click or tap existing text to edit it.
      </figcaption>
    </figure>
  )
}
