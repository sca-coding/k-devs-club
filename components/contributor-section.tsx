'use client';

import { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Contributor } from '@/lib/types';
import { Github, Linkedin, Twitter, Instagram, Globe } from 'lucide-react';

export function ContributorSection() {
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const q = query(collection(db, 'contributors'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const list: Contributor[] = [];
        querySnapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as Contributor);
        });
        setContributors(list);
      } catch (error) {
        console.error('Error fetching contributors:', error);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <section id="contributors" className="container mx-auto px-6 py-20 max-w-6xl">
      <h2 className="section-title">
        Our <span className="accent-text">Contributors</span>
      </h2>
      <p className="section-subtitle">The people who built this platform, one bracket at a time.</p>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-card h-64 animate-pulse" />
          ))}
        </div>
      ) : contributors.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-muted-custom">Contributors will be listed here soon.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {contributors.map((c) => (
            <div key={c.id} className="glass-card p-6 text-center group">
              <div className="w-24 h-24 rounded-full overflow-hidden mx-auto mb-4 ring-2 ring-[#00f2fe]/20 group-hover:ring-[#00f2fe]/40 transition-all">
                {c.picUrl ? (
                  <img src={c.picUrl} alt={c.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#00f2fe]/30 to-[#4facfe]/20 flex items-center justify-center text-2xl font-bold accent-text">
                    {c.name.charAt(0)}
                  </div>
                )}
              </div>
              <h3 className="font-semibold text-lg mb-1">{c.name}</h3>
              <p className="text-muted-custom text-sm mb-4">{c.designation}</p>
              <div className="flex justify-center gap-3">
                {c.socialLinks?.github && (
                  <a href={c.socialLinks.github} target="_blank" rel="noopener noreferrer" className="text-muted-custom hover:accent-text transition-colors">
                    <Github className="w-5 h-5" />
                  </a>
                )}
                {c.socialLinks?.linkedin && (
                  <a href={c.socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="text-muted-custom hover:accent-text transition-colors">
                    <Linkedin className="w-5 h-5" />
                  </a>
                )}
                {c.socialLinks?.twitter && (
                  <a href={c.socialLinks.twitter} target="_blank" rel="noopener noreferrer" className="text-muted-custom hover:accent-text transition-colors">
                    <Twitter className="w-5 h-5" />
                  </a>
                )}
                {c.socialLinks?.instagram && (
                  <a href={c.socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="text-muted-custom hover:accent-text transition-colors">
                    <Instagram className="w-5 h-5" />
                  </a>
                )}
                {c.socialLinks?.website && (
                  <a href={c.socialLinks.website} target="_blank" rel="noopener noreferrer" className="text-muted-custom hover:accent-text transition-colors">
                    <Globe className="w-5 h-5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
