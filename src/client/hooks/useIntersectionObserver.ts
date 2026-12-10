import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

export function useIntersectionObserver(
  targetRef: RefObject<Element | null>,
  onIntersect: () => void,
  enabled: boolean,
  rootMargin = '200px'
): void {
  const callbackRef = useRef(onIntersect);
  callbackRef.current = onIntersect;

  useEffect(() => {
    const node = targetRef.current;
    if (!enabled || !node || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          callbackRef.current();
        }
      },
      { rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [targetRef, enabled, rootMargin]);
}
