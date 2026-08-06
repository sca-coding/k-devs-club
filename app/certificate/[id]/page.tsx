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
  const baseSize = len <= 15 ? 16 : len <= 25 ? 13 : len <= 35 ? 11 : 9.5;
  if (isPrint) return `${baseSize}px`;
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
        if ((window as any).html2pdf) {
          resolve();
          return;
        }
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
        script.onload = () => resolve();
        document.body.appendChild(script);
      });
    };

    toast.info('Generating PDF Certificate...');
    loadScript().then(() => {
      const opt = {
        margin: 0,
        filename: `${cert.userName.replace(/\s+/g, '_')}_Certificate.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'in', format: 'a4', orientation: 'landscape' }
      };
      
      element.style.display = 'block';
      (window as any).html2pdf()
        .from(element)
        .set(opt)
        .save()
        .then(() => {
          element.style.display = 'none';
          toast.success('Certificate downloaded! 🎓');
        });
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
      <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,500&display=swap" rel="stylesheet" />

      <div className="max-w-4xl w-full flex flex-col items-center gap-6">
        <div className="flex flex-col md:flex-row justify-between w-full items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500/10 rounded-full flex items-center justify-center border border-green-500/30">
              <CheckCircle2 className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white flex items-center gap-2">
                Verified Certificate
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
              <Download className="w-4 h-4" /> Save PDF
            </button>
          </div>
        </div>

        {/* Certificate Landscape Preview Container */}
        <div className="w-full bg-slate-900/40 border border-slate-800 rounded-2xl flex justify-center p-2">
          <div
            id="certificate-preview-container"
            className="relative shadow-2xl overflow-hidden w-full"
            style={{
              maxWidth: '1000px',
              aspectRatio: '1024/724',
              backgroundImage: "url('/certificate_bg.png')",
              backgroundSize: '100% 100%',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          >
            {/* Dynamic Participant Name */}
            <div
              className="absolute left-0 right-0 text-center"
              style={{
                top: '51%',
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
                top: '59.8%',
                left: '36.2%',
                width: '28.2%',
                transform: 'translateY(-50%)',
              }}
            >
              <span 
                className="font-semibold text-white block truncate" 
                style={{ 
                  fontFamily: "'Cinzel', serif", 
                  fontSize: getFontSize(cert.workshopTitle),
                  letterSpacing: '0.3px',
                  textShadow: '1px 1px 2px rgba(0,0,0,0.5)'
                }}
                title={cert.workshopTitle}
              >
                {cert.workshopTitle}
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

      {/* Hidden Certificate Print Template (Guarantees clean high-resolution rendering) */}
      <div id="certificate-print-template" style={{ display: 'none' }}>
        <div 
          style={{
            width: '1000px',
            height: '707px',
            backgroundImage: "url('/certificate_bg.png')",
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
              top: '51%',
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
              top: '59.8%',
              left: '36.2%',
              width: '28.2%',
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
                display: 'block',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {cert.workshopTitle}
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
