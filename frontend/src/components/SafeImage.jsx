import React, { useState } from 'react';

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none"><rect width="120" height="120" fill="#E2E8F0"/><circle cx="60" cy="46" r="20" fill="#94A3B8"/><path d="M24 104c4-20 20-30 36-30s32 10 36 30" fill="#94A3B8"/></svg>'
  );

export default function SafeImage({ src, alt = '', className = '', width, height, ...rest }) {
  const [failed, setFailed] = useState(false);

  return (
    <img
      src={!src || failed ? FALLBACK_SVG : src}
      alt={alt}
      loading="lazy"
      decoding="async"
      width={width}
      height={height}
      onError={() => {
        if (!failed) setFailed(true);
      }}
      className={className}
      {...rest}
    />
  );
}
