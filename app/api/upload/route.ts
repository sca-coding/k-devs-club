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

    // 1. Preserve original image separately in Cloudinary
    const originalResult = await new Promise<any>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: 'kiitreg/originals' }, (error, result) => {
          if (error) reject(error);
          else resolve(result);
        })
        .end(buffer);
    });

    const originalUrl: string = originalResult.secure_url;

    // 2. Run genuine AI Super-Resolution + Face Restoration (Real-ESRGAN + GFPGAN)
    const aiResult = await runAiPhotoEnhancement(originalUrl, {
      scale,
      faceEnhance: true,
    });

    // 3. Permanently store the enhanced output in Cloudinary at maximum quality
    let finalResult: any;
    if (aiResult.aiApplied) {
      finalResult = await cloudinary.uploader.upload(aiResult.enhancedImageUrl, {
        folder: 'kiitreg/enhanced',
        quality: 100,
      });
    } else {
      // Graceful server-side fallback enhancement when REPLICATE_API_TOKEN is not configured
      finalResult = await cloudinary.uploader.upload(originalUrl, {
        folder: 'kiitreg/enhanced',
        transformation: [
          { effect: 'improve' },
          { effect: 'sharpen:100' },
          { quality: 100, fetch_format: 'auto' },
        ],
      });
    }

    return NextResponse.json({
      url: finalResult.secure_url,
      originalUrl,
      aiApplied: aiResult.aiApplied,
      modelUsed: aiResult.modelUsed,
      width: finalResult.width,
      height: finalResult.height,
      format: finalResult.format,
    });
  } catch (error) {
    console.error('Upload & enhancement error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    );
  }
}
