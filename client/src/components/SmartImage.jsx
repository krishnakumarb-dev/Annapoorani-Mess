import { useEffect, useRef, useState } from 'react';

/**
 * Renders an image with a warm shimmer skeleton placeholder while loading.
 */
export default function SmartImage({
  className = '',
  onLoad,
  onError,
  ...props
}) {
  const imgRef = useRef(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete) {
      setStatus(img.naturalWidth > 0 ? 'loaded' : 'error');
    } else {
      setStatus('loading');
    }
  }, [props.src]);

  const handleLoad = (event) => {
    setStatus('loaded');
    onLoad?.(event);
  };

  const handleError = (event) => {
    setStatus('error');
    onError?.(event);
  };

  const imageClassName = [
    className,
    status === 'loaded' ? 'is-img-loaded' : 'is-img-loading',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {status === 'loading' && <span className="img-skeleton" aria-hidden="true" />}
      <img
        {...props}
        ref={imgRef}
        className={imageClassName}
        onLoad={handleLoad}
        onError={handleError}
      />
    </>
  );
}
