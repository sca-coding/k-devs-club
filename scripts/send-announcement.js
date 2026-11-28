const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');

// Load env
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
}

// Initialize Firebase Admin
if (!admin.apps.length) {
  const serviceAccountBase64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (serviceAccountBase64) {
    const decodedServiceAccount = JSON.parse(
      Buffer.from(serviceAccountBase64, 'base64').toString('utf8')
    );
    admin.initializeApp({ credential: admin.credential.cert(decodedServiceAccount) });
  } else {
    admin.initializeApp({ projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID });
  }
}

const db = admin.firestore();

// Parse command arguments
const args = process.argv.slice(2);
const modeArg = args.find(arg => arg.startsWith('--mode='));
const testEmailArg = args.find(arg => arg.startsWith('--testEmail='));

const mode = modeArg ? modeArg.split('=')[1] : 'dry-run'; // 'dry-run' or 'send'
const testEmail = testEmailArg ? testEmailArg.split('=')[1] : null;
const workshopId = 'O94Bb8Kac5t2JchacX1q';

const announcementHtml = `
  <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #21262d; border-radius: 12px; background-color: #0d1117; color: #ffffff;">
    <div style="text-align: center; margin-bottom: 20px;">
      <h2 style="color: #00f2fe; margin: 0; font-size: 24px; font-weight: bold; font-family: monospace;">K{devs} Coding Club</h2>
      <p style="color: #8b949e; font-size: 13px; margin: 5px 0 0 0;">School of Computer Application, KIIT</p>
    </div>
    
    <div style="border-top: 1px solid #21262d; padding-top: 20px; line-height: 1.6; color: #c9d1d9; font-size: 15px;">
      <p style="font-size: 18px; color: #00f2fe; font-weight: bold; text-align: center; margin-bottom: 20px;">🎉 Workshop Successfully Completed! 🎉</p>
      
      <p>A huge <strong>THANK YOU to everyone</strong> who participated in our workshop and made our very first event a success! ❤️</p>
      
      <p>Your participation, enthusiasm, and support truly made the event special. 🙌</p>
      
      <p>A special <strong>thank you to all the members and organizers</strong> who worked behind the scenes to plan, manage, and successfully conduct the workshop. Your efforts are highly appreciated! 💙</p>
      
      <div style="background: rgba(0, 242, 254, 0.05); border-left: 4px solid #00f2fe; padding: 15px; margin: 20px 0; border-radius: 4px;">
        <p style="margin: 0 0 8px 0;"><strong>📩 Results:</strong><br />
        The results have already been sent to your registered email address. Please check your inbox (and spam/promotions folder if needed).</p>
        
        <p style="margin: 0 0 8px 0;"><strong>🏆 Certificates:</strong><br />
        I hope everyone has already downloaded their certificate! If you have, please do share it on <strong>LinkedIn</strong> along with the certificate verification link and a picture of your certificate. It would be great to see everyone sharing their achievement!</p>
        
        <p style="margin: 0;"><strong>⚠️ Facing any issue while downloading your certificate?</strong><br />
        No worries! If you are facing any problem with the certificate download or anything else related to the event, simply <strong>raise your query through the website</strong>. The <strong>K-Devs team</strong> will personally look into your issue and help you get it resolved. 💻🤝</p>
      </div>

      <p>And finally, once again, <strong>THANK YOU EVERYONE! ❤️</strong></p>
      
      <p>This was just our <strong>first workshop</strong> — and trust me, <strong>this is only the beginning! 🚀</strong></p>
      
      <p>We have many more exciting events coming ahead, and the upcoming ones will be <strong>even bigger, better, and more attractive than this! 🔥</strong></p>
      
      <p>Keep supporting, keep learning, and keep growing with us. 💙</p>
      
      <p style="font-weight: bold; text-align: center; color: #00f2fe; margin-top: 25px; font-size: 16px;">See you all at the next event! 🚀✨</p>
      
      <p style="margin-top: 30px;">Best regards,<br /><strong style="color: #00f2fe;">K{devs} Team</strong></p>
    </div>

    <div style="border-top: 1px solid #21262d; margin-top: 30px; padding-top: 15px; text-align: center;">
      <p style="font-size: 11px; color: #8b949e; margin: 0;">This email is sent to registered participants of K{devs} events.</p>
    </div>
  </div>
`;

async function run() {
  try {
    console.log(`\n🔍 Fetching registered participants for workshop: ${workshopId}...`);
    const regsSnap = await db.collection('registrations').where('workshopId', '==', workshopId).get();
    
    if (regsSnap.empty) {
      console.log('⚠️ No participants found.');
      process.exit(0);
    }
    
    const participants = [];
    regsSnap.forEach(doc => {
      const data = doc.data();
      if (data.email) {
        participants.push({
          name: data.name,
          email: data.email
        });
      }
    });
    
    console.log(`📊 Found ${participants.length} registered participant(s).`);

    // Configure transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const fromEmail = process.env.EMAIL_FROM || 'K{devs} Coding Club <onboarding@resend.dev>';
    const emailSubject = '🎉 Workshop Successfully Completed! - K{devs}';

    if (mode === 'dry-run') {
      console.log('\n--- 🛡️ DRY-RUN MODE ACTIVE ---');
      if (testEmail) {
        console.log(`\n🧪 Sending test announcement email to: "${testEmail}"...`);
        await transporter.sendMail({
          from: fromEmail,
          to: testEmail,
          subject: `[TEST RUN] ${emailSubject}`,
          html: announcementHtml,
        });
        console.log('✅ Test email sent successfully! Please check your inbox.');
      } else {
        console.log('💡 Tip: Provide --testEmail=your-email@domain.com to send a live sample.');
      }
    } else if (mode === 'send') {
      console.log(`\n🚀 Broadcasting announcement to ${participants.length} participants...`);
      
      let successCount = 0;
      let failCount = 0;

      for (let i = 0; i < participants.length; i++) {
        const p = participants[i];
        try {
          console.log(`📨 [${i + 1}/${participants.length}] Sending to ${p.email} (${p.name})...`);
          await transporter.sendMail({
            from: fromEmail,
            to: p.email,
            subject: emailSubject,
            html: announcementHtml,
          });
          successCount++;
        } catch (mailErr) {
          console.error(`❌ Failed to send to ${p.email}:`, mailErr.message);
          failCount++;
        }
        // Small delay to prevent rate limit
        await new Promise(resolve => setTimeout(resolve, 300));
      }

      console.log('\n📊 --- BROADCAST COMPLETE ---');
      console.log(`✅ Successfully sent: ${successCount}`);
      console.log(`❌ Failed: ${failCount}`);
    }

  } catch (error) {
    console.error('❌ Script encountered an error:', error);
  }
}

run();
