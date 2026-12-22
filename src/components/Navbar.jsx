import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV_LINKS } from '../data/content';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <header className={`navbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="container navbar-inner">
          <a href="#top" className="brand brand-logo-link" aria-label="NeuroPixelPeak home">
            <picture>
              <source srcSet="/images/neuropixelpeak-logo-crop.avif" type="image/avif" />
              <source srcSet="/images/neuropixelpeak-logo-crop.webp" type="image/webp" />
              <img
                src="/images/neuropixelpeak-logo-crop.webp"
                alt="NeuroPixelPeak"
                width={926}
                height={746}
                loading="eager"
                decoding="async"
                className="nav-brand-logo"
              />
            </picture>
          </a>

          <nav aria-label="Primary navigation">
            <ul className="nav-links">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
              <li>
                <a href="#contact" className="nav-cta">
                  Contact
                </a>
              </li>
            </ul>
          </nav>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Open navigation menu"
            onClick={() => setOpen(true)}
          >
            <Menu size={18} />
          </button>
        </div>
        <div className="nav-scroll-progress" aria-hidden="true" />
      </header>

      {open && (
        <div className="mobile-drawer" role="dialog" aria-modal="true" aria-label="Mobile menu">
          <button
            type="button"
            className="mobile-menu-btn"
            style={{ position: 'absolute', top: '1.2rem', right: '5vw', display: 'inline-flex' }}
            aria-label="Close navigation menu"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </a>
          ))}
          <a href="#contact" onClick={() => setOpen(false)} style={{ color: 'var(--accent-teal)' }}>
            Contact
          </a>
        </div>
      )}
    </>
  );
}
