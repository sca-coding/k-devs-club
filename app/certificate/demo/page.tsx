'use client';

import { useEffect, useState } from 'react';
import { Download, Linkedin, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';

const getFontSize = (text: string, isPrint = false) => {
  const len = text ? text.length : 0;
  if (isPrint) {
    const baseSize = len <= 15 ? 24 : len <= 25 ? 20 : len <= 35 ? 17 : 13.5;
    return `${baseSize}px`;
  }
  const baseSize = len <= 15 ? 15 : len <= 25 ? 12 : len <= 35 ? 10 : 8.5;
  return `clamp(${Math.round(baseSize * 0.6)}px, ${baseSize * 0.15}vw, ${baseSize}px)`;
};

import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function DemoCertificatePage() {
  const [workshopTitle, setWorkshopTitle] = useState('AI / ML WORKSHOP WITH CLOUD COMPUTING');
  const cert = {
    id: 'demo_sumit_12345',
    userName: 'Sumit Kumar',
    submittedAt: new Date().toISOString(),
  };

  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    setShareUrl(`${window.location.origin}/certificate/${cert.id}`);

    async function fetchLatestWorkshop() {
      try {
        const q = query(collection(db, 'workshops'), orderBy('createdAt', 'desc'), limit(1));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const latestWs = querySnapshot.docs[0].data();
          if (latestWs && latestWs.title) {
            setWorkshopTitle(latestWs.title);
          }
        }
      } catch (err) {
        console.error('Error fetching latest workshop:', err);
      }
    }
    fetchLatestWorkshop();
  }, []);

  const downloadCertificate = () => {
    const element = document.getElementById('certificate-print-template');
    if (!element) return;

    const loadScript = () => {
      return new Promise<void>((resolve) => {
        if ((window as any).html2canvas) {
          resolve();
          return;
        }
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
        script.onload = () => resolve();
        document.body.appendChild(script);
      });
    };

    toast.info('Generating PNG Certificate...');
    loadScript().then(() => {
      element.style.display = 'block';

      // Delay capture by 500ms to let the browser fully render the background image
      setTimeout(() => {
        (window as any).html2canvas(element, { useCORS: true, scale: 2 }).then((canvas: HTMLCanvasElement) => {
          const link = document.createElement('a');
          link.download = `Sumit_Certificate_Demo.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
          element.style.display = 'none';
          toast.success('Certificate downloaded as PNG! 🎓');
        });
      }, 500);
    });
  };

  const shareOnLinkedIn = () => {
    const shareUrl = `${window.location.origin}/certificate/demo`;
    const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
    window.open(linkedinUrl, '_blank', 'width=600,height=600');
  };

  return (
    <div className="min-h-screen bg-main flex flex-col items-center justify-center p-4 py-12 md:p-8">
      <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,500&display=swap" rel="stylesheet" />

      <div className="max-w-4xl w-full flex flex-col items-center gap-6">
        <div className="flex flex-col md:flex-row justify-between w-full items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500/10 rounded-full flex items-center justify-center border border-green-500/30">
              <CheckCircle2 className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white flex items-center gap-2">
                Demo Verified Certificate
              </h1>
              <p className="text-xs text-muted-custom">
                Issued by K{'{devs}'} Coding Club • {new Date(cert.submittedAt).toLocaleDateString()}
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={shareOnLinkedIn}
              className="py-2.5 px-4 bg-[#0a66c2] hover:bg-[#0a66c2]/90 text-white font-bold rounded-xl flex items-center gap-2 text-sm transition-all"
            >
              <Linkedin className="w-4 h-4" /> Share on LinkedIn
            </button>
            <button
              onClick={downloadCertificate}
              className="py-2.5 px-4 bg-gradient-to-r from-[#00f2fe] to-[#4facfe] text-black font-bold rounded-xl flex items-center gap-2 text-sm hover:scale-102 transition-transform"
            >
              <Download className="w-4 h-4" /> Save pic
            </button>
          </div>
        </div>

        {/* Certificate Landscape Preview Container */}
        <div className="w-full bg-slate-900/40 border border-slate-800 rounded-2xl flex justify-center p-2">
          <div
            id="certificate-preview-container"
            className="relative shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-500 w-full"
            style={{
              maxWidth: '1000px',
              aspectRatio: '1024/724',
              backgroundImage: "url('/certificate_bg.png?v=2')",
              backgroundSize: '100% 100%',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          >
            {/* Dynamic Participant Name */}
            <div
              className="absolute left-0 right-0 text-center"
              style={{
                top: '48.5%',
                transform: 'translateY(-50%)',
                padding: '0 80px',
              }}
            >
              <span
                className="font-bold text-[#e5c158]"
                style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: '44px',
                  letterSpacing: '1.5px',
                  textShadow: '1px 1px 2px rgba(0,0,0,0.6)'
                }}
              >
                {cert.userName}
              </span>
            </div>

            {/* Dynamic Workshop Title */}
            <div
              className="absolute text-center"
              style={{
                top: '58.5%',
                left: '37%',
                width: '26%',
                transform: 'translateY(-50%)',
              }}
            >
              <span
                className="font-semibold text-white block"
                style={{
                  fontFamily: "'Cinzel', serif",
                  fontSize: getFontSize(workshopTitle),
                  letterSpacing: '0.3px',
                  textShadow: '1px 1px 2px rgba(0,0,0,0.5)'
                }}
                title={workshopTitle}
              >
                {workshopTitle}
              </span>
            </div>

            {/* Dynamic Verification QR Code (Centered below Dean signature) */}
            <div
              className="absolute bg-white p-0.5 rounded shadow-sm border border-slate-200"
              style={{
                bottom: '3.5%',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '6.5%',
                height: '9.2%',
                minWidth: '42px',
                minHeight: '42px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {shareUrl && (
                <QRCodeSVG
                  value={shareUrl}
                  size={40}
                  style={{ width: '100%', height: '100%' }}
                  level="H"
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hidden Certificate Print Template */}
      <div id="certificate-print-template" style={{ display: 'none' }}>
        <div
          style={{
            width: '1000px',
            height: '707px',
            margin: 0,
            padding: 0,
            backgroundImage: "url('/certificate_bg.png?v=2')",
            backgroundSize: '100% 100%',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            position: 'relative',
            color: '#ffffff',
            boxSizing: 'border-box',
          }}
        >
          {/* Dynamic Participant Name */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              textAlign: 'center',
              top: '48.5%',
              transform: 'translateY(-50%)',
              padding: '0 80px',
            }}
          >
            <span
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: '44px',
                fontWeight: 'bold',
                color: '#e5c158',
                textShadow: '1px 1px 2px rgba(0,0,0,0.6)'
              }}
            >
              {cert.userName}
            </span>
          </div>

          {/* Dynamic Workshop Title */}
          <div
            style={{
              position: 'absolute',
              textAlign: 'center',
              top: '58.5%',
              left: '37%',
              width: '26%',
              transform: 'translateY(-50%)',
            }}
          >
            <span
              style={{
                fontFamily: "'Cinzel', serif",
                fontSize: getFontSize(workshopTitle, true),
                fontWeight: 'bold',
                color: '#ffffff',
                textShadow: '1px 1px 2px rgba(0,0,0,0.5)',
              }}
            >
              {workshopTitle}
            </span>
          </div>

          {/* Dynamic Verification QR Code (Centered below Dean signature) */}
          <div
            style={{
              position: 'absolute',
              bottom: '3.5%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '65px',
              height: '65px',
              backgroundColor: '#ffffff',
              padding: '4px',
              borderRadius: '8px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {shareUrl && (
              <QRCodeSVG
                value={shareUrl}
                size={57}
                level="H"
                bgColor="#ffffff"
                fgColor="#000000"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
