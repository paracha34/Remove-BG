import { useState } from 'react';
import { Layers, Menu, Moon, Sun, X } from 'lucide-react';

interface HeaderProps {
  onNavigate: (sectionId: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const NAV_LINKS = [
  { id: 'top', label: 'Try it' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'about', label: 'About' },
];

export function Header({ onNavigate, theme, onToggleTheme }: HeaderProps) {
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
    <header className="bria-header sticky top-0 z-40 w-full">
      <div className="container-max mx-auto px-6 h-16 md:h-[72px] flex items-center justify-between gap-4 md:gap-6">
        <a
          href="#top"
          onClick={(e) => handleNavClick(e, 'top')}
          className="group inline-flex items-center gap-3 text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-full"
        >
          <span className="bria-brand-badge w-9 h-9 rounded-full text-on-primary inline-flex items-center justify-center shrink-0 transition-transform duration-200 ease-out group-hover:-rotate-6 group-hover:scale-105">
            <Layers className="icon-layers-float w-[18px] h-[18px]" aria-hidden="true" />
          </span>
          <span className="h-5 w-px bg-outline-strong hidden sm:inline-block" aria-hidden="true" />
          <span className="text-[16px] leading-[22px] tracking-[-0.015em] font-semibold text-on-surface">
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
              className={`nav-link-underline text-[14.5px] leading-[20px] font-medium whitespace-nowrap transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-sm ${
                link.id === 'top'
                  ? 'text-on-surface font-semibold nav-link-active'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
            }
            className="group inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline text-on-surface transition-all duration-200 ease-out hover:bg-surface-2 hover:border-outline-strong active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
          >
            {theme === 'light' ? (
              <Moon
                className="w-[17px] h-[17px] transition-transform duration-200 group-hover:-rotate-12"
                aria-hidden="true"
              />
            ) : (
              <Sun
                className="w-[17px] h-[17px] transition-transform duration-200 group-hover:rotate-45"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline text-on-surface transition-all duration-150 ease-out hover:bg-surface-2 hover:border-outline-strong active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
          >
            {menuOpen ? (
              <X className="w-5 h-5 transition-transform duration-200 rotate-90" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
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
              className={`min-h-11 flex items-center text-[15px] leading-[22px] font-medium rounded-button px-3 transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                link.id === 'top'
                  ? 'text-on-surface font-semibold bg-surface-2'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-2'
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
