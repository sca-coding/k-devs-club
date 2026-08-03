import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function POST(req: NextRequest) {
  try {
    const { workshopId, email, passcode, qrCode } = await req.json();

    if (!workshopId) {
      return NextResponse.json({ error: 'Workshop ID is required' }, { status: 400 });
    }

    // Get the workshop to retrieve its meetLink
    const workshopDoc = await adminDb.collection('workshops').doc(workshopId).get();
    if (!workshopDoc.exists) {
      return NextResponse.json({ error: 'Workshop not found' }, { status: 404 });
    }
    const workshopData = workshopDoc.data()!;
    const meetLink = workshopData.meetLink;

    if (!meetLink) {
      return NextResponse.json({ error: 'Meeting link is not available yet for this event.' }, { status: 400 });
    }

    let registrationDoc;

    if (qrCode) {
      // Find by QR Code
      const regSnapshot = await adminDb
        .collection('workshops')
        .doc(workshopId)
        .collection('registrations')
        .where('qrCode', '==', qrCode.trim())
        .limit(1)
        .get();

      if (regSnapshot.empty) {
        return NextResponse.json({ error: 'Invalid QR Code or Registration ID' }, { status: 401 });
      }
      registrationDoc = regSnapshot.docs[0];
    } else if (email && passcode) {
      // Find by Email and Passcode
      const regSnapshot = await adminDb
        .collection('workshops')
        .doc(workshopId)
        .collection('registrations')
        .where('email', '==', email.trim().toLowerCase())
        .where('passcode', '==', passcode.trim())
        .limit(1)
        .get();

      if (regSnapshot.empty) {
        return NextResponse.json({ error: 'Invalid Email or Passcode' }, { status: 401 });
      }
      registrationDoc = regSnapshot.docs[0];
    } else {
      return NextResponse.json({ error: 'Please provide Email & Passcode or QR Code' }, { status: 400 });
    }

    // Mark checkedIn if not already done
    const regData = registrationDoc.data();
    if (!regData.checkedIn) {
      await registrationDoc.ref.update({ checkedIn: true });
    }

    return NextResponse.json({ success: true, meetLink });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Authentication failed' }, { status: 500 });
  }
}
