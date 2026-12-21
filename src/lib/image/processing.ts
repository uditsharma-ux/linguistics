/** Image URL / base64 helpers for the upload → analysis pipeline. */

export type AnalyzableMediaType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface ParsedImage {
  mediaType: AnalyzableMediaType
  /** Raw base64 payload, without the `data:` prefix. */
  data: string
}

const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/;

/** Splits a base64 image data URL; returns null if it is not a supported image. */
export function parseImageDataUrl(url: string): ParsedImage | null {
  const match = DATA_URL.exec(url);
  if (!match) return null;
  return { mediaType: match[1] as AnalyzableMediaType, data: match[2].replace(/\s/g, '') };
}
