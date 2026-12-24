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
      <div className="w-full max-w-[1520px] mx-auto px-4 sm:px-6 xl:px-4 h-16 md:h-[72px] flex items-center justify-between gap-4 md:gap-8">
        <div className="flex items-center gap-8 min-w-0">
          <a
            href="#top"
            onClick={(e) => handleNavClick(e, 'top')}
            className="bria-logo inline-flex items-center gap-3 text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-full shrink-0"
          >
            <span className="bria-brand-badge w-8 h-8 rounded-full text-on-primary inline-flex items-center justify-center shrink-0">
              <Layers className="bria-logo-icon relative z-10 w-4 h-4" aria-hidden="true" />
            </span>
            <span
              className="h-5 w-px bg-outline-strong hidden sm:inline-block"
              aria-hidden="true"
            />
            <span className="bria-logo-text text-[15px] leading-[22px] tracking-[-0.015em] font-semibold text-on-surface">
              Background Remover
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => handleNavClick(e, link.id)}
                className={`nav-link-animated text-[14.5px] leading-[20px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm ${
                  link.id === 'top'
                    ? 'text-on-surface font-semibold'
                    : 'text-on-surface-variant font-medium hover:text-on-surface'
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'
            }
            className="btn-icon-animated inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface border border-outline text-on-surface hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
          >
            {theme === 'light' ? (
              <Moon key="moon" className="theme-icon-pop icon-spin-pop w-4 h-4" aria-hidden="true" />
            ) : (
              <Sun key="sun" className="theme-icon-pop icon-spin-pop w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            className="btn-icon-animated md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline text-on-surface hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
          >
            {menuOpen ? (
              <X key="close" className="theme-icon-pop icon-spin-pop w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu key="menu" className="theme-icon-pop icon-spin-pop w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="md:hidden px-6 pb-4 pt-2 border-t border-outline flex flex-col gap-1 bg-surface/95 backdrop-blur-md"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => handleNavClick(e, link.id)}
              className={`min-h-11 flex items-center text-[15px] leading-[22px] rounded-button px-3 transition-all duration-150 active:scale-[0.98] hover:translate-x-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                link.id === 'top'
                  ? 'text-on-surface font-semibold bg-surface-2'
                  : 'text-on-surface-variant font-medium hover:text-on-surface hover:bg-surface-2'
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
