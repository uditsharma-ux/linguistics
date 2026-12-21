import { useCallback, useRef, useState } from 'react';
import { useAtelierStore } from '../store/atelierStore';
import type { UploadedImage } from '../store/atelierStore';

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const INVALID_FILE_MESSAGE = 'File must be JPG, PNG, or WebP under 5MB';
export const READ_ERROR_MESSAGE = "We couldn't read that image. Please try again.";

export type ImageValidation = { ok: true } | { ok: false; error: string };

export function validateImageFile(file: File): ImageValidation {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, error: INVALID_FILE_MESSAGE };
  }
  if (file.size >= MAX_IMAGE_BYTES) return { ok: false, error: INVALID_FILE_MESSAGE };
  return { ok: true };
}

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `img-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

function readAsDataUrl(file: File, onProgress: (pct: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    reader.onload = () =>
      typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('bad result'));
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    reader.readAsDataURL(file);
  });
}

export interface UseImageUploadOptions {
  /** Called after an image is stored. Phase 4 hooks AI analysis here. */
  onUploaded?: (image: UploadedImage) => void;
}

export function useImageUpload({ onUploaded }: UseImageUploadOptions = {}) {
  const addImage = useAtelierStore((s) => s.addImage);
  const removeImage = useAtelierStore((s) => s.removeImage);
  const images = useAtelierStore((s) => s.uploadedImages);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const busy = useRef(false);

  const upload = useCallback(
    async (file: File | null | undefined): Promise<UploadedImage | null> => {
      if (!file || busy.current) return null;
      const result = validateImageFile(file);
      if (!result.ok) {
        setError(result.error);
        return null;
      }
      setError(null);
      busy.current = true;
      setProgress(0);
      try {
        const url = await readAsDataUrl(file, setProgress);
        const image: UploadedImage = {
          id: newId(),
          name: file.name,
          url,
          status: 'uploaded',
          timestamp: new Date(),
        };
        addImage(image);
        onUploaded?.(image);
        return image;
      } catch {
        setError(READ_ERROR_MESSAGE);
        return null;
      } finally {
        busy.current = false;
        setProgress(null);
      }
    },
    [addImage, onUploaded],
  );

  const clearError = useCallback(() => setError(null), []);

  return { images, upload, removeImage, error, clearError, progress, uploading: progress !== null };
}

export default useImageUpload;
