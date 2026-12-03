/**
 * Compression d'images côté navigateur avant envoi vers Supabase Storage.
 * Objectif : <= 250 Ko par photo, en WebP (ou JPEG si le navigateur ne sait pas encoder le WebP).
 */
export const MAX_COMPRESSED_BYTES = 250 * 1024;
const START_MAX_SIDE = 1600;
const MIN_MAX_SIDE = 480;

type Decoded = { source: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      // "from-image" applique l'orientation EXIF (photos de téléphone prises en portrait).
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      /* repli sur <img> ci-dessous */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export type CompressedImage = { file: File; contentType: "image/webp" | "image/jpeg"; ext: "webp" | "jpg" };

export async function compressImage(file: File, maxBytes = MAX_COMPRESSED_BYTES): Promise<CompressedImage> {
  const decoded = await decode(file);
  try {
    let maxSide = Math.min(START_MAX_SIDE, Math.max(decoded.width, decoded.height));
    let best: { blob: Blob; type: "image/webp" | "image/jpeg" } | null = null;
    for (;;) {
      const scale = Math.min(1, maxSide / Math.max(decoded.width, decoded.height));
      const w = Math.max(1, Math.round(decoded.width * scale));
      const h = Math.max(1, Math.round(decoded.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Impossible de préparer la photo.");
      ctx.fillStyle = "#ffffff"; // fond blanc pour les PNG transparents
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(decoded.source, 0, 0, w, h);
      for (const quality of [0.82, 0.72, 0.62, 0.52, 0.42]) {
        let blob = await toBlob(canvas, "image/webp", quality);
        let type: "image/webp" | "image/jpeg" = "image/webp";
        if (!blob || blob.type !== "image/webp") {
          blob = await toBlob(canvas, "image/jpeg", quality); // navigateur sans encodeur WebP
          type = "image/jpeg";
        }
        if (!blob) throw new Error("Impossible de compresser la photo.");
        if (!best || blob.size < best.blob.size) best = { blob, type };
        if (blob.size <= maxBytes) return finish(file, blob, type);
      }
      if (maxSide <= MIN_MAX_SIDE) break;
      maxSide = Math.max(MIN_MAX_SIDE, Math.round(maxSide * 0.8));
    }
    // Photo très détaillée : on renvoie la plus petite version obtenue.
    return finish(file, best!.blob, best!.type);
  } finally {
    decoded.close();
  }
}

function finish(original: File, blob: Blob, type: "image/webp" | "image/jpeg"): CompressedImage {
  const ext = type === "image/webp" ? "webp" : "jpg";
  const base = original.name.replace(/\.[^.]+$/, "") || "photo";
  return { file: new File([blob], `${base}.${ext}`, { type }), contentType: type, ext };
}
