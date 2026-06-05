import React from 'react';
import useIntersectionObserver from '../../hooks/useIntersectionObserver';

export default function ScrollReveal({ children, className = '', threshold = 0.1 }) {
  const [ref, isVisible] = useIntersectionObserver({
    threshold,
    triggerOnce: true,
  });

  return (
    <div
      ref={ref}
      className={`${className} ${isVisible ? 'anim-reveal' : ''}`.trim()}
      style={{
        opacity: isVisible ? 1 : 0,
      }}
    >
      {children}
    </div>
  );
}
