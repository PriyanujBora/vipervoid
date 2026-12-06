import { useRef } from 'react';
import useFitText from '../../hooks/useFitText';
import { textStyle } from './styles';

// Text on the page: fixed text, a filled blank, the amount in words. `hint` styles it as a spot
// still to be filled in.
export default function TextBox({ element, text, hint = false }) {
  const ref = useRef(null);
  useFitText(ref, element.autoFit, element.fontSize, [text, element.width, element.height]);

  return (
    <div ref={ref} className={`paper__text${element.autoFit ? ' is-fit' : ''}${hint ? ' is-hint' : ''}`} style={textStyle(element)}>
      {text}
    </div>
  );
}
