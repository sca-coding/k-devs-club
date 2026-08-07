const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');

// 1. Load Environment Variables from .env.local
const envPath = path.join(__dirname, '../.env.local');
if (fs.existsSync(envPath)) {
  const envConfig = fs.readFileSync(envPath, 'utf-8');
  envConfig.split('\n').forEach(line => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = match[2] || '';
      if (value.length > 0 && value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') {
        value = value.substring(1, value.length - 1);
      }
      process.env[key] = value;
    }
  });
  console.log('✅ Loaded environment variables from .env.local');
} else {
  console.error('❌ .env.local file not found!');
  process.exit(1);
}

// 2. Parse command line arguments
const args = {};
process.argv.slice(2).forEach(arg => {
  if (arg.startsWith('--')) {
    const [key, value] = arg.slice(2).split('=');
    args[key] = value;
  }
});

const workshopId = args.workshopId;
const mode = args.mode || 'dry-run'; // 'dry-run' or 'send'
const testEmail = args.testEmail; // Send a single copy here in dry-run mode

if (!workshopId) {
  console.error('❌ Missing required parameter: --workshopId=YOUR_WORKSHOP_ID');
  console.log('\nUsage examples:');
  console.log('  1. Dry Run (Simulate & preview email):');
  console.log('     node scripts/send-event-emails.js --workshopId=xxxx --mode=dry-run');
  console.log('  2. Test Run (Send 1 sample email to check layout):');
  console.log('     node scripts/send-event-emails.js --workshopId=xxxx --mode=dry-run --testEmail=your-email@kiit.ac.in');
  console.log('  3. Production Run (Send to ALL registered participants):');
  console.log('     node scripts/send-event-emails.js --workshopId=xxxx --mode=send');
  process.exit(1);
}

// 3. Initialize Firebase Admin
if (!admin.apps.length) {
  const serviceAccountBase64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (serviceAccountBase64) {
    const decodedServiceAccount = JSON.parse(
      Buffer.from(serviceAccountBase64, 'base64').toString('utf8')
    );
    admin.initializeApp({
      credential: admin.credential.cert(decodedServiceAccount),
    });
  } else {
    admin.initializeApp({
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    });
  }
}

const db = admin.firestore();

// 4. Setup Nodemailer Transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function run() {
  try {
    // 5. Fetch Workshop details
    console.log(`\n🔍 Fetching workshop with ID: ${workshopId}...`);
    const workshopDoc = await db.collection('workshops').doc(workshopId).get();
    if (!workshopDoc.exists) {
      console.error(`❌ Workshop with ID "${workshopId}" not found in Firestore.`);
      process.exit(1);
    }
    const workshop = workshopDoc.data();
    console.log(`📖 Event Title: "${workshop.title}"`);

    // 6. Fetch Registrations for this workshop
    console.log(`\n👥 Fetching registered participants...`);
    const registrationsSnapshot = await db.collection('registrations')
      .where('workshopId', '==', workshopId)
      .get();

    if (registrationsSnapshot.empty) {
      console.log('⚠️ No participants registered for this event yet.');
      process.exit(0);
    }

    const participants = [];
    registrationsSnapshot.forEach(doc => {
      participants.push(doc.data());
    });

    console.log(`📊 Found ${participants.length} registered participant(s).`);

    // 7. Define HTML email template
    const emailSubject = `Important: How to Join "${workshop.title}"`;
    const fromEmail = process.env.EMAIL_FROM || 'K{devs} Coding Club <onboarding@resend.dev>';

    // Parse date safely
    let parsedDate = 'TBD';
    if (workshop.date) {
      const dt = typeof workshop.date.toDate === 'function' ? workshop.date.toDate() : new Date(workshop.date);
      if (!isNaN(dt.getTime())) {
        parsedDate = dt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
      }
    }

    // Sample dynamic content for preview
    const sampleUser = participants[0];

    const getHtmlContent = (userName, passcode, qrCode) => {
      const checkInUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/checkin/${qrCode}`;
      return `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #21262d; border-radius: 12px; background-color: #0d1117; color: #ffffff;">
          <div style="text-align: center; margin-bottom: 20px;">
            <h2 style="color: #00f2fe; margin: 0; font-size: 24px; font-weight: bold; font-family: monospace;">K{devs} Coding Club</h2>
            <p style="color: #8b949e; font-size: 13px; margin: 5px 0 0 0;">School of Computer Application, KIIT</p>
          </div>
          
          <div style="border-top: 1px solid #21262d; padding-top: 20px;">
            <p style="font-size: 15px; line-height: 1.6; color: #c9d1d9;">Dear <strong>${userName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.6; color: #c9d1d9;">We are excited to welcome you to our upcoming workshop: <strong>${workshop.title}</strong>!</p>
            
            <div style="background: rgba(0, 242, 254, 0.1); border-left: 4px solid #00f2fe; padding: 15px; margin: 20px 0; border-radius: 4px;">
              <h4 style="margin: 0 0 10px 0; color: #00f2fe; font-size: 15px;">🗓️ Event Details:</h4>
              <p style="margin: 0 0 5px 0; font-size: 14px; color: #c9d1d9;"><strong>Date &amp; Time:</strong> ${parsedDate}</p>
              <p style="margin: 0; font-size: 14px; color: #c9d1d9;"><strong>Venue:</strong> ${workshop.venue || 'KIIT Campus'}</p>
            </div>

            <h4 style="color: #58a6ff; font-size: 16px; margin: 25px 0 10px 0; border-bottom: 1px solid #21262d; padding-bottom: 5px;">🚀 Event Join Rules &amp; Steps:</h4>
            <ol style="padding-left: 20px; font-size: 14px; line-height: 1.8; color: #c9d1d9; margin: 0 0 20px 0;">
              <li><strong>Scan the QR code</strong> (provided below) or click the <strong>"View Ticket"</strong> button to open your event dashboard.</li>
              <li>Dashboard par <strong>"Join Workshop"</strong> ka direct link/timer show hoga. Event join karne ke liye click karein aur apni registered <strong>KIIT Mail ID</strong> use karein.</li>
              <li>Workshop end hone par, usi same dashboard par ek quick live **Quiz** start ho jayega.</li>
              <li>Quiz complete karke submit karein, aur clear hote hi aapka certified **instant certificate** generate hokar download ke liye unlock ho jayega!</li>
            </ol>

            <div style="text-align: center; margin: 25px 0;">
              <a href="${checkInUrl}" style="background-color: #00f2fe; color: #000000; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 8px; font-size: 14px; display: inline-block;">🎟️ View Ticket &amp; Join Event</a>
            </div>

            <div style="background: #161b22; border: 1px solid #30363d; padding: 20px; border-radius: 8px; text-align: center; margin: 25px 0;">
              <p style="margin: 0 0 8px 0; font-size: 13px; color: #8b949e; text-transform: uppercase; tracking-wider: 1px;">Your Entry Passcode</p>
              <span style="font-size: 26px; color: #00f2fe; font-weight: bold; letter-spacing: 4px; background: #0d1117; padding: 6px 20px; border-radius: 6px; border: 1px solid #30363d;">${passcode}</span>
              <p style="margin: 15px 0 0 0; font-size: 12px; color: #8b949e;">Verification ID: <code style="color: #ff7b72; font-family: monospace;">${qrCode}</code></p>
            </div>

            <p style="font-size: 14px; line-height: 1.6; color: #c9d1d9;">If you face any issues, feel free to contact any K{devs} club member at the venue.</p>
            <p style="font-size: 14px; line-height: 1.6; color: #c9d1d9; margin-top: 25px;">Best regards,<br /><strong style="color: #00f2fe;">K{devs} Team</strong></p>
          </div>

          <div style="border-top: 1px solid #21262d; margin-top: 30px; padding-top: 15px; text-align: center;">
            <p style="font-size: 11px; color: #8b949e; margin: 0;">This email is sent to registered participants of K{devs} events.</p>
          </div>
        </div>
      `;
    };

    // 8. DRY RUN MODE
    if (mode === 'dry-run') {
      console.log('\n--- 🛡️ DRY-RUN MODE ACTIVE ---');
      console.log('Email Subject:', emailSubject);
      console.log('Sender Address:', fromEmail);
      console.log('\n--- 📧 EMAIL TEMPLATE PREVIEW (First Participant) ---');
      console.log(`To: ${sampleUser.email} (${sampleUser.name})`);
      console.log('------------------------------------------------------');
      console.log(getHtmlContent(sampleUser.name, sampleUser.passcode, sampleUser.id).replace(/<[^>]*>/g, '').trim().slice(0, 600) + '\n... [truncated preview]');
      console.log('------------------------------------------------------');

      if (testEmail) {
        console.log(`\n🧪 Sending a sample test email to: "${testEmail}"...`);
        await transporter.sendMail({
          from: fromEmail,
          to: testEmail,
          subject: `[TEST RUN] ${emailSubject}`,
          html: getHtmlContent(sampleUser.name, sampleUser.passcode, sampleUser.id),
        });
        console.log('✅ Test email sent successfully! Please check your inbox.');
      } else {
        console.log('\n💡 Tip: To send a real test email to yourself before blasting, run:');
        console.log(`   node scripts/send-event-emails.js --workshopId=${workshopId} --mode=dry-run --testEmail=YOUR_EMAIL`);
      }

      console.log('\n⚠️ No emails were sent to the registered participants. Run with "--mode=send" to send to all.');
    } 
    
    // 9. SEND MODE (PRODUCTION BLAST)
    else if (mode === 'send') {
      console.log(`\n🚀 PRODUCTION BLAST STARTED! Sending emails to ${participants.length} participants...`);
      
      let successCount = 0;
      let failCount = 0;

      for (let i = 0; i < participants.length; i++) {
        const p = participants[i];
        try {
          console.log(`📨 [${i + 1}/${participants.length}] Sending to ${p.email}...`);
          await transporter.sendMail({
            from: fromEmail,
            to: p.email,
            subject: emailSubject,
            html: getHtmlContent(p.name, p.passcode, p.id),
          });
          successCount++;
        } catch (mailErr) {
          console.error(`❌ Failed to send to ${p.email}:`, mailErr.message);
          failCount++;
        }
        // Small delay to prevent SMTP rate limit blocks
        await new Promise(resolve => setTimeout(resolve, 300));
      }

      console.log('\n📊 --- SEND BLAST COMPLETE ---');
      console.log(`✅ Successfully sent: ${successCount}`);
      console.log(`❌ Failed: ${failCount}`);
    }

  } catch (error) {
    console.error('❌ Script encountered an error:', error);
  }
}

run();
