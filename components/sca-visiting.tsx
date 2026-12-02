'use client';

export function ScaVisiting() {
  return (
    <section id="sca-visiting" className="container mx-auto px-4 sm:px-6 py-16 sm:py-20 max-w-6xl">
      <h2 className="section-title">
        SCA <span>Visiting</span>
      </h2>
      <p className="section-subtitle">
        Experience the energy, innovation, and campus life at School of Computer Applications, KIIT.
      </p>

      <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-white/15 shadow-[0_0_40px_rgba(0,242,254,0.15)] bg-black">
        <video
          autoPlay
          loop
          muted
          playsInline
          controlsList="nodownload"
          disablePictureInPicture
          className="w-full h-full object-cover"
        >
          <source src="/hero-bg.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f19]/60 via-transparent to-transparent pointer-events-none" />
      </div>
    </section>
  );
}
