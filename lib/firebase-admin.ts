import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  const serviceAccountBase64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  
  if (serviceAccountBase64) {
    try {
      const decodedServiceAccount = JSON.parse(
        Buffer.from(serviceAccountBase64, 'base64').toString('utf8')
      );
      admin.initializeApp({
        credential: admin.credential.cert(decodedServiceAccount),
      });
    } catch (error) {
      console.error('Failed to initialize Firebase Admin with Base64 Service Account:', error);
      // Fallback to project ID
      admin.initializeApp({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      });
    }
  } else {
    admin.initializeApp({
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    });
  }
}

const adminDb = admin.firestore();
const adminAuth = admin.auth();

export { admin, adminDb, adminAuth };
