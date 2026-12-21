import { useCallback, useRef, useState } from 'react';
import { useAtelierStore } from '../store/atelierStore';
import type { OutfitResult, UploadedImage } from '../store/atelierStore';
import { generateOutfitFromImageViaApi } from '../services/imageOutfit';
import { AIServiceError } from '../types/ai';

/** Browser-side errors already arrive as AIServiceError (see stylingClient); anything else is unknown. */
const toAIServiceError = (e: unknown): AIServiceError =>
  e instanceof AIServiceError ? e : new AIServiceError('unknown', 'Unexpected error.', { cause: e });

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const INVALID_FILE_MESSAGE = 'File must be JPG, PNG, or WebP under 5MB';
export const READ_ERROR_MESSAGE = "We couldn't read that image. Please try again.";

export const ANALYSIS_ERROR_MESSAGE = "We couldn't analyze that image. Please try again.";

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
  /** Called after an image is stored (before analysis starts). */
  onUploaded?: (image: UploadedImage) => void;
  /**
   * Analysis function; pass `null` to only store the image (the caller runs analysis via `onUploaded`,
   * e.g. services/stylist.handleImageUpload, so one upload never triggers two Claude calls).
   * Otherwise defaults to `generateOutfitFromImageViaApi` (POST /api/styling/image → /outfit). */
  analyze?: ((imageDataUrl: string) => Promise<OutfitResult>) | null;
}

export function useImageUpload({
  onUploaded,
  analyze = generateOutfitFromImageViaApi,
}: UseImageUploadOptions = {}) {
  const addImage = useAtelierStore((s) => s.addImage);
  const removeImage = useAtelierStore((s) => s.removeImage);
  const updateImage = useAtelierStore((s) => s.updateImage);
  const addOutfitResult = useAtelierStore((s) => s.addOutfitResult);
  const images = useAtelierStore((s) => s.uploadedImages);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [analyzing, setAnalyzing] = useState(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const busy = useRef(false);

  /** Runs analysis for a stored image. Never throws: failures set `analysisError`. */
  const analyzeImage = useCallback(
    async (image: UploadedImage): Promise<void> => {
      setAnalysisError(null);
      setAnalyzing((n) => n + 1);
      updateImage(image.id, { status: 'analyzing' });
      try {
        const outfit = await analyze!(image.url);
        // The user may have removed the image while analysis was in flight.
        if (!useAtelierStore.getState().uploadedImages.some((i) => i.id === image.id)) return;
        addOutfitResult({ ...outfit, sourceImageId: image.id });
        updateImage(image.id, { status: 'analyzed', outfitId: outfit.id });
      } catch (e) {
        const err = toAIServiceError(e);
        updateImage(image.id, { status: 'failed' });
        setAnalysisError(
          err.code === 'unknown' || err.code === 'missing_api_key' ? ANALYSIS_ERROR_MESSAGE : err.message,
        );
      } finally {
        setAnalyzing((n) => n - 1);
      }
    },
    [analyze, addOutfitResult, updateImage],
  );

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
        if (analyze) void analyzeImage(image);
        return image;
      } catch {
        setError(READ_ERROR_MESSAGE);
        return null;
      } finally {
        busy.current = false;
        setProgress(null);
      }
    },
    [addImage, onUploaded, analyze, analyzeImage],
  );

  const clearError = useCallback(() => setError(null), []);

  const clearAnalysisError = useCallback(() => setAnalysisError(null), []);

  return {
    images,
    upload,
    removeImage,
    error,
    clearError,
    progress,
    uploading: progress !== null,
    analyzing: analyzing > 0,
    analysisError,
    clearAnalysisError,
    retryAnalysis: analyzeImage,
  };
}

export default useImageUpload;
