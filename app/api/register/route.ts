import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import QRCode from 'qrcode';
import crypto from 'crypto';
import { sendConfirmationEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const { workshopId, name, email, whatsapp, dept } = await req.json();

    if (!workshopId || !name || !email || !whatsapp || !dept) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }
    if (!email.toLowerCase().endsWith('@kiit.ac.in')) {
      return NextResponse.json({ error: 'Must use a KIIT email (@kiit.ac.in)' }, { status: 400 });
    }
    const validDepts = ['BCA', 'MCA', 'BSc', 'MSc', 'BTech', 'MTech'];
    if (!validDepts.includes(dept)) {
      return NextResponse.json({ error: 'Invalid department' }, { status: 400 });
    }

    // Check if workshop exists and registration is open
    const workshopDoc = await adminDb.collection('workshops').doc(workshopId).get();
    if (!workshopDoc.exists) {
      return NextResponse.json({ error: 'Workshop not found' }, { status: 404 });
    }
    const workshop = workshopDoc.data();
    if (!workshop) {
      return NextResponse.json({ error: 'Workshop data missing' }, { status: 404 });
    }

    if (workshop.status === 'completed') {
      return NextResponse.json({ error: 'This event has already completed' }, { status: 400 });
    }
    if (new Date(workshop.regDeadline) < new Date()) {
      return NextResponse.json({ error: 'Registration deadline has passed' }, { status: 400 });
    }

    // Check for duplicate registration in subcollection
    const existingSnapshot = await adminDb
      .collection('workshops')
      .doc(workshopId)
      .collection('registrations')
      .where('email', '==', email.toLowerCase())
      .limit(1)
      .get();

    if (!existingSnapshot.empty) {
      return NextResponse.json({ error: 'You are already registered for this event' }, { status: 409 });
    }

    // Generate unique QR code (12 hex chars)
    const qrCode = crypto.randomBytes(12).toString('hex');
    const passcode = String(Math.floor(1000 + Math.random() * 9000));
    const checkInUrl = `${req.nextUrl.origin}/checkin/${qrCode}`;
    const qrDataUrl = await QRCode.toDataURL(checkInUrl, {
      width: 300,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' },
    });

    const registrationData = {
      id: qrCode,
      name,
      email: email.toLowerCase(),
      whatsapp,
      dept,
      qrCode,
      passcode,
      checkedIn: false,
      registeredAt: new Date().toISOString(),
      workshopId,
    };

    // Save registration under workshops/{id}/registrations/{registrationId}
    await adminDb
      .collection('workshops')
      .doc(workshopId)
      .collection('registrations')
      .doc(qrCode)
      .set(registrationData);

    // Send email with QR code (fire-and-forget/non-blocking)
    try {
      await sendConfirmationEmail({
        to: email,
        name,
        workshopTitle: workshop.title,
        qrCode,
        passcode,
        qrDataUrl,
        checkInUrl,
      });
    } catch (emailError) {
      console.error('Email send failed:', emailError);
    }

    return NextResponse.json({ success: true, id: qrCode, qrCode });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Registration failed' }, { status: 500 });
  }
}
