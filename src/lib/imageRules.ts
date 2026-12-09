/**
 * Upload rules per kind of image. KEEP IN SYNC with
 * backend/src/storage/image-rules.ts — the browser checks these first for
 * instant feedback; the backend enforces the same table.
 */
export type ImageKind = "product" | "hero-desktop" | "hero-mobile" | "category-desktop" | "category-mobile";

export interface ImageRule {
  label: string;
  recommended: { width: number; height: number };
  minWidth: number;
  minHeight: number;
  maxBytes: number;
}

const MB = 1024 * 1024;

export const IMAGE_RULES: Record<ImageKind, ImageRule> = {
  product: { label: "Product image", recommended: { width: 1200, height: 1200 }, minWidth: 600, minHeight: 600, maxBytes: 5 * MB },
  "hero-desktop": { label: "Hero desktop image", recommended: { width: 1920, height: 800 }, minWidth: 1280, minHeight: 0, maxBytes: 5 * MB },
  "hero-mobile": { label: "Hero mobile image", recommended: { width: 1080, height: 1350 }, minWidth: 720, minHeight: 0, maxBytes: 5 * MB },
  "category-desktop": { label: "Category desktop image", recommended: { width: 1920, height: 400 }, minWidth: 1280, minHeight: 0, maxBytes: 5 * MB },
  "category-mobile": { label: "Category mobile image", recommended: { width: 1080, height: 540 }, minWidth: 720, minHeight: 0, maxBytes: 5 * MB },
};

export const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];
export const ALLOWED_LABEL = "JPG, PNG or WebP";
export const MAX_SIDE_PX = 8000;

/** One-line summary shown next to every upload button. */
export function describeRule(kind: ImageKind): string {
  const r = IMAGE_RULES[kind];
  const min = r.minHeight ? `${r.minWidth} × ${r.minHeight}` : `${r.minWidth} px wide`;
  return `${ALLOWED_LABEL} · max ${r.maxBytes / MB} MB · minimum ${min}`;
}

export interface FileCheck {
  /** If set, the file must NOT be uploaded. */
  error?: string;
  /** Shown but does not block the upload (e.g. the picture will be cropped). */
  warning?: string;
  width?: number;
  height?: number;
}

function readSize(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable"));
    };
    img.src = url;
  });
}

/** Aspect-ratio warning (more than 5% away from the recommended shape). */
export function ratioWarning(width: number, height: number, kind: ImageKind): string | undefined {
  const { width: rw, height: rh } = IMAGE_RULES[kind].recommended;
  const target = rw / rh;
  if (Math.abs(width / height - target) / target <= 0.05) return undefined;
  return `This picture's shape (${width} × ${height}) differs from the recommended ${rw} × ${rh}, so parts of it will be cropped on the site.`;
}

/** Checks a file in the browser before uploading it. */
export async function checkImageFile(file: File, kind: ImageKind): Promise<FileCheck> {
  const rule = IMAGE_RULES[kind];

  if (!ALLOWED_MIME.includes(file.type)) {
    const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : file.type || "this";
    return { error: `.${ext} files aren't allowed. Please upload a ${ALLOWED_LABEL} picture.` };
  }
  if (file.size > rule.maxBytes) {
    return {
      error: `${rule.label} must be ${rule.maxBytes / MB} MB or smaller (this file is ${(file.size / MB).toFixed(1)} MB).`,
    };
  }

  let size: { width: number; height: number };
  try {
    size = await readSize(file);
  } catch {
    return { error: "This file isn't a readable image. It may be damaged." };
  }

  const { width, height } = size;
  if (width > MAX_SIDE_PX || height > MAX_SIDE_PX) {
    return { error: `The picture is ${width} × ${height} px — the longest side can be at most ${MAX_SIDE_PX} px.` };
  }
  if (width < rule.minWidth || height < rule.minHeight) {
    const need = rule.minHeight ? `${rule.minWidth} × ${rule.minHeight}` : `${rule.minWidth} px wide`;
    return {
      error: `The picture is ${width} × ${height} px, which is too small (minimum ${need}; recommended ${rule.recommended.width} × ${rule.recommended.height}).`,
    };
  }

  return { width, height, warning: ratioWarning(width, height, kind) };
}
