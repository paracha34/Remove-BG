import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatedBackground } from './components/AnimatedBackground';
import { Header } from './components/Header';
import { UploadCard } from './components/UploadCard';
import { ErrorCard } from './components/ErrorCard';
import { SelectedView } from './components/SelectedView';
import { ProcessingView } from './components/ProcessingView';
import { ResultView } from './components/ResultView';
import { InfoSections } from './components/InfoSections';
import { BeforeAfterLoop } from './components/BeforeAfterLoop';
import { Footer } from './components/Footer';
import { decodeImageFile, prepareModelInput } from './utils/imageService';
import { exportTransparentPng } from './utils/exportService';
import { MODEL_INPUT_SIZE, validateImageFile } from './utils/imageValidation';
import {
  SAMPLE_IMAGES,
  loadSampleAsFile,
  type SampleImage,
} from './data/samples';
import type { AppState, ErrorCode, WorkerResponse } from './types';

function createInferenceWorker(): Worker {
  return new Worker(new URL('./workers/bgRemoval.worker.ts', import.meta.url), {
    type: 'module',
  });
}

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem('bg-remover-theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export default function App() {
  const [state, setState] = useState<AppState>({ status: 'idle' });
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);
  const [heroSampleIdx, setHeroSampleIdx] = useState<number>(() =>
    getInitialTheme() === 'light' ? 4 : 3
  );
  const [isHeroHovered, setIsHeroHovered] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const bitmapRef = useRef<ImageBitmap | null>(null);
  const originalUrlRef = useRef<string | null>(null);
  const resultUrlRef = useRef<string | null>(null);
  const activeRunIdRef = useRef(0);
  const pendingScrollRef = useRef<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('bg-remover-theme', theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    setHeroSampleIdx(next === 'light' ? 4 : 3);
  }, [theme]);

  const releaseResultUrl = useCallback(() => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
  }, []);

  const releaseImageResources = useCallback(() => {
    releaseResultUrl();
    if (originalUrlRef.current) {
      URL.revokeObjectURL(originalUrlRef.current);
      originalUrlRef.current = null;
    }
    if (bitmapRef.current) {
      bitmapRef.current.close();
      bitmapRef.current = null;
    }
  }, [releaseResultUrl]);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  // Expose state on body for accessibility/verification without debug UI
  useEffect(() => {
    document.body.dataset.state = state.status;
  }, [state.status]);

  // Cleanup all memory and worker on unmount
  useEffect(() => {
    return () => {
      activeRunIdRef.current += 1;
      terminateWorker();
      releaseImageResources();
    };
  }, [releaseImageResources, terminateWorker]);

  // Scroll to section after returning to Home view from a workspace state
  useEffect(() => {
    if (
      pendingScrollRef.current &&
      (state.status === 'idle' || state.status === 'error')
    ) {
      const targetId = pendingScrollRef.current;
      pendingScrollRef.current = null;
      window.requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
  }, [state.status]);

  const handleFileSelected = useCallback(
    async (file: File) => {
      activeRunIdRef.current += 1;
      terminateWorker();

      const validationError = validateImageFile(file);
      if (validationError) {
        releaseImageResources();
        setState({
          status: 'error',
          error: validationError,
          errorSource: 'upload',
        });
        return;
      }

      const decoded = await decodeImageFile(file);
      if (decoded.error || !decoded.data) {
        releaseImageResources();
        setState({
          status: 'error',
          error: decoded.error ?? 'decode',
          errorSource: 'upload',
        });
        return;
      }

      releaseImageResources();
      const nextUrl = URL.createObjectURL(file);
      originalUrlRef.current = nextUrl;
      bitmapRef.current = decoded.data.bitmap;

      setState({
        status: 'selected',
        file,
        originalUrl: nextUrl,
        originalWidth: decoded.data.width,
        originalHeight: decoded.data.height,
      });

      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [releaseImageResources, terminateWorker]
  );

  // Support Ctrl+V / Cmd+V image paste matching remove-bg.bria.ai
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (state.status !== 'idle' && state.status !== 'error') return;
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const pasted = item.getAsFile();
          if (pasted) {
            event.preventDefault();
            void handleFileSelected(pasted);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleFileSelected, state.status]);

  const handleSelectSample = useCallback(
    async (sample: SampleImage) => {
      if (loadingSampleId) return;
      setLoadingSampleId(sample.id);
      try {
        const file = await loadSampleAsFile(sample);
        await handleFileSelected(file);
      } catch {
        setState({
          status: 'error',
          error: 'decode',
          errorSource: 'upload',
        });
      } finally {
        setLoadingSampleId(null);
      }
    },
    [handleFileSelected, loadingSampleId]
  );

  const handleReset = useCallback(() => {
    activeRunIdRef.current += 1;
    terminateWorker();
    releaseImageResources();
    setState({ status: 'idle' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [releaseImageResources, terminateWorker]);

  const handleTryAnotherFromUploadError = useCallback(() => {
    setState({ status: 'idle' });
    window.requestAnimationFrame(() => {
      uploadInputRef.current?.click();
    });
  }, []);

  const handleTryAnotherFromSelectedError = useCallback(() => {
    handleReset();
    window.requestAnimationFrame(() => {
      uploadInputRef.current?.click();
    });
  }, [handleReset]);

  const handleCancelProcessing = useCallback(() => {
    activeRunIdRef.current += 1;
    terminateWorker();
    setState((prev) => ({
      status: 'selected',
      file: prev.file,
      originalUrl: prev.originalUrl,
      originalWidth: prev.originalWidth,
      originalHeight: prev.originalHeight,
    }));
  }, [terminateWorker]);

  const handleRemoveBackground = useCallback(() => {
    const bitmap = bitmapRef.current;
    if (!bitmap || !state.file || !state.originalUrl) {
      handleReset();
      return;
    }

    const runId = ++activeRunIdRef.current;
    releaseResultUrl();

    setState((prev) => ({
      ...prev,
      status: 'loadingModel',
      modelProgress: undefined,
      error: undefined,
      errorSource: undefined,
    }));

    let inputData: Float32Array;
    try {
      inputData = prepareModelInput(bitmap, MODEL_INPUT_SIZE);
    } catch {
      setState((prev) => ({
        ...prev,
        status: 'selected',
        modelProgress: undefined,
        error: 'memory',
        errorSource: 'selected',
      }));
      return;
    }

    if (!workerRef.current) {
      try {
        workerRef.current = createInferenceWorker();
      } catch {
        setState((prev) => ({
          ...prev,
          status: 'selected',
          modelProgress: undefined,
          error: 'model',
          errorSource: 'selected',
        }));
        return;
      }
    }

    const worker = workerRef.current;

    const failWithCode = (code: ErrorCode) => {
      if (runId !== activeRunIdRef.current) return;
      terminateWorker();
      setState((prev) => ({
        ...prev,
        status: 'selected',
        modelProgress: undefined,
        error: code,
        errorSource: 'selected',
      }));
    };

    worker.onmessage = async (event: MessageEvent<WorkerResponse>) => {
      if (runId !== activeRunIdRef.current) return;
      const msg = event.data;

      if (msg.type === 'status') {
        setState((prev) => ({
          ...prev,
          status: msg.status,
          modelProgress:
            msg.status === 'processing' ? undefined : prev.modelProgress,
        }));
        return;
      }

      if (msg.type === 'progress') {
        setState((prev) => ({
          ...prev,
          status: 'loadingModel',
          modelProgress: msg.percent,
        }));
        return;
      }

      if (msg.type === 'error') {
        failWithCode(msg.code);
        return;
      }

      if (msg.type === 'result') {
        const currentBitmap = bitmapRef.current;
        if (!currentBitmap) {
          failWithCode('decode');
          return;
        }
        try {
          const blob = await exportTransparentPng(
            currentBitmap,
            msg.mask,
            msg.width,
            msg.height
          );
          if (runId !== activeRunIdRef.current) return;

          releaseResultUrl();
          const url = URL.createObjectURL(blob);
          resultUrlRef.current = url;

          setState((prev) => ({
            ...prev,
            status: 'done',
            modelProgress: undefined,
            resultBlob: blob,
            resultUrl: url,
            error: undefined,
          }));
        } catch {
          failWithCode('memory');
        }
      }
    };

    worker.onerror = () => {
      failWithCode('model');
    };

    worker.postMessage(
      {
        type: 'process',
        imageData: inputData,
        size: MODEL_INPUT_SIZE,
      },
      [inputData.buffer]
    );
  }, [handleReset, releaseResultUrl, state.file, state.originalUrl, terminateWorker]);

  const handleNavigate = useCallback(
    (sectionId: string) => {
      const isHomeVisible =
        state.status === 'idle' ||
        (state.status === 'error' && state.errorSource === 'upload');

      if (sectionId === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (isHomeVisible) {
        const target = document.getElementById(sectionId);
        target?.scrollIntoView({ behavior: 'smooth' });
        return;
      }

      if (state.status === 'loadingModel' || state.status === 'processing') {
        return;
      }
      pendingScrollRef.current = sectionId;
      handleReset();
    },
    [handleReset, state.errorSource, state.status]
  );

  const isHomeView = state.status === 'idle' || state.status === 'error';
  const isSelectedView =
    state.status === 'selected' && state.file && state.originalUrl;
  const isProcessingView =
    (state.status === 'loadingModel' || state.status === 'processing') &&
    state.file &&
    state.originalUrl;
  const isDoneView =
    state.status === 'done' &&
    state.file &&
    state.originalUrl &&
    state.resultUrl &&
    state.resultBlob;

  const activeHeroSample =
    SAMPLE_IMAGES[heroSampleIdx] ?? SAMPLE_IMAGES[0];

  // Auto-cycle hero demo showcase through all 5 sample images synced to the 5.2s wipe loop
  useEffect(() => {
    if (!isHomeView || isHeroHovered) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setHeroSampleIdx((prev) => (prev + 1) % SAMPLE_IMAGES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isHomeView, isHeroHovered, heroSampleIdx]);

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-on-background">
      <AnimatedBackground />
      <Header
        onNavigate={handleNavigate}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main
        id="top"
        className={`flex-1 w-full flex flex-col ${
          isSelectedView || isProcessingView ? 'justify-center' : ''
        }`}
      >
        {isHomeView && (
          <div className="container-max w-full mx-auto px-6 pt-10 pb-16 md:pt-14 md:pb-24 flex flex-col gap-20 md:gap-28">
            {/* Signature split studio hero layout */}
            <section
              aria-labelledby="hero-heading"
              className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12"
            >
              {/* Left column: Bria showcase image + stark DM Sans display heading */}
              <div className="lg:col-span-6 flex flex-col items-start text-left gap-5">
                <div
                  className="order-last lg:order-first relative w-full max-w-[320px] sm:max-w-[340px] flex flex-col items-center gap-3"
                  onMouseEnter={() => setIsHeroHovered(true)}
                  onMouseLeave={() => setIsHeroHovered(false)}
                >
                  <div className="bria-stage w-full rounded-[24px] p-2 transition-transform duration-300 ease-out hover:-translate-y-1">
                    <div
                      key={activeHeroSample.id}
                      className="showcase-fade-in w-full rounded-[18px] overflow-hidden"
                    >
                      <BeforeAfterLoop
                        beforeSrc={activeHeroSample.src}
                        afterSrc={activeHeroSample.cutoutSrc}
                        alt={activeHeroSample.alt}
                        className="aspect-square w-full rounded-[18px]"
                        showPhaseLabel
                        badgeLabel={activeHeroSample.category}
                        delaySec={0}
                      />
                    </div>
                  </div>

                  {/* Clickable demo cycle indicator dots */}
                  <div
                    role="tablist"
                    aria-label="Hero demo images"
                    className="flex items-center justify-center gap-2"
                  >
                    {SAMPLE_IMAGES.map((sample, idx) => {
                      const isActive = idx === heroSampleIdx;
                      return (
                        <button
                          key={sample.id}
                          role="tab"
                          type="button"
                          aria-selected={isActive}
                          aria-label={`Show ${sample.category} demo image`}
                          title={sample.category}
                          onClick={() => setHeroSampleIdx(idx)}
                          className={`h-2 rounded-full transition-all duration-300 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                            isActive
                              ? 'w-7 bg-gradient-to-r from-[#5300C9] via-[#A855D8] to-[#EE9CC0]'
                              : 'w-2 bg-outline-strong/60 hover:bg-on-surface-variant'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="animate-rise-in animate-delay-1 flex flex-col items-start gap-3">
                  <div className="inline-flex items-center gap-2 text-[13.5px] leading-[20px] text-on-surface-variant">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-btn-bg text-btn-fg font-mono text-[11px] font-semibold">
                      Free
                    </span>
                    <span>private browser-based background remover</span>
                  </div>

                  <h1
                    id="hero-heading"
                    className="bria-h1 pb-1 text-[42px] leading-[1.06] tracking-[-0.04em] sm:text-[56px] lg:text-[72px] font-semibold text-balance"
                  >
                    Remove image backgrounds
                  </h1>

                  <p className="text-[20px] md:text-[25px] leading-[1.25] tracking-[-0.015em] font-medium text-on-surface text-pretty">
                    The cleanest cutout, from any image.
                  </p>
                  <p className="text-[15px] leading-[22px] text-on-surface-variant text-pretty max-w-md">
                    Drop any image. Free to try, no sign-up.
                  </p>
                </div>
              </div>

              {/* Right column: Signature Bria studio upload card with samples */}
              <div className="animate-rise-in animate-delay-2 lg:col-span-6 w-full flex flex-col items-center lg:items-end gap-4">
                <UploadCard
                  onFileSelected={handleFileSelected}
                  onSelectSample={handleSelectSample}
                  loadingSampleId={loadingSampleId}
                  inputRef={uploadInputRef}
                />

                {state.status === 'error' && state.error && (
                  <ErrorCard
                    code={state.error}
                    onRetry={handleTryAnotherFromUploadError}
                  />
                )}
              </div>
            </section>

            <InfoSections
              onSelectSample={handleSelectSample}
              loadingSampleId={loadingSampleId}
            />
          </div>
        )}

        {isSelectedView && (
          <SelectedView
            file={state.file!}
            originalUrl={state.originalUrl!}
            width={state.originalWidth}
            height={state.originalHeight}
            error={state.error}
            onRemoveBackground={handleRemoveBackground}
            onReplaceFile={handleFileSelected}
            onRemoveImage={handleReset}
            onClearErrorAndBrowse={handleTryAnotherFromSelectedError}
          />
        )}

        {isProcessingView && (
          <ProcessingView
            originalUrl={state.originalUrl!}
            fileName={state.file!.name}
            stage={
              state.status === 'loadingModel' ? 'loadingModel' : 'processing'
            }
            modelProgress={state.modelProgress}
            onCancel={handleCancelProcessing}
          />
        )}

        {isDoneView && (
          <ResultView
            file={state.file!}
            originalUrl={state.originalUrl!}
            resultUrl={state.resultUrl!}
            resultBlob={state.resultBlob!}
            onReset={handleReset}
          />
        )}
      </main>

      {isHomeView && <Footer onNavigate={handleNavigate} />}
    </div>
  );
}
