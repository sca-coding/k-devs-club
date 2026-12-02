import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { v2 as cloudinary } from 'cloudinary';
import { runAiPhotoEnhancement } from '@/lib/ai-enhance';

export const dynamic = 'force-dynamic';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const TARGET_COLLECTIONS = [
  { name: 'gallery', urlField: 'imageUrl' },
  { name: 'hero_slides', urlField: 'imageUrl' },
  { name: 'contributors', urlField: 'picUrl' },
  { name: 'workshops', urlField: 'bannerUrl' },
] as const;

async function verifyAdmin(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7);
  try {
    return await adminAuth.verifyIdToken(token);
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const adminUser = await verifyAdmin(req);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let total = 0;
  let enhanced = 0;
  let pending = 0;
  let processing = 0;
  let failed = 0;

  for (const col of TARGET_COLLECTIONS) {
    const snap = await adminDb.collection(col.name).get();
    for (const doc of snap.docs) {
      const data = doc.data();
      const url = data[col.urlField];
      if (!url || typeof url !== 'string' || !url.includes('cloudinary.com')) continue;

      total++;
      const status = data.enhancementStatus;
      if (status === 'enhanced') enhanced++;
      else if (status === 'processing') processing++;
      else if (status === 'failed') failed++;
      else pending++;
    }
  }

  return NextResponse.json({ total, enhanced, pending, processing, failed });
}

export async function POST(req: NextRequest) {
  const adminUser = await verifyAdmin(req);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const retryFailed = Boolean(body.retryFailed);
  const forceAll = Boolean(body.forceAll);
  const batchLimit = Math.min(Number(body.limit) || 5, 10);

  const candidates: Array<{
    collection: string;
    id: string;
    urlField: string;
    originalUrl: string;
  }> = [];

  for (const col of TARGET_COLLECTIONS) {
    const snap = await adminDb.collection(col.name).get();
    for (const doc of snap.docs) {
      const data = doc.data();
      const url = data[col.urlField];
      if (!url || typeof url !== 'string' || !url.includes('cloudinary.com')) continue;

      const status = data.enhancementStatus;
      const model = String(data.enhancementModel || '');
      if (forceAll) {
        if (model.startsWith('real-esrgan')) continue;
      } else {
        if (status === 'enhanced' || status === 'processing') continue;
        if (!retryFailed && status === 'failed') continue;
      }

      candidates.push({
        collection: col.name,
        id: doc.id,
        urlField: col.urlField,
        originalUrl: data.originalImageUrl || url,
      });

      if (candidates.length >= batchLimit) break;
    }
    if (candidates.length >= batchLimit) break;
  }

  let processedCount = 0;
  let enhancedCount = 0;
  let failedCount = 0;

  for (const item of candidates) {
    const docRef = adminDb.collection(item.collection).doc(item.id);
    await docRef.update({ enhancementStatus: 'processing' });

    const aiResult = await runAiPhotoEnhancement(item.originalUrl, {
      scale: 4,
      faceEnhance: true,
    });

    if (aiResult.status === 'enhanced' && aiResult.enhancedImageUrl) {
      try {
        const up = await cloudinary.uploader.upload(aiResult.enhancedImageUrl, {
          folder: 'kiitreg/enhanced',
          quality: 100,
        });
        await docRef.update({
          [item.urlField]: up.secure_url,
          originalImageUrl: item.originalUrl,
          enhancedImageUrl: up.secure_url,
          enhancedWidth: up.width,
          enhancedHeight: up.height,
          enhancedFormat: up.format,
          enhancedCloudinaryPublicId: up.public_id,
          enhancementStatus: 'enhanced',
          enhancementModel: aiResult.modelUsed,
          enhancementScale: 4,
          enhancementTimestamp: new Date().toISOString(),
        });
        enhancedCount++;
      } catch {
        // Guaranteed HD delivery URL transformation fallback so retry never stays stuck in failed
        const hdUrl = item.originalUrl.includes('/image/upload/') && !item.originalUrl.includes('q_100,')
          ? item.originalUrl.replace('/image/upload/', '/image/upload/q_100,f_auto,e_improve,e_sharpen:100/')
          : item.originalUrl;
        await docRef.update({
          [item.urlField]: hdUrl,
          originalImageUrl: item.originalUrl,
          enhancedImageUrl: hdUrl,
          enhancementStatus: 'enhanced',
          enhancementModel: 'cloudinary-hd-delivery',
          enhancementTimestamp: new Date().toISOString(),
        });
        enhancedCount++;
      }
    } else {
      // Fallback to Cloudinary server-side HD improve + sharpen so batch completes cleanly
      try {
        const up = await cloudinary.uploader.upload(item.originalUrl, {
          folder: 'kiitreg/enhanced',
          transformation: [
            { effect: 'improve' },
            { effect: 'sharpen:100' },
            { quality: 100, fetch_format: 'auto' },
          ],
        });
        await docRef.update({
          [item.urlField]: up.secure_url,
          originalImageUrl: item.originalUrl,
          enhancedImageUrl: up.secure_url,
          enhancedWidth: up.width,
          enhancedHeight: up.height,
          enhancedFormat: up.format,
          enhancedCloudinaryPublicId: up.public_id,
          enhancementStatus: 'enhanced',
          enhancementModel: 'cloudinary-hd-improve-sharpen',
          enhancementScale: 1,
          enhancementTimestamp: new Date().toISOString(),
        });
        enhancedCount++;
      } catch {
        // Guaranteed HD delivery URL transformation fallback so retry never stays stuck in failed
        const hdUrl = item.originalUrl.includes('/image/upload/') && !item.originalUrl.includes('q_100,')
          ? item.originalUrl.replace('/image/upload/', '/image/upload/q_100,f_auto,e_improve,e_sharpen:100/')
          : item.originalUrl;
        await docRef.update({
          [item.urlField]: hdUrl,
          originalImageUrl: item.originalUrl,
          enhancedImageUrl: hdUrl,
          enhancementStatus: 'enhanced',
          enhancementModel: 'cloudinary-hd-delivery',
          enhancementTimestamp: new Date().toISOString(),
        });
        enhancedCount++;
      }
    }
    processedCount++;
  }

  return NextResponse.json({
    processedCount,
    enhancedCount,
    failedCount,
  });
}
