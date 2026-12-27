import { useEffect, useState } from 'react';
import { Images } from 'lucide-react';
import monoFrameLogo from '../assets/monoframe-logo.png';
import type { AppScreen } from '../types';

interface HeaderProps {
  screen: AppScreen;
  galleryCount: number;
  onGoHome: () => void;
  onOpenGallery: () => void;
}

export function Header({ screen, galleryCount, onGoHome, onOpenGallery }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isSolid = screen !== 'home' || scrolled;

  return (
    <header className={`site-header${isSolid ? ' solid' : ''}`}>
      <button
        type="button"
        className="brand-btn"
        onClick={onGoHome}
        aria-label="MonoFrame — kembali ke beranda"
      >
        <img
          src={monoFrameLogo}
          alt=""
          className="brand-mark"
          width={32}
          height={32}
          aria-hidden="true"
        />
        <span>MonoFrame</span>
      </button>

      <nav className="header-actions" aria-label="Navigasi utama">
        <button
          type="button"
          className="header-link"
          onClick={onOpenGallery}
          aria-current={screen === 'gallery' ? 'page' : undefined}
        >
          <Images size={18} strokeWidth={2} aria-hidden="true" />
          <span>Galeri</span>
          {galleryCount > 0 && <span className="header-badge">{galleryCount}</span>}
        </button>
      </nav>
    </header>
  );
}
