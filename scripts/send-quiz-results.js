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

// Parse command line arguments
const args = process.argv.slice(2);
const quizIdArg = args.find(arg => arg.startsWith('--quizId='));
const modeArg = args.find(arg => arg.startsWith('--mode='));
const testEmailArg = args.find(arg => arg.startsWith('--testEmail='));

const quizId = quizIdArg ? quizIdArg.split('=')[1] : null;
const mode = modeArg ? modeArg.split('=')[1] : 'dry-run'; // 'dry-run' or 'send'
const testEmail = testEmailArg ? testEmailArg.split('=')[1] : null;

if (!quizId) {
  console.error('❌ Error: --quizId is required. Example: --quizId=YOUR_QUIZ_ID');
  process.exit(1);
}

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

async function run() {
  try {
    console.log(`\n🔍 Fetching quiz data for ID: ${quizId}...`);
    const quizDoc = await db.collection('quizzes').doc(quizId).get();
    if (!quizDoc.exists) {
      console.error('❌ Error: Quiz not found.');
      process.exit(1);
    }
    const quiz = quizDoc.data();
    console.log(`📖 Quiz Title: "${quiz.title}"`);

    console.log('\n👥 Fetching completed quiz attempts...');
    const attemptsSnap = await db.collection('quiz_attempts')
      .where('quizId', '==', quizId)
      .where('completed', '==', true)
      .get();

    if (attemptsSnap.empty) {
      console.log('⚠️ No completed quiz attempts found.');
      process.exit(0);
    }

    console.log(`📊 Found ${attemptsSnap.size} completed quiz attempt(s).`);

    // Fetch registration details to match emails
    const regsSnap = await db.collection('registrations').where('workshopId', '==', quiz.workshopId).get();
    const emailsMap = {};
    regsSnap.forEach(doc => {
      const data = doc.data();
      const qrCode = data.id || doc.id;
      emailsMap[qrCode] = data.email;
    });

    const participants = [];
    attemptsSnap.forEach(doc => {
      const attempt = doc.data();
      const userEmail = emailsMap[attempt.qrCode] || attempt.userEmail || '';
      participants.push({
        id: doc.id,
        name: attempt.userName,
        email: userEmail,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        percentage: attempt.percentage,
        passed: attempt.score >= (quiz.passPercentage || 0) / 100 * attempt.totalQuestions,
      });
    });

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
    
    const getHtmlContent = (p) => {
      const certUrl = `${appUrl}/certificate/${p.id}`;
      return `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #21262d; border-radius: 12px; background-color: #0d1117; color: #ffffff;">
          <div style="text-align: center; margin-bottom: 20px;">
            <h2 style="color: #00f2fe; margin: 0; font-size: 24px; font-weight: bold; font-family: monospace;">K{devs} Coding Club</h2>
            <p style="color: #8b949e; font-size: 13px; margin: 5px 0 0 0;">School of Computer Application, KIIT</p>
          </div>
          
          <div style="border-top: 1px solid #21262d; padding-top: 20px; line-height: 1.6; color: #c9d1d9;">
            <p style="font-size: 15px;">Dear <strong>${p.name}</strong>,</p>
            <p style="font-size: 15px;">Congratulations on completing the quiz for the workshop: <strong>${quiz.title}</strong>!</p>
            
            <div style="background: rgba(0, 242, 254, 0.05); border: 1px solid #21262d; border-radius: 8px; padding: 20px; margin: 25px 0;">
              <h4 style="margin: 0 0 15px 0; color: #00f2fe; font-size: 16px; text-align: center; border-bottom: 1px solid #21262d; padding-bottom: 10px;">📊 Your Quiz Performance Report:</h4>
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #8b949e;">Score Obtained:</td>
                  <td style="padding: 6px 0; text-align: right; font-weight: bold; color: #00f2fe;">${p.score} / ${p.totalQuestions} marks</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #8b949e;">Percentage:</td>
                  <td style="padding: 6px 0; text-align: right; font-weight: bold; color: #00f2fe;">${p.percentage}%</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #8b949e;">Result Status:</td>
                  <td style="padding: 6px 0; text-align: right; font-weight: bold; color: ${p.passed ? '#4ade80' : '#f87171'};">
                    ${p.passed ? 'PASSED 🥇' : 'COMPLETED'}
                  </td>
                </tr>
              </table>
            </div>

            ${p.passed ? `
              <p style="font-size: 14px; text-align: center; margin-bottom: 15px; color: #8b949e;">Your verified certificate has been generated successfully. You can download it directly by clicking the button below:</p>
              <div style="text-align: center; margin: 25px 0;">
                <a href="${certUrl}" style="background-color: #00f2fe; color: #000000; padding: 12px 28px; text-decoration: none; font-weight: bold; border-radius: 8px; font-size: 15px; display: inline-block; box-shadow: 0 4px 15px rgba(0, 242, 254, 0.3);">🎓 Download Your Certificate</a>
              </div>
              <p style="font-size: 12px; color: #8b949e; text-align: center; margin-top: 5px;">Or copy-paste this link in your browser: <br /><a href="${certUrl}" style="color: #58a6ff; text-decoration: underline;">${certUrl}</a></p>
            ` : `
              <p style="font-size: 14px; color: #8b949e; text-align: center;">Keep learning and practicing! We hope to see you in our future events.</p>
            `}

            <p style="font-size: 14px; margin-top: 30px;">Best regards,<br /><strong style="color: #00f2fe;">K{devs} Team</strong></p>
          </div>

          <div style="border-top: 1px solid #21262d; margin-top: 30px; padding-top: 15px; text-align: center;">
            <p style="font-size: 11px; color: #8b949e; margin: 0;">This email is sent to participants who completed the quiz.</p>
          </div>
        </div>
      `;
    };

    if (mode === 'dry-run') {
      console.log('\n--- 🛡️ DRY-RUN MODE ACTIVE ---');
      const sample = participants[0];
      const emailSubject = `Quiz Results & Certificate: "${quiz.title}"`;
      console.log('Subject:', emailSubject);
      console.log('Sample dynamic template preview for:', sample.name);
      
      if (testEmail) {
        console.log(`\n🧪 Sending sample test email to: "${testEmail}"...`);
        await transporter.sendMail({
          from: fromEmail,
          to: testEmail,
          subject: `[TEST RUN] ${emailSubject}`,
          html: getHtmlContent(sample),
        });
        console.log('✅ Test email sent successfully! Please check your inbox.');
      } else {
        console.log('💡 Tip: Provide --testEmail=your-email@domain.com to send a live sample.');
      }
    } else if (mode === 'send') {
      console.log(`\n🚀 Broadcasting quiz results to ${participants.length} participants...`);
      const emailSubject = `Your Quiz Results & Certificate: "${quiz.title}"`;
      
      let successCount = 0;
      let failCount = 0;

      for (let i = 0; i < participants.length; i++) {
        const p = participants[i];
        if (!p.email) {
          console.log(`⚠️ Skipping [${i + 1}/${participants.length}] ${p.name} - No email address found.`);
          continue;
        }
        try {
          console.log(`📨 [${i + 1}/${participants.length}] Sending to ${p.email} (${p.name})...`);
          await transporter.sendMail({
            from: fromEmail,
            to: p.email,
            subject: emailSubject,
            html: getHtmlContent(p),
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
