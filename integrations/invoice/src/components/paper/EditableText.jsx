import { useEffect, useRef } from 'react';

// Typing straight onto the page in the template editor. Enter on its own keeps typing (new line);
// clicking away keeps the text, Escape throws the change away.
export default function EditableText({ initial, style, onDone }) {
  const ref = useRef(null);
  const cancelled = useRef(false);

  useEffect(() => {
    const node = ref.current;
    node.innerText = initial;
    node.focus();
    const range = document.createRange();
    range.selectNodeContents(node);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    // Only on mount: the text belongs to the person typing until they finish.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={ref}
      className="paper__text paper__text--editing"
      style={style}
      contentEditable
      suppressContentEditableWarning
      onPointerDown={(event) => event.stopPropagation()}
      onBlur={() => onDone(cancelled.current ? null : ref.current.innerText.replace(/\n$/, ''))}
      onKeyDown={(event) => {
        // Delete, arrows and shortcuts belong to the text, not the editor.
        event.stopPropagation();
        if (event.key === 'Escape') {
          cancelled.current = true;
          ref.current.blur();
        }
      }}
    />
  );
}
