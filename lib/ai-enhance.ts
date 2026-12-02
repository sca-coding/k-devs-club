/**
 * Server-side Remini-level AI Photo Enhancement Pipeline
 * Uses Replicate (Real-ESRGAN + GFPGAN face_enhance) when REPLICATE_API_TOKEN is set,
 * with graceful fallback to Cloudinary server-side enhancement.
 */

export interface EnhancementOptions {
  scale?: 2 | 4; // 2x or 4x super-resolution
  faceEnhance?: boolean;
}

export interface EnhancementResult {
  enhancedImageUrl: string;
  modelUsed: string;
  aiApplied: boolean;
}

const REAL_ESRGAN_VERSION =
  'f121d640bd286e1fdc67f9799164c1d5be36ff74576ee11c803ae5b665dd46aa';

export async function runAiPhotoEnhancement(
  originalUrl: string,
  options: EnhancementOptions = {}
): Promise<EnhancementResult> {
  const token = process.env.REPLICATE_API_TOKEN;
  const scale = options.scale ?? 4;
  const faceEnhance = options.faceEnhance ?? true;

  if (!token) {
    return {
      enhancedImageUrl: originalUrl,
      modelUsed: 'cloudinary-improve-sharpen-fallback',
      aiApplied: false,
    };
  }

  try {
    // 1. Start prediction on Replicate (Real-ESRGAN + GFPGAN face restoration)
    const createRes = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        version: REAL_ESRGAN_VERSION,
        input: {
          image: originalUrl,
          scale,
          face_enhance: faceEnhance,
        },
      }),
    });

    if (!createRes.ok) {
      const errText = await createRes.text();
      console.error('Replicate create prediction failed:', errText);
      return {
        enhancedImageUrl: originalUrl,
        modelUsed: 'cloudinary-fallback',
        aiApplied: false,
      };
    }

    let prediction = await createRes.json();
    const maxAttempts = 45; // up to ~90s
    let attempts = 0;

    while (
      prediction.status !== 'succeeded' &&
      prediction.status !== 'failed' &&
      prediction.status !== 'canceled' &&
      attempts < maxAttempts
    ) {
      await new Promise((r) => setTimeout(r, 2000));
      const pollRes = await fetch(
        `https://api.replicate.com/v1/predictions/${prediction.id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      prediction = await pollRes.json();
      attempts++;
    }

    if (prediction.status === 'succeeded' && prediction.output) {
      const outputUrl = Array.isArray(prediction.output)
        ? prediction.output[0]
        : prediction.output;

      return {
        enhancedImageUrl: outputUrl,
        modelUsed: `real-esrgan-gfpgan-${scale}x`,
        aiApplied: true,
      };
    }

    console.error('Replicate prediction did not succeed:', prediction.status, prediction.error);
    return {
      enhancedImageUrl: originalUrl,
      modelUsed: 'cloudinary-fallback',
      aiApplied: false,
    };
  } catch (err) {
    console.error('AI enhancement error:', err);
    return {
      enhancedImageUrl: originalUrl,
      modelUsed: 'cloudinary-fallback',
      aiApplied: false,
    };
  }
}
