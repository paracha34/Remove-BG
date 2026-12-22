import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Image as ImageIcon,
  Lock,
  ShieldCheck,
  UserX,
} from 'lucide-react';
import { QualityShowcase } from './QualityShowcase';
import type { SampleImage } from '../data/samples';

const STEPS = [
  {
    number: '01',
    title: 'Upload',
    description:
      'Drop a photo from your device or choose a file to open it locally.',
  },
  {
    number: '02',
    title: 'Remove',
    description:
      'The AI model separates the subject from the background right in your browser.',
  },
  {
    number: '03',
    title: 'Download',
    description:
      'Compare before and after, then save your clean cutout as a transparent PNG.',
  },
];

const BENEFITS = [
  {
    icon: UserX,
    iconClass: 'icon-sway',
    title: 'No sign-up',
    description:
      'Start right away with no account, no email required, and no usage limits.',
  },
  {
    icon: Lock,
    iconClass: 'icon-lock-tick',
    title: 'Private by design',
    description:
      'Processing runs locally on your device. Nothing is uploaded or stored online.',
  },
  {
    icon: ImageIcon,
    iconClass: 'icon-image-bob',
    title: 'Transparent PNG',
    description:
      'Export crisp, full-resolution cutouts ready for slides, products, and designs.',
  },
];

const FORMATS = ['JPG', 'JPEG', 'PNG', 'WebP'];

const FAQS = [
  {
    question: 'Are my images uploaded to a server?',
    answer:
      'No. Once the AI model loads in your browser, all background removal runs locally on your device. Your image never leaves your computer or phone.',
  },
  {
    question: 'What image formats and sizes are supported?',
    answer:
      'You can open JPG, JPEG, PNG, and WebP files up to 20 MB. Exported results are always saved as transparent PNG files at your original image dimensions.',
  },
  {
    question: 'Why does the first image take a few extra seconds?',
    answer:
      'The first time you remove a background, your browser downloads and caches the AI model locally. Subsequent images process much faster.',
  },
  {
    question: 'Is it really free with no sign-up?',
    answer:
      'Yes. Because processing runs on your own hardware rather than paid cloud servers, there are no accounts, credits, or watermarks.',
  },
];

function RevealSection({
  id,
  ariaLabelledBy,
  className,
  children,
}: {
  id?: string;
  ariaLabelledBy: string;
  className: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={ariaLabelledBy}
      className={`reveal-section ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </section>
  );
}

export function InfoSections({
  onSelectSample,
  loadingSampleId,
}: {
  onSelectSample: (sample: SampleImage) => void;
  loadingSampleId?: string | null;
}) {
  return (
    <>
      <QualityShowcase
        onTrySample={onSelectSample}
        loadingSampleId={loadingSampleId}
      />

      {/* How it works */}
      <RevealSection
        id="how-it-works"
        ariaLabelledBy="how-heading"
        className="flex flex-col gap-8 md:gap-10"
      >
        <div className="flex flex-col items-start md:items-center text-left md:text-center gap-2">
          <h2
            id="how-heading"
            className="text-[30px] md:text-[42px] leading-[1.08] tracking-[-0.03em] font-semibold text-on-background"
          >
            How it works
          </h2>
          <p className="text-[15.5px] leading-[24px] text-on-surface-variant">
            Three quiet steps from raw photo to crisp transparent PNG.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 items-stretch">
          {STEPS.map((step, idx) => (
            <article
              key={step.number}
              className={`stagger-item stagger-${idx + 1} card-hover-lift group bria-stage h-full rounded-[24px] p-7 flex flex-col gap-3`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`icon-step-breathe ${
                    idx === 1 ? 'icon-step-delay-2' : idx === 2 ? 'icon-step-delay-3' : ''
                  } px-2.5 h-7 rounded-full bg-surface-2 border border-outline text-on-surface font-mono text-[12px] leading-[16px] font-medium inline-flex items-center justify-center tabular-nums shrink-0 transition-transform duration-200 ease-out group-hover:scale-110`}
                >
                  {step.number}
                </span>
                <h3 className="text-[19px] leading-[26px] tracking-[-0.015em] font-semibold text-on-surface">
                  {step.title}
                </h3>
              </div>
              <p className="text-[15px] leading-[23px] text-on-surface-variant text-pretty">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </RevealSection>

      {/* Why use it */}
      <RevealSection
        id="about"
        ariaLabelledBy="why-heading"
        className="flex flex-col gap-8 md:gap-10"
      >
        <div className="flex flex-col items-start md:items-center text-left md:text-center gap-2">
          <h2
            id="why-heading"
            className="text-[30px] md:text-[42px] leading-[1.08] tracking-[-0.03em] font-semibold text-on-background"
          >
            Built for clean cutouts
          </h2>
          <p className="text-[15.5px] leading-[24px] text-on-surface-variant">
            Studio precision without accounts, queues, or cloud uploads.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 items-stretch">
          {BENEFITS.map(({ icon: Icon, iconClass, title, description }, idx) => (
            <article
              key={title}
              className={`stagger-item stagger-${idx + 1} card-hover-lift group bria-stage h-full rounded-[24px] p-7 flex flex-col gap-3`}
            >
              <div className="w-11 h-11 rounded-full bg-primary-tint border border-outline text-accent flex items-center justify-center shrink-0 transition-transform duration-200 ease-out group-hover:scale-110 group-hover:rotate-3">
                <Icon className={`${iconClass} w-5 h-5`} aria-hidden="true" />
              </div>
              <h3 className="text-[19px] leading-[26px] tracking-[-0.015em] font-semibold text-on-surface">
                {title}
              </h3>
              <p className="text-[15px] leading-[23px] text-on-surface-variant text-pretty">
                {description}
              </p>
            </article>
          ))}
        </div>
      </RevealSection>

      {/* Privacy + Supported formats */}
      <RevealSection
        id="privacy"
        ariaLabelledBy="privacy-heading"
        className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-stretch"
      >
        <article className="stagger-item stagger-1 card-hover-lift bria-stage md:col-span-7 h-full rounded-[24px] p-7 flex flex-col md:flex-row items-start gap-4">
          <div className="animate-shield-glow w-11 h-11 rounded-full bg-primary-tint border border-outline text-accent flex items-center justify-center shrink-0">
            <ShieldCheck className="icon-shield-breathe w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1.5">
            <h2
              id="privacy-heading"
              className="text-[19px] leading-[26px] tracking-[-0.015em] font-semibold text-on-surface"
            >
              Your images stay on your device
            </h2>
            <p className="text-[15px] leading-[23px] text-on-surface-variant text-pretty">
              Background Remover runs an on-device AI model directly inside your
              browser. Your photos are never sent to a remote server, logged, or
              shared. When the model downloads for the first time, the model
              host (Hugging Face) can see your IP address; only the model file
              is cached, never your images.
            </p>
          </div>
        </article>

        <article className="stagger-item stagger-2 card-hover-lift bria-stage md:col-span-5 h-full rounded-[24px] p-7 flex flex-col justify-center gap-4">
          <h2 className="text-[19px] leading-[26px] tracking-[-0.015em] font-semibold text-on-surface">
            Supported formats
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {FORMATS.map((format, idx) => (
              <span
                key={format}
                className={`stagger-item stagger-${idx + 1} px-4 py-1.5 rounded-full bg-surface border border-outline font-mono text-[13px] leading-[18px] font-medium text-on-surface hover:-translate-y-0.5 hover:bg-primary-tint hover:border-accent/45`}
              >
                {format}
              </span>
            ))}
          </div>
        </article>
      </RevealSection>

      {/* FAQ */}
      <RevealSection
        ariaLabelledBy="faq-heading"
        className="flex flex-col md:items-center gap-8"
      >
        <h2
          id="faq-heading"
          className="text-[30px] md:text-[42px] leading-[1.08] tracking-[-0.03em] font-semibold text-on-background md:text-center"
        >
          Frequently asked questions
        </h2>

        <div className="w-full max-w-3xl flex flex-col gap-3">
          {FAQS.map((item, idx) => (
            <details
              key={item.question}
              className={`stagger-item stagger-${idx + 1} bria-stage rounded-[20px] overflow-hidden`}
            >
              <summary className="group flex items-center justify-between gap-4 px-5 md:px-6 py-4 md:py-5 cursor-pointer select-none transition-colors duration-150 hover:bg-surface-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent">
                <span className="text-[16.5px] leading-[24px] tracking-[-0.01em] font-semibold text-on-surface">
                  {item.question}
                </span>
                <ChevronDown
                  className="accordion-chevron icon-chevron-nudge w-5 h-5 text-muted shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)]"
                  aria-hidden="true"
                />
              </summary>
              <div className="accordion-body px-5 md:px-6 pb-5 pt-2 border-t border-outline">
                <p className="text-[15px] leading-[23px] text-on-surface-variant text-pretty">
                  {item.answer}
                </p>
              </div>
            </details>
          ))}
        </div>
      </RevealSection>
    </>
  );
}
