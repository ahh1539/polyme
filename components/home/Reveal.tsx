'use client';

import { useEffect, useRef, useState } from 'react';

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
};

/**
 * Fades a block up once it scrolls into view, reusing the poly-fade-up
 * keyframe. The global prefers-reduced-motion rule already zeroes animation
 * duration, so reduced-motion users just see it appear.
 *
 * `visible` always starts false so the server render and the client's first
 * (pre-effect) render agree — `typeof IntersectionObserver` differs between
 * the server (no DOM globals) and the browser, so branching on it in the
 * initial state would cause a hydration mismatch.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={[visible ? 'poly-fade-up' : 'opacity-0', className]
        .filter(Boolean)
        .join(' ')}
      style={visible ? { animationDelay: `${delay}s` } : undefined}
    >
      {children}
    </div>
  );
}
