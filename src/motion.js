import gsap from 'gsap';

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function animateGrid(container) {
  if (!container || reducedMotion()) return;
  const cards = [...container.querySelectorAll('.tool-card')].slice(0, 18);
  if (!cards.length) return;
  gsap.fromTo(
    cards,
    { opacity: 0, y: 8 },
    {
      opacity: 1,
      y: 0,
      duration: 0.28,
      stagger: 0.02,
      ease: 'power3.out',
      clearProps: 'transform,opacity'
    }
  );
}

export function animateSheet(dialog) {
  if (!dialog || reducedMotion()) return;
  gsap.fromTo(
    dialog,
    { opacity: 0, y: 24 },
    {
      opacity: 1,
      y: 0,
      duration: 0.26,
      ease: 'power3.out',
      clearProps: 'transform,opacity'
    }
  );
}

export function bindCardSpotlight(root) {
  if (!root || root.dataset.spotlightBound || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  root.dataset.spotlightBound = '1';
  let activeCard = null;
  let px = 0;
  let py = 0;
  let pending = false;

  root.addEventListener('pointermove', event => {
    const card = event.target.closest('.tool-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    activeCard = card;
    px = event.clientX - rect.left;
    py = event.clientY - rect.top;
    if (!pending) {
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        if (activeCard) {
          activeCard.style.setProperty('--mx', `${px.toFixed(1)}px`);
          activeCard.style.setProperty('--my', `${py.toFixed(1)}px`);
        }
      });
    }
  }, { passive: true });
}
