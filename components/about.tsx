'use client';

export function About() {
  const cards = [
    { icon: 'fas fa-laptop-code', title: 'Technical Workshops', desc: 'Regular hands-on sessions on modern tech stacks, algorithmic thinking, data structures, and system design. Learn past the tutorials.' },
    { icon: 'fas fa-trophy', title: 'Collaborative Sprints', desc: 'Participate in agile team environments and hackathons. Enclose your ideas in brackets and compile them into reality with fellow members.' },
    { icon: 'fas fa-network-wired', title: 'Networking Opportunities', desc: 'Connect with peers, alumni, and industry professionals. Build a network that supports your transition from student to software engineer.' },
    { icon: 'fas fa-project-diagram', title: 'Real-world Projects', desc: 'Transition from consumers to active contributors. We partner to build digital solutions that address actual community needs.' },
    { icon: 'fas fa-bug', title: 'Peer Debugging', desc: 'Foster a culture where no one codes in isolation. Whether tracing a logic error or optimizing a query, our community is your stack-trace.' },
    { icon: 'fas fa-user-secret', title: 'Cybersecurity & Beyond', desc: 'Expand your horizons beyond standard dev. Explore ethical hacking, defend against SQL injections, and understand brute-force mitigation.' }
  ];

  return (
    <section id="about" className="about">
      <div className="container">
        <h2 className="section-title">About <span>K{'{devs}'}</span></h2>
        <p className="section-subtitle">Empowering the next generation of developers, innovators, and tech leaders</p>

        <div className="about-cards">
          {cards.map((c, i) => (
            <div key={i} className="about-card">
              <div className="card-icon"><i className={c.icon}></i></div>
              <h3>{c.title}</h3>
              <p>{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
