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
    title: 'No sign-up',
    description:
      'Start right away with no account, no email required, and no usage limits.',
  },
  {
    icon: Lock,
    title: 'Private by design',
    description:
      'Processing runs locally on your device. Nothing is uploaded or stored online.',
  },
  {
    icon: ImageIcon,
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

export function InfoSections({
  onSelectSample,
}: {
  onSelectSample: (sample: SampleImage) => void;
}) {
  return (
    <>
      <QualityShowcase onTrySample={onSelectSample} />

      {/* How it works */}
      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="flex flex-col gap-8 md:gap-10"
      >
        <div className="flex flex-col items-start md:items-center text-left md:text-center gap-2">
          <h2
            id="how-heading"
            className="text-[32px] md:text-[42px] leading-[1.08] tracking-[-0.03em] font-semibold text-on-background"
          >
            How it works
          </h2>
          <p className="text-[15.5px] leading-[24px] text-on-surface-variant">
            Three quiet steps from raw photo to crisp transparent PNG.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {STEPS.map((step) => (
            <article
              key={step.number}
              className="bria-card h-full rounded-[24px] p-7 flex flex-col gap-3 transition-transform duration-200 ease-out hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-3">
                <span className="px-2.5 h-7 rounded-full bg-surface-2 border border-outline text-on-surface font-mono text-[12px] leading-[16px] font-medium inline-flex items-center justify-center tabular-nums shrink-0">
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
      </section>

      {/* Search-focused guide for visitors looking for a free BG remover */}
      <section
        id="background-remover-guide"
        aria-labelledby="background-remover-guide-heading"
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2">
          <h2
            id="background-remover-guide-heading"
            className="text-[28px] md:text-[36px] leading-[1.1] tracking-[-0.03em] font-semibold text-on-background"
          >
            Remove BG from Images Online
          </h2>
          <p className="text-[15px] leading-[24px] text-on-surface-variant text-pretty">
            Use this free background remover to remove the background from a photo and create a clean, transparent PNG. Choose a JPG, JPEG, PNG or WebP image, let the browser-based AI separate the subject, then download the result. You do not need to create an account or enter an email address.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <article className="bria-card rounded-[24px] p-6 flex flex-col gap-2">
            <h3 className="text-[18px] leading-[25px] font-semibold text-on-surface">
              Made for photos, products and designs
            </h3>
            <p className="text-[15px] leading-[23px] text-on-surface-variant text-pretty">
              Create transparent cutouts for product listings, profile photos, presentations, social posts and design projects. Save the result as a PNG so you can place the subject over a new background.
            </p>
          </article>
          <article className="bria-card rounded-[24px] p-6 flex flex-col gap-2">
            <h3 className="text-[18px] leading-[25px] font-semibold text-on-surface">
              Your photo stays on your device
            </h3>
            <p className="text-[15px] leading-[23px] text-on-surface-variant text-pretty">
              The AI model runs in your browser. Your photo is processed locally and is not uploaded to the app or stored on its servers. The first model download may take longer. Later visits can reuse the model cached by your browser.
            </p>
          </article>
        </div>
        <p className="text-[14px] leading-[22px] text-on-surface-variant">
          Supported input formats: JPG, JPEG, PNG and WebP, up to 20 MB. Results are exported as transparent PNG files at the original image dimensions.
        </p>
      </section>

      {/* Why use it */}
      <section
        id="about"
        aria-labelledby="why-heading"
        className="flex flex-col gap-8 md:gap-10"
      >
        <div className="flex flex-col items-start md:items-center text-left md:text-center gap-2">
          <h2
            id="why-heading"
            className="text-[32px] md:text-[42px] leading-[1.08] tracking-[-0.03em] font-semibold text-on-background"
          >
            Built for clean cutouts
          </h2>
          <p className="text-[15.5px] leading-[24px] text-on-surface-variant">
            Studio precision without accounts, queues, or cloud uploads.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {BENEFITS.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="bria-card h-full rounded-[24px] p-7 flex flex-col gap-3 transition-transform duration-200 ease-out hover:-translate-y-0.5"
            >
              <div className="w-11 h-11 rounded-full bg-primary-tint border border-outline text-accent flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" aria-hidden="true" />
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
      </section>

      {/* Privacy + Supported formats */}
      <section
        id="privacy"
        aria-labelledby="privacy-heading"
        className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch"
      >
        <article className="bria-card md:col-span-7 h-full rounded-[24px] p-7 flex flex-col md:flex-row items-start gap-4">
          <div className="w-11 h-11 rounded-full bg-primary-tint border border-outline text-accent flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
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
              shared. When the model downloads for the first time, the model host
              (Hugging Face) can see your IP address; only the model file is
              cached, never your images.
            </p>
          </div>
        </article>

        <article className="bria-card md:col-span-5 h-full rounded-[24px] p-7 flex flex-col justify-center gap-4">
          <h2 className="text-[19px] leading-[26px] tracking-[-0.015em] font-semibold text-on-surface">
            Supported formats
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {FORMATS.map((format) => (
              <span
                key={format}
                className="px-4 py-1.5 rounded-full bg-surface-2 border border-outline font-mono text-[13px] leading-[18px] font-medium text-on-surface"
              >
                {format}
              </span>
            ))}
          </div>
        </article>
      </section>

      {/* FAQ */}
      <section
        aria-labelledby="faq-heading"
        className="flex flex-col md:items-center gap-8"
      >
        <h2
          id="faq-heading"
          className="text-[32px] md:text-[42px] leading-[1.08] tracking-[-0.03em] font-semibold text-on-background md:text-center"
        >
          Frequently asked questions
        </h2>

        <div className="w-full max-w-3xl flex flex-col gap-3">
          {FAQS.map((item) => (
            <details
              key={item.question}
              className="bria-card rounded-[20px] overflow-hidden"
            >
              <summary className="group flex items-center justify-between gap-4 px-6 py-5 cursor-pointer select-none transition-all duration-200 hover:bg-surface-2/70 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent">
                <span className="text-[16.5px] leading-[24px] tracking-[-0.01em] font-semibold text-on-surface transition-transform duration-200 group-hover:translate-x-0.5">
                  {item.question}
                </span>
                <ChevronDown
                  className="accordion-chevron w-5 h-5 text-muted shrink-0 transition-all duration-200 group-hover:text-accent"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-6 pb-5 pt-2 border-t border-outline">
                <p className="text-[15px] leading-[23px] text-on-surface-variant text-pretty">
                  {item.answer}
                </p>
              </div>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
