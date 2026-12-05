import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { runAiPhotoEnhancement } from '@/lib/ai-enhance';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const scaleParam = Number(formData.get('scale') || 4);
    const scale: 2 | 4 = scaleParam === 2 ? 2 : 4;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 1. Preserve original image in kiitreg/originals/
    const originalResult = await new Promise<any>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: 'kiitreg/originals', quality: 100 }, (error, result) => {
          if (error) reject(error);
          else resolve(result);
        })
        .end(buffer);
    });

    const originalImageUrl: string = originalResult.secure_url;
    const thumbnailUrl = cloudinary.url(originalResult.public_id, {
      folder: 'kiitreg/thumbnails',
      width: 480,
      crop: 'limit',
      quality: 'auto:good',
      fetch_format: 'auto',
      secure: true,
    });

    // 2. Run AI Super-Resolution only if REPLICATE_API_TOKEN is configured, with fast Vercel-safe handling
    let aiResult: { enhancedImageUrl: string | null; modelUsed: string; status: 'enhanced' | 'pending' | 'failed' } = {
      enhancedImageUrl: null,
      modelUsed: 'pending-ai',
      status: 'pending',
    };
    if (process.env.REPLICATE_API_TOKEN) {
      aiResult = await runAiPhotoEnhancement(originalImageUrl, {
        scale,
        faceEnhance: true,
      });
    }

    let enhancedImageUrl = originalImageUrl;
    let enhancedWidth = originalResult.width;
    let enhancedHeight = originalResult.height;
    let enhancedFormat = originalResult.format;
    let enhancedCloudinaryPublicId = originalResult.public_id;

    // 3. Only store in kiitreg/enhanced/ when genuine AI enhancement succeeded
    if (aiResult.status === 'enhanced' && aiResult.enhancedImageUrl) {
      const enhancedUpload = await cloudinary.uploader.upload(aiResult.enhancedImageUrl, {
        folder: 'kiitreg/enhanced',
        quality: 100,
      });
      enhancedImageUrl = enhancedUpload.secure_url;
      enhancedWidth = enhancedUpload.width;
      enhancedHeight = enhancedUpload.height;
      enhancedFormat = enhancedUpload.format;
      enhancedCloudinaryPublicId = enhancedUpload.public_id;
    }

    return NextResponse.json({
      url: enhancedImageUrl,
      originalImageUrl,
      enhancedImageUrl,
      thumbnailUrl,
      originalWidth: originalResult.width,
      originalHeight: originalResult.height,
      enhancedWidth,
      enhancedHeight,
      originalFormat: originalResult.format,
      enhancedFormat,
      enhancementStatus: aiResult.status,
      enhancementModel: aiResult.modelUsed,
      enhancementScale: scale,
      enhancementTimestamp: new Date().toISOString(),
      cloudinaryPublicId: originalResult.public_id,
      enhancedCloudinaryPublicId,
      aiApplied: aiResult.status === 'enhanced',
    });
  } catch (error) {
    console.error('Upload & enhancement error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    );
  }
}
