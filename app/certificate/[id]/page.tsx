'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Download, Share2, Award, ArrowLeft, Loader2, CheckCircle2, Linkedin } from 'lucide-react';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';

interface CertificateData {
  id: string;
  userName: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  submittedAt: string;
  completed: boolean;
  workshopTitle: string;
}

const getFontSize = (text: string, isPrint = false) => {
  const len = text ? text.length : 0;
  if (isPrint) {
    const baseSize = len <= 15 ? 24 : len <= 25 ? 20 : len <= 35 ? 17 : 13.5;
    return `${baseSize}px`;
  }
  const baseSize = len <= 15 ? 15 : len <= 25 ? 12 : len <= 35 ? 10 : 8.5;
  return `clamp(${Math.round(baseSize * 0.6)}px, ${baseSize * 0.15}vw, ${baseSize}px)`;
};

export default function PublicCertificatePage() {
  const params = useParams();
  const id = params.id as string;

  const [cert, setCert] = useState<CertificateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function fetchCert() {
      try {
        const res = await fetch(`/api/certificate/${id}`);
        if (!res.ok) {
          setNotFound(true);
        } else {
          const data = await res.json();
          setCert(data);
        }
      } catch (err) {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }
    if (id) {
      fetchCert();
    }
  }, [id]);

  const downloadCertificate = () => {
    if (!cert) return;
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
          link.download = `${cert.userName.replace(/\s+/g, '_')}_Certificate.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
          element.style.display = 'none';
          toast.success('Certificate downloaded as PNG! 🎓');
        });
      }, 500);
    });
  };

  const shareOnLinkedIn = () => {
    if (!cert) return;
    const shareUrl = `${window.location.origin}/certificate/${cert.id}`;

    // Official LinkedIn share URL
    const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
    window.open(linkedinUrl, '_blank', 'width=600,height=600');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-main flex items-center justify-center">
        <div className="text-center p-8">
          <Loader2 className="w-10 h-10 animate-spin text-[#00f2fe] mx-auto mb-4" />
          <p className="text-muted-custom">Loading certificate details...</p>
        </div>
      </div>
    );
  }

  if (notFound || !cert) {
    return (
      <div className="min-h-screen bg-main flex items-center justify-center p-4">
        <div className="glass-card max-w-md w-full p-8 text-center border border-red-500/20">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/20">
            <Award className="w-8 h-8 text-red-500" />
          </div>
          <h1 className="text-xl font-bold mb-2">Certificate Not Found</h1>
          <p className="text-muted-custom text-sm mb-6">
            The certificate ID is invalid or has not been issued yet. Please ensure the URL is correct.
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[#00f2fe] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Go to Homepage
          </a>
        </div>
      </div>
    );
  }

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/certificate/${cert.id}` : '';

  return (
    <div className="min-h-screen bg-main flex flex-col items-center justify-center p-4 py-12 md:p-8">
      {/* Google fonts for certificate decoration */}
      <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Great+Vibes&display=swap" rel="stylesheet" />

      <div className="max-w-md w-full">
        <div className="glass-card p-8 text-center border border-white/10 flex flex-col items-center shadow-2xl">
          <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mb-4 border border-green-500/20">
            <CheckCircle2 className="w-8 h-8 text-green-400" />
          </div>
          <h1 className="text-xl font-bold mb-1">Certificate Verified</h1>
          <p className="text-xs text-muted-custom mb-3">
            Issued by K{'{devs}'} Coding Club
          </p>
          <div className="w-full bg-white/5 border border-white/5 p-4 rounded-xl mb-6 text-sm text-left space-y-2">
            <div><span className="text-muted-custom">Name:</span> <strong className="text-white block font-semibold">{cert.userName}</strong></div>
            <div><span className="text-muted-custom">Event:</span> <strong className="text-white block font-semibold">{cert.workshopTitle}</strong></div>
            <div><span className="text-muted-custom">Verification ID:</span> <code className="text-[#00f2fe] block font-mono text-xs select-all mt-0.5">{cert.id}</code></div>
          </div>
          <div className="flex flex-col gap-3 w-full">
            <button
              onClick={downloadCertificate}
              className="py-3 px-4 bg-gradient-to-r from-[#00f2fe] to-[#4facfe] text-black font-bold rounded-xl flex items-center justify-center gap-2 text-sm hover:scale-102 transition-transform w-full"
            >
              <Download className="w-4 h-4" /> Download Certificate
            </button>
            <button
              onClick={shareOnLinkedIn}
              className="py-3 px-4 bg-[#0a66c2] hover:bg-[#0a66c2]/90 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-sm transition-all w-full"
            >
              <Linkedin className="w-4 h-4" /> Share on LinkedIn
            </button>
          </div>
        </div>
      </div>

      {/* Hidden Certificate Print Template (Guarantees clean high-resolution rendering) */}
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
              top: '47.5%',
              transform: 'translateY(-50%)',
              padding: '0 80px',
            }}
          >
            <span
              style={{
                fontFamily: "'Great Vibes', cursive",
                fontSize: '56px',
                color: '#ffffff',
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
                fontSize: getFontSize(cert.workshopTitle, true),
                fontWeight: 'bold',
                color: '#ffffff',
                textShadow: '1px 1px 2px rgba(0,0,0,0.5)',
              }}
            >
              {cert.workshopTitle}
            </span>
          </div>

          {/* Dynamic Verification ID */}
          <div
            style={{
              position: 'absolute',
              textAlign: 'center',
              bottom: '8.5%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '100%',
            }}
          >
            <span style={{ fontSize: '12px', color: '#ffffff', opacity: 0.8, fontFamily: 'monospace', letterSpacing: '1px' }}>
              Verification ID: {cert.id}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
