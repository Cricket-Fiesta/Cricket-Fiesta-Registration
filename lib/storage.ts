import { supabase } from './supabaseClient';

const BUCKET_NAME = process.env.NEXT_PUBLIC_STORAGE_BUCKET || 'cricket-assets';

export interface UploadResult {
  url: string | null;
  error: string | null;
}

/**
 * Uploads an image (team logo or player photo) to Supabase Storage
 * with strict 3MB size validation for team logo.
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

    // Strict 3MB max limit
    const maxSizeBytes = 3 * 1024 * 1024; // 3MB
    if (file.size > maxSizeBytes) {
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1);
      return {
        url: null,
        error: `File size is ${fileSizeMB}MB. Maximum allowed image size is 3MB. Please select a smaller image.`,
      };
    }

    const fileExt = file.name.split('.').pop()?.toLowerCase() || 'png';
    const cleanId = entityId.replace(/[^a-zA-Z0-9_-]/g, '_') || 'asset';
    const filePath = `${folder}/${cleanId}_${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
        contentType: file.type,
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      return { url: null, error: uploadError.message };
    }

    const { data } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    return { url: data.publicUrl, error: null };
  } catch (err: any) {
    return { url: null, error: err?.message || 'Unexpected upload error' };
  }
}
