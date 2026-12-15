import { type RefObject, useEffect, useState } from 'react';

/** Whether the element is on screen: a 3D scene stops drawing once scrolled past. */
export function useOnScreen(ref: RefObject<HTMLElement | null>, initial = true): boolean {
  const [onScreen, setOnScreen] = useState(initial);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver((entries) => {
      const last = entries.at(-1);
      if (last) setOnScreen(last.isIntersecting);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return onScreen;
}
