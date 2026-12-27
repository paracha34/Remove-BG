import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (sectionId: string) => void;
}

const FOOTER_LINKS = [
  { id: 'top', label: 'Try it' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'about', label: 'About' },
];

export function Footer({ onNavigate }: FooterProps) {
  const handleNavClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    event.preventDefault();
    onNavigate(id);
  };

  return (
    <footer className="w-full border-t border-outline bg-surface/60 backdrop-blur-md">
      <div className="container-max mx-auto px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <a
            href="#top"
            onClick={(e) => handleNavClick(e, 'top')}
            aria-label="Background Remover"
            className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-[12px]"
          >
            <BrandLogo size="sm" showWordmark />
          </a>
          <span className="text-[13px] text-muted hidden md:inline">
            · 100% browser-based · Zero uploads
          </span>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-6"
        >
          {FOOTER_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => handleNavClick(e, link.id)}
              className="nav-link-animated text-[13px] leading-[20px] font-medium text-muted hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
