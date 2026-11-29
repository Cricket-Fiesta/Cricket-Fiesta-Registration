import { supabase } from './supabaseClient';

const BUCKET_NAME = process.env.NEXT_PUBLIC_STORAGE_BUCKET || 'cricket-assets';

export interface UploadResult {
  url: string | null;
  error: string | null;
}

/**
 * Converts and optimizes an image to a compact Base64 Data URL (~25-45KB)
 * Ensures registration NEVER fails even if Supabase Storage is misconfigured or unreachable.
 */
function fileToBase64(file: File, maxDim = 400): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const resultStr = e.target?.result as string;
      if (typeof window === 'undefined') {
        resolve(resultStr);
        return;
      }
      const img = new window.Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(resultStr);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/webp', 0.85);
          resolve(compressed);
        } catch {
          resolve(resultStr);
        }
      };
      img.onerror = () => resolve(resultStr);
      img.src = resultStr;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an image (team logo or player photo) to Supabase Storage.
 * If Supabase Storage is unavailable, blocked by CORS, or RLS fails with "Failed to fetch",
 * automatically falls back to an embedded lightweight Base64 Data URL so registration always succeeds.
 */
export async function uploadAsset(
  file: File,
  folder: 'teams' | 'players',
  entityId: string
): Promise<UploadResult> {
  try {
    if (!file.type.startsWith('image/')) {
      return { url: null, error: 'Invalid file format. Please upload an image file (PNG, JPG, WEBP).' };
    }

    // Strict 5MB max limit before compression
    const maxSizeBytes = 5 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1);
      return {
        url: null,
        error: `File size is ${fileSizeMB}MB. Maximum allowed image size is 5MB. Please select a smaller image.`,
      };
    }

    const fileExt = file.name.split('.').pop()?.toLowerCase() || 'png';
    const cleanId = entityId.replace(/[^a-zA-Z0-9_-]/g, '_') || 'asset';
    const filePath = `${folder}/${cleanId}_${Date.now()}.${fileExt}`;

    // 1. Try Supabase Storage first
    try {
      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: file.type,
        });

      if (!uploadError) {
        const { data } = supabase.storage
          .from(BUCKET_NAME)
          .getPublicUrl(filePath);

        return { url: data.publicUrl, error: null };
      }

      console.warn('Supabase storage upload error, falling back to embedded image:', uploadError.message);
    } catch (storageErr) {
      console.warn('Supabase storage network/fetch error, falling back to embedded image:', storageErr);
    }

    // 2. Resilient Fallback: Convert to optimized lightweight Base64 Data URL
    try {
      const base64Url = await fileToBase64(file);
      return { url: base64Url, error: null };
    } catch (convErr: any) {
      return { url: null, error: convErr?.message || 'Failed to process image' };
    }
  } catch (err: any) {
    return { url: null, error: err?.message || 'Unexpected upload error' };
  }
}
