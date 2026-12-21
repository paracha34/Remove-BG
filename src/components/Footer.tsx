import { Layers } from 'lucide-react';

interface FooterProps {
  onNavigate: (sectionId: string) => void;
}

const FOOTER_LINKS = [
  { id: 'top', label: 'Home' },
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
    <footer className="w-full bg-surface/85 backdrop-blur-md border-t border-outline">
      <div className="container-max mx-auto px-6 py-8 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <a
            href="#top"
            onClick={(e) => handleNavClick(e, 'top')}
            className="group inline-flex items-center gap-2 text-on-surface w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
          >
            <span className="w-8 h-8 rounded-button bg-primary text-on-primary inline-flex items-center justify-center shrink-0 transition-transform duration-200 ease-out group-hover:-rotate-6 group-hover:scale-105">
              <Layers className="icon-layers-float w-4 h-4" aria-hidden="true" />
            </span>
            <span className="text-[18px] leading-[26px] font-semibold text-on-surface">
              Background Remover
            </span>
          </a>

          <nav
            aria-label="Footer navigation"
            className="grid grid-cols-2 md:flex md:items-center gap-2 md:gap-8"
          >
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => handleNavClick(e, link.id)}
                className="text-[14px] leading-[20px] font-medium text-on-surface-variant hover:text-primary transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <p className="text-[14px] leading-[20px] text-on-surface-variant">
          100% browser-based. Your images are processed locally and never leave
          your device.
        </p>
      </div>
    </footer>
  );
}
