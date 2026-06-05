import React, { useState, useEffect, useRef } from 'react';
import Skeleton from './Skeleton';

export default function LazyImage({ src, alt, className = '', ...props }) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete) {
      const timer = setTimeout(() => setLoaded(true), 0);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <div className={`lazy-image-wrap ${loaded ? 'loaded' : 'loading'} ${className}`.trim()} style={{ position: 'relative', overflow: 'hidden' }}>
      {!loaded && <Skeleton className="absolute-inset" style={{ position: 'absolute', inset: 0, height: '100%' }} />}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        onLoad={() => setLoaded(true)}
        className={`lazy-img-el ${loaded ? 'fade-in' : 'hidden'}`}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transition: 'opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
          opacity: loaded ? 1 : 0,
        }}
        {...props}
      />
    </div>
  );
}
