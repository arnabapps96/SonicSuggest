'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Music, Radio, ExternalLink, Play, Pause, RefreshCw, Sparkles, Info, X, Briefcase, GraduationCap, Heart } from 'lucide-react';
import Image from 'next/image';

interface Track {
  id: string;
  name: string;
  artist: string;
  album?: string;
  image: string;
  url: string;
  uri?: string;
  preview?: string;
  matchScore?: number;
  genre?: string;
  popularity?: number;
  aiGenre?: string;
  aiSubGenre?: string;
}

export default function Home() {
  const [inputUrl, setInputUrl] = useState('');
  const [recommendations, setRecommendations] = useState<Track[]>([]);
  const [seedTrack, setSeedTrack] = useState<Track | null>(null);
  const [loading, setLoading] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [currentPlayback, setCurrentPlayback] = useState<Track | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAboutOpen, setIsAboutOpen] = useState(false);

  const fetchRecommendations = useCallback(async (trackId: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/recommendations?trackId=${encodeURIComponent(trackId)}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setRecommendations(data.recommendations);
      setSeedTrack(data.seedTrack);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const checkPlayback = useCallback(async () => {
    try {
      const res = await fetch('/api/playback');
      const data = await res.json();
      if (data.track) {
        setCurrentPlayback(data.track);
        if (isLiveMode && (!seedTrack || seedTrack.id !== data.track.id)) {
          fetchRecommendations(data.track.id);
        }
      } else {
        setCurrentPlayback(null);
      }
    } catch (err) {
      console.error('Failed to check playback', err);
    }
  }, [isLiveMode, seedTrack, fetchRecommendations]);

  useEffect(() => {
    checkPlayback();
    const interval = setInterval(checkPlayback, 10000); // Check every 10s
    return () => clearInterval(interval);
  }, [checkPlayback]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputUrl) {
      fetchRecommendations(inputUrl);
    }
  };

  return (
    <main className="container">
      <motion.header 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ textAlign: 'center', marginBottom: '4rem' }}
      >
        <div style={{ position: 'absolute', top: '2rem', right: '2rem' }}>
          <button className="secondary" style={{ padding: '0.5rem 1rem', borderRadius: '999px', fontSize: '0.875rem' }} onClick={() => setIsAboutOpen(true)}>
            <Info size={16} /> About Developer
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <Sparkles size={32} color="var(--primary)" />
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, letterSpacing: '-0.025em' }}>
            Sonic<span style={{ color: 'var(--primary)' }}>Suggest</span>
          </h1>
        </div>
        <p style={{ color: 'var(--muted-foreground)', fontSize: '1.125rem', maxWidth: '600px', margin: '0 auto' }}>
          Discover your next favorite song. Paste a Spotify link or let us read what you're listening to right now.
        </p>
      </motion.header>

      <section style={{ marginBottom: '4rem' }}>
        <form onSubmit={handleSearch} className="input-group">
          <input 
            type="text" 
            placeholder="Paste Spotify track link..." 
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
          />
          <button type="submit" disabled={loading}>
            {loading ? <RefreshCw className="animate-spin" size={20} /> : <Search size={20} />}
            Search
          </button>
        </form>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1.5rem' }}>
          <button 
            className={`secondary ${isLiveMode ? 'active' : ''}`}
            onClick={() => setIsLiveMode(!isLiveMode)}
            style={{ 
              borderColor: isLiveMode ? 'var(--primary)' : 'var(--border)',
              color: isLiveMode ? 'var(--primary)' : 'inherit'
            }}
          >
            <Radio size={20} />
            {isLiveMode ? 'Live Mode Active' : 'Enable Live Mode'}
          </button>
        </div>
      </section>

      <AnimatePresence>
        {currentPlayback && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="glass"
            style={{ 
              maxWidth: '600px', 
              margin: '0 auto 4rem', 
              padding: '1.5rem', 
              borderRadius: 'var(--radius)',
              display: 'flex',
              alignItems: 'center',
              gap: '1.5rem'
            }}
          >
            <div style={{ position: 'relative', width: '80px', height: '80px', borderRadius: '8px', overflow: 'hidden' }}>
              <Image src={currentPlayback.image} alt={currentPlayback.name} fill style={{ objectFit: 'cover' }} />
            </div>
            <div style={{ flex: 1 }}>
              <div className="badge active" style={{ marginBottom: '0.5rem', display: 'inline-block' }}>CURRENTLY PLAYING</div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{currentPlayback.name}</h3>
              <p style={{ color: 'var(--muted-foreground)' }}>{currentPlayback.artist}</p>
            </div>
            <div className="animate-pulse">
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--primary)' }}></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div style={{ textAlign: 'center', color: '#ef4444', marginBottom: '2rem' }}>
          {error}
        </div>
      )}

      {seedTrack && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass seed-card"
        >
          {/* Decorative background glow */}
          <div style={{ 
            position: 'absolute', 
            top: '-50%', 
            left: '-20%', 
            width: '100%', 
            height: '200%', 
            background: 'radial-gradient(circle, rgba(16, 185, 129, 0.1) 0%, transparent 70%)',
            pointerEvents: 'none'
          }} />

          <div className="seed-image-container">
            <Image src={seedTrack.image} alt={seedTrack.name} fill style={{ objectFit: 'cover' }} />
          </div>

          <div style={{ flex: 1, position: 'relative', zIndex: 1 }}>
            <div className="badge-group">
              <span className="badge active">SEED TRACK</span>
              {seedTrack.aiGenre ? (
                <>
                  <span className="badge active">{seedTrack.aiGenre.toUpperCase()}</span>
                  {seedTrack.aiSubGenre && (
                    <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)' }}>
                      {seedTrack.aiSubGenre.toUpperCase()}
                    </span>
                  )}
                </>
              ) : seedTrack.genre && seedTrack.genre !== 'Unknown Genre' && (
                <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--primary)', border: '1px solid var(--primary)' }}>
                  {seedTrack.genre.toUpperCase()}
                </span>
              )}
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.25rem', letterSpacing: '-0.025em' }}>{seedTrack.name}</h2>
            <p style={{ fontSize: '1.25rem', color: 'var(--muted-foreground)', marginBottom: '1.5rem' }}>{seedTrack.artist}</p>
            
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'inherit' }}>
              <button onClick={() => {
                if (seedTrack.uri) {
                  window.location.href = seedTrack.uri;
                } else {
                  window.open(seedTrack.url, '_blank');
                }
              }} style={{ width: '100%', maxWidth: '240px' }}>
                <Play size={18} /> Open in Spotify
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {seedTrack && recommendations.length > 0 && (
        <div style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={24} color="var(--primary)" />
            Top Recommendations
          </h2>
          <div className="grid">
            {recommendations.map((track, idx) => (
              <motion.div 
                key={track.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="glass glass-hover"
                style={{ padding: '1.25rem', borderRadius: 'var(--radius)', position: 'relative' }}
              >
                <div style={{ position: 'relative', width: '100%', aspectRatio: '1/1', borderRadius: '8px', overflow: 'hidden', marginBottom: '1rem' }}>
                  <Image src={track.image} alt={track.name} fill style={{ objectFit: 'cover' }} />
                  {track.matchScore && (
                    <div style={{ 
                      position: 'absolute', 
                      top: '10px', 
                      left: '10px', 
                      padding: '0.25rem 0.6rem', 
                      background: 'rgba(16, 185, 129, 0.9)', 
                      color: 'white',
                      borderRadius: '999px',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      backdropFilter: 'blur(4px)',
                      border: '1px solid rgba(255,255,255,0.2)'
                    }}>
                      {track.matchScore}% MATCH
                    </div>
                  )}
                  <a 
                    href={track.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ 
                      position: 'absolute', 
                      top: '10px', 
                      right: '10px', 
                      padding: '0.5rem', 
                      background: 'rgba(0,0,0,0.5)', 
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <ExternalLink size={16} />
                  </a>
                </div>
                <h4 style={{ fontWeight: 700, marginBottom: '0.25rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {track.name}
                </h4>
                <p style={{ color: 'var(--muted-foreground)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                  {track.artist}
                </p>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="secondary" style={{ flex: 1, padding: '0.5rem', fontSize: '0.875rem' }} onClick={() => {
                    if (track.uri) {
                      window.location.href = track.uri;
                    } else {
                      window.open(track.url, '_blank');
                    }
                  }}>
                    <Play size={16} /> Play
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {seedTrack && recommendations.length === 0 && !loading && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{ textAlign: 'center', padding: '4rem 2rem', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius)', border: '1px dashed var(--border)' }}
        >
          <Music size={48} style={{ margin: '0 auto 1.5rem', opacity: 0.5 }} />
          <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>No recommendations found</h3>
          <p style={{ color: 'var(--muted-foreground)', maxWidth: '400px', margin: '0 auto' }}>
            We couldn't find any similar tracks for this one. Try searching for a different song or artist.
          </p>
        </motion.div>
      )}

      <AnimatePresence>
        {isAboutOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={() => setIsAboutOpen(false)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="modal-content glass"
              onClick={(e) => e.stopPropagation()}
            >
              <button className="modal-close" onClick={() => setIsAboutOpen(false)}>
                <X size={24} />
              </button>
              
              <div style={{ padding: '2.5rem 2rem' }}>
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>Arnab Mitra</h2>
                  <p style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '1.125rem' }}>Bridging the Business-Tech Gap</p>
                  <p style={{ color: 'var(--muted-foreground)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Based in Gurugram, India</p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <Briefcase size={24} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '0.25rem' }} />
                    <div>
                      <h4 style={{ fontWeight: 700, fontSize: '1.125rem', marginBottom: '0.25rem' }}>Professional Journey</h4>
                      <p style={{ color: 'var(--muted-foreground)', fontSize: '0.95rem', lineHeight: 1.5 }}>
                        Currently driving strategic initiatives at <strong>Lemon Tree Hotels</strong>. Previously, navigated complex challenges as a Management Consultant at <strong>BCG</strong> and started the journey as a Quant Researcher at <strong>JP Morgan</strong>.
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <GraduationCap size={24} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '0.25rem' }} />
                    <div>
                      <h4 style={{ fontWeight: 700, fontSize: '1.125rem', marginBottom: '0.25rem' }}>Education</h4>
                      <p style={{ color: 'var(--muted-foreground)', fontSize: '0.95rem', lineHeight: 1.5 }}>
                        Proud alumnus of <strong>BITS Pilani</strong> and <strong>IIM Bangalore</strong>.
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <Sparkles size={24} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '0.25rem' }} />
                    <div>
                      <h4 style={{ fontWeight: 700, fontSize: '1.125rem', marginBottom: '0.25rem' }}>Why this app?</h4>
                      <p style={{ color: 'var(--muted-foreground)', fontSize: '0.95rem', lineHeight: 1.5 }}>
                        Built as a passion project to explore the intersection of modern web tech (Next.js, Vercel), AI (Gemini), and a deep love for music. It's a testament to staying sharp and building cool things.
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <Heart size={24} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '0.25rem' }} />
                    <div>
                      <h4 style={{ fontWeight: 700, fontSize: '1.125rem', marginBottom: '0.25rem' }}>Off the Clock</h4>
                      <p style={{ color: 'var(--muted-foreground)', fontSize: '0.95rem', lineHeight: 1.5 }}>
                        When not optimizing business models or writing code, you'll find me playing Table Tennis, following football, exploring new music, or appreciating the underrated art of stand-up comedy.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </main>
  );
}
