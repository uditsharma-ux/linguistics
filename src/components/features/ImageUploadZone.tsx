import { useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, DragEvent, KeyboardEvent } from 'react';
import { colors } from '../../config/designTokensRefined';
import { useImageUpload } from '../../hooks/useImageUpload';
import type { UseImageUploadOptions } from '../../hooks/useImageUpload';
import { useIsMobile } from '../../hooks/useMediaQuery';

export const UPLOAD_PROMPT = 'Drop image or click to upload';

const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const TRANSITION = '150ms ease-out';
const THUMB = 80;

const reducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function ImageUploadZone({ onUploaded, analyze }: UseImageUploadOptions = {}) {
  const {
    images, upload, removeImage, error, clearError, progress, uploading,
    analyzing, analysisError, clearAnalysisError,
  } = useImageUpload({ onUploaded, analyze });
  const isMobile = useIsMobile();
  const inputRef = useRef<HTMLInputElement>(null);
  const [hover, setHover] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});

  const active = hover || dragging;
  const motion = reducedMotion() ? 'none' : TRANSITION;

  const openPicker = () => inputRef.current?.click();

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPicker();
    }
  };

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    void upload(file);
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (isMobile) return;
    e.preventDefault();
    setDragging(true);
  };
  const onDragLeave = () => setDragging(false);
  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    if (isMobile) return;
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    // Non-file drops (text, links) are ignored.
    if (file) void upload(file);
  };

  const zoneStyle: CSSProperties = {
    width: '100%',
    height: 120,
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    cursor: 'pointer',
    fontFamily: FONT,
    fontSize: 14,
    color: colors.textSecondary,
    background: dragging ? colors.bgHover : colors.white,
    border: `1px dashed ${active ? colors.burgundy : colors.borderLight}`,
    borderRadius: 8,
    transition: `border-color ${motion}, background-color ${motion}`,
  };

  return (
    <div
      className={`image-upload ${isMobile ? 'image-upload--mobile' : 'image-upload--desktop'}`}
      style={{ fontFamily: FONT }}
    >
      <div
        role="button"
        tabIndex={0}
        className="image-upload__zone"
        style={zoneStyle}
        onClick={openPicker}
        onKeyDown={onKeyDown}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"
          stroke={active ? colors.burgundy : colors.textSecondary} strokeWidth="1.5"
          strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
        </svg>
        <span>{UPLOAD_PROMPT}</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        data-testid="image-upload-input"
        onChange={onChange}
        style={{ display: 'none' }}
        tabIndex={-1}
      />

      {uploading && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 12, color: colors.textSecondary }}>Uploading...</div>
          <div
            role="progressbar"
            aria-label="Upload progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress ?? 0}
            style={{ height: 4, background: '#E5E5E5', borderRadius: 2, overflow: 'hidden', marginTop: 4 }}
          >
            <div
              style={{
                height: '100%',
                width: `${progress ?? 0}%`,
                background: colors.burgundy,
                transition: reducedMotion() ? 'none' : 'width 150ms linear',
              }}
            />
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          aria-live="polite"
          style={{
            marginTop: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            color: colors.burgundy,
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={clearError}
            style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: 0,
              fontSize: 12, color: colors.burgundy, textDecoration: 'underline', fontFamily: FONT,
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      {analyzing && (
        <div role="status" aria-live="polite" style={{ marginTop: 8, fontSize: 12, color: colors.textSecondary }}>
          Analyzing your image...
        </div>
      )}

      {analysisError && (
        <div role="alert" style={{ marginTop: 8, display: 'flex', gap: 8, fontSize: 12, color: colors.burgundy }}>
          <span>{analysisError}</span>
          <button
            type="button"
            aria-label="Dismiss analysis error"
            onClick={clearAnalysisError}
            style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: 0,
              fontSize: 12, color: colors.burgundy, textDecoration: 'underline', fontFamily: FONT,
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      {images.length > 0 && (
        <ul
          style={{
            listStyle: 'none', margin: '12px 0 0', padding: 0, display: 'flex',
            flexDirection: isMobile ? 'column' : 'row', flexWrap: 'wrap', gap: 12,
          }}
        >
          {images.map((img) => (
            <li key={img.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                className="image-upload__thumb"
                style={{
                  position: 'relative', width: THUMB, height: THUMB, borderRadius: 8,
                  overflow: 'hidden', background: loaded[img.id] ? 'transparent' : colors.borderLight,
                }}
              >
                {!loaded[img.id] && (
                  <div data-testid="image-skeleton" aria-hidden="true"
                    style={{ position: 'absolute', inset: 0, background: colors.borderLight }} />
                )}
                <img
                  src={img.url}
                  alt={img.name}
                  width={THUMB}
                  height={THUMB}
                  loading="lazy"
                  decoding="async"
                  onLoad={() => setLoaded((l) => ({ ...l, [img.id]: true }))}
                  style={{ width: THUMB, height: THUMB, objectFit: 'cover', display: 'block' }}
                />
                <button
                  type="button"
                  aria-label="Remove uploaded image"
                  onClick={() => removeImage(img.id)}
                  style={{
                    position: 'absolute', top: 4, right: 4, width: 24, height: 24,
                    borderRadius: 12, border: 'none', cursor: 'pointer',
                    background: colors.charcoal, color: colors.white, display: 'flex',
                    alignItems: 'center', justifyContent: 'center', padding: 0,
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />
                  </svg>
                </button>
              </div>
              <span style={{ fontSize: 14, color: colors.textPrimary, maxWidth: 160,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {img.name}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ImageUploadZone;
