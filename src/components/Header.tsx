import { useState } from 'react';
import { Layers, Menu, X } from 'lucide-react';

interface HeaderProps {
  onNavigate: (sectionId: string) => void;
}

const NAV_LINKS = [
  { id: 'top', label: 'Home' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'about', label: 'About' },
];

export function Header({ onNavigate }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    event.preventDefault();
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <header className="w-full bg-surface/85 backdrop-blur-md border-b border-outline">
      <div className="container-max mx-auto px-6 h-16 md:h-20 flex items-center justify-between gap-4 md:gap-6">
        <a
          href="#top"
          onClick={(e) => handleNavClick(e, 'top')}
          className="group inline-flex items-center gap-2 text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
        >
          <span className="w-9 h-9 rounded-button bg-primary text-on-primary inline-flex items-center justify-center shrink-0 transition-transform duration-200 ease-out group-hover:-rotate-6 group-hover:scale-105">
            <Layers className="icon-layers-float w-5 h-5" aria-hidden="true" />
          </span>
          <span className="text-[18px] leading-[26px] font-semibold text-on-surface">
            Background Remover
          </span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => handleNavClick(e, link.id)}
              className={`nav-link-underline text-[16px] leading-[24px] font-semibold whitespace-nowrap transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm ${
                link.id === 'top'
                  ? 'text-primary nav-link-active'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          className="md:hidden inline-flex items-center justify-center w-12 h-12 rounded-button bg-surface border border-outline text-on-surface transition-all duration-150 ease-out hover:bg-primary-tint hover:border-primary active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {menuOpen ? (
            <X className="w-5 h-5 transition-transform duration-200 rotate-90" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="animate-mobile-menu md:hidden px-6 pb-4 pt-2 border-t border-outline flex flex-col gap-1 bg-surface/95 backdrop-blur-md"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => handleNavClick(e, link.id)}
              className={`min-h-12 flex items-center text-[16px] leading-[24px] font-semibold rounded-button px-2 transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                link.id === 'top'
                  ? 'text-primary'
                  : 'text-on-surface-variant hover:text-primary hover:bg-background'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
