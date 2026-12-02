/**
 * Zero-Budget (₹0) Open-Source AI Photo Enhancement Pipeline
 * Primary: Hugging Face Spaces Gradio Inference (Real-ESRGAN / GFPGAN / CodeFormer)
 * Optional: Replicate (only if REPLICATE_API_TOKEN is explicitly configured by owner)
 *
 * Honest status reporting:
 * - Never claims conventional sharpening is genuine AI restoration.
 * - If free GPU inference is unavailable / times out / hits quota, preserves original
 *   and marks status as 'pending' or 'failed' for safe retry.
 */

export interface EnhancementOptions {
  scale?: 2 | 4;
  faceEnhance?: boolean;
}

export interface EnhancementResult {
  enhancedImageUrl: string | null;
  modelUsed: string;
  status: 'enhanced' | 'pending' | 'failed';
  errorMessage?: string;
}

const HF_SPACE_URL =
  process.env.HF_ENHANCE_SPACE_URL ||
  'https://sczhou-codeformer.hf.space';

const REPLICATE_REAL_ESRGAN_VERSION =
  'f121d640bd286e1fdc67f9799164c1d5be36ff74576ee11c803ae5b665dd46aa';

async function runHuggingFaceSpace(
  originalUrl: string,
  scale: 2 | 4
): Promise<EnhancementResult> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000); // 25s Vercel-safe timeout

    // Gradio /api/predict or /call/predict endpoint
    const res = await fetch(`${HF_SPACE_URL}/api/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        data: [
          { path: originalUrl, url: originalUrl },
          true, // face_align / background_enhance
          true, // face_upsample
          scale, // upscaling factor
          0.5, // codeformer_fidelity
        ],
      }),
    });

    clearTimeout(timeout);

    if (!res.ok) {
      return {
        enhancedImageUrl: null,
        modelUsed: 'huggingface-codeformer-realesrgan',
        status: 'pending',
        errorMessage: `HF Space returned ${res.status} (cold start or quota limit)`,
      };
    }

    const json = await res.json();
    const output = json?.data?.[0];
    const outUrl =
      typeof output === 'string'
        ? output
        : output?.url || (output?.path ? `${HF_SPACE_URL}/file=${output.path}` : null);

    if (outUrl) {
      return {
        enhancedImageUrl: outUrl,
        modelUsed: `hf-codeformer-realesrgan-${scale}x`,
        status: 'enhanced',
      };
    }

    return {
      enhancedImageUrl: null,
      modelUsed: 'huggingface-codeformer-realesrgan',
      status: 'pending',
      errorMessage: 'HF Space did not return an output URL',
    };
  } catch (err) {
    return {
      enhancedImageUrl: null,
      modelUsed: 'huggingface-codeformer-realesrgan',
      status: 'pending',
      errorMessage: err instanceof Error ? err.message : 'HF Space timeout or cold start',
    };
  }
}

export async function runAiPhotoEnhancement(
  originalUrl: string,
  options: EnhancementOptions = {}
): Promise<EnhancementResult> {
  const scale = options.scale ?? 4;
  const faceEnhance = options.faceEnhance ?? true;

  // 1. If owner explicitly configured REPLICATE_API_TOKEN, use Real-ESRGAN + GFPGAN
  const replicateToken = process.env.REPLICATE_API_TOKEN;
  if (replicateToken) {
    try {
      const createRes = await fetch('https://api.replicate.com/v1/predictions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${replicateToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          version: REPLICATE_REAL_ESRGAN_VERSION,
          input: { image: originalUrl, scale, face_enhance: faceEnhance },
        }),
      });

      if (createRes.ok) {
        let prediction = await createRes.json();
        let attempts = 0;
        while (
          prediction.status !== 'succeeded' &&
          prediction.status !== 'failed' &&
          prediction.status !== 'canceled' &&
          attempts < 20
        ) {
          await new Promise((r) => setTimeout(r, 2000));
          const pollRes = await fetch(
            `https://api.replicate.com/v1/predictions/${prediction.id}`,
            { headers: { Authorization: `Bearer ${replicateToken}` } }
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
            status: 'enhanced',
          };
        }
      }
    } catch (err) {
      console.error('Replicate inference error:', err);
    }
  }

  // 2. Zero-Budget Open-Source Inference via Hugging Face Spaces
  return await runHuggingFaceSpace(originalUrl, scale);
}
