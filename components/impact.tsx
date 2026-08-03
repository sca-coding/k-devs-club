'use client';

export function Impact() {
  const cards = [
    { emoji: '🚀', title: 'Hackathons', desc: 'We will organize innovative hackathons to encourage creativity and teamwork.' },
    { emoji: '🎯', title: 'Workshops', desc: 'We will conduct hands-on workshops focused on practical learning.' },
    { emoji: '💡', title: 'Projects', desc: 'We will build real-world projects to gain industry-level experience.' }
  ];

  return (
    <section id="impact" className="impact">
      <div className="container">
        <h2 className="section-title">Real-World <span>Impact</span></h2>
        <p className="section-subtitle">Enclosing our ideas in brackets and compiling them into reality.</p>

        <div className="impact-cards">
          {cards.map((c, i) => (
            <div key={i} className="impact-card">
              <div className="emoji-icon">{c.emoji}</div>
              <h3>{c.title}</h3>
              <p>{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
