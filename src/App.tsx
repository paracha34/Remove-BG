import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { UploadCard } from './components/UploadCard';
import { ErrorCard } from './components/ErrorCard';
import { SelectedView } from './components/SelectedView';
import { ProcessingView } from './components/ProcessingView';
import { ResultView } from './components/ResultView';
import { InfoSections } from './components/InfoSections';
import { BeforeAfterLoop } from './components/BeforeAfterLoop';
import { ADSTERRA_UNITS, AdBanner, AdSmartlinkCard } from './components/AdSlots';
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
  const modelReadyRef = useRef(false);
  const processingStartedAtRef = useRef<number | null>(null);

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
    modelReadyRef.current = false;
  }, []);

  const failActiveRun = useCallback(
    (code: ErrorCode, targetRunId?: number) => {
      if (targetRunId !== undefined && targetRunId !== activeRunIdRef.current) {
        return;
      }
      terminateWorker();
      setState((prev) => {
        if (prev.status !== 'loadingModel' && prev.status !== 'processing') {
          return prev;
        }
        return {
          ...prev,
          status: 'selected',
          modelProgress: undefined,
          error: code,
          errorSource: 'selected',
        };
      });
    },
    [terminateWorker]
  );

  const ensureWorker = useCallback((): Worker | null => {
    if (workerRef.current) return workerRef.current;
    try {
      const worker = createInferenceWorker();
      worker.onmessage = async (event: MessageEvent<WorkerResponse>) => {
        const msg = event.data;
        if (!msg) return;
        if (msg.type === 'ready') {
          modelReadyRef.current = true;
          return;
        }

        // Ignore stale updates from cancelled or superseded runs while keeping worker warm
        if (msg.runId !== undefined && msg.runId !== activeRunIdRef.current) {
          return;
        }

        if (msg.type === 'status') {
          setState((prev) => {
            if (prev.status !== 'loadingModel' && prev.status !== 'processing') {
              return prev;
            }
            return {
              ...prev,
              status: msg.status,
              modelProgress:
                msg.status === 'processing' ? undefined : prev.modelProgress,
            };
          });
          return;
        }

        if (msg.type === 'progress') {
          setState((prev) => {
            if (prev.status !== 'loadingModel') return prev;
            return {
              ...prev,
              status: 'loadingModel',
              modelProgress: msg.percent,
            };
          });
          return;
        }

        if (msg.type === 'error') {
          failActiveRun(msg.code, msg.runId);
          return;
        }

        if (msg.type === 'result') {
          const resultRunId = msg.runId;
          const currentBitmap = bitmapRef.current;
          if (!currentBitmap) {
            failActiveRun('decode', resultRunId);
            return;
          }
          try {
            const blob = await exportTransparentPng(
              currentBitmap,
              msg.mask,
              msg.width,
              msg.height
            );
            if (resultRunId !== activeRunIdRef.current) return;

            releaseResultUrl();
            const url = URL.createObjectURL(blob);
            resultUrlRef.current = url;

            setState((prev) => ({
              ...prev,
              status: 'done',
              modelProgress: undefined,
              resultBlob: blob,
              resultUrl: url,
              processingDurationMs:
                processingStartedAtRef.current === null
                  ? undefined
                  : Math.round(performance.now() - processingStartedAtRef.current),
              error: undefined,
            }));
          } catch {
            failActiveRun('memory', resultRunId);
          }
        }
      };

      worker.onerror = () => {
        failActiveRun('model');
      };

      workerRef.current = worker;
      return worker;
    } catch {
      return null;
    }
  }, [failActiveRun, releaseResultUrl]);

  const preloadModel = useCallback(
    (onlyIfCached: boolean = false) => {
      const worker = ensureWorker();
      if (!worker) return;
      worker.postMessage({ type: 'preload', onlyIfCached });
    },
    [ensureWorker]
  );

  // If the user already has the model cached from an earlier visit, warm it silently (zero network traffic)
  useEffect(() => {
    preloadModel(true);
  }, [preloadModel]);

  useEffect(() => {
    document.body.dataset.state = state.status;
  }, [state.status]);

  useEffect(() => {
    return () => {
      activeRunIdRef.current += 1;
      terminateWorker();
      releaseImageResources();
    };
  }, [releaseImageResources, terminateWorker]);

  useEffect(() => {
    if (
      pendingScrollRef.current &&
      (state.status === 'idle' || state.status === 'error')
    ) {
      const targetId = pendingScrollRef.current;
      pendingScrollRef.current = null;
      window.requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, [state.status]);

  const handleFileSelected = useCallback(
    async (file: File) => {
      // Give each selection a generation ID so slower image decodes cannot
      // overwrite a newer selection or restore an image after the user resets.
      const selectionId = ++activeRunIdRef.current;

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
      if (selectionId !== activeRunIdRef.current) {
        // A newer selection/reset superseded this decode; release its bitmap.
        decoded.data?.bitmap.close();
        return;
      }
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

      // Start warming/downloading the AI model in parallel while the user previews their image
      preloadModel(false);

      setState({
        status: 'selected',
        file,
        originalUrl: nextUrl,
        originalWidth: decoded.data.width,
        originalHeight: decoded.data.height,
      });

      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [preloadModel, releaseImageResources]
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
    // Keep the loaded AI session warm for instant repeat runs
    activeRunIdRef.current += 1;
    processingStartedAtRef.current = null;
    releaseImageResources();
    setState({ status: 'idle' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [releaseImageResources]);

  const handleTryAnotherFromUploadError = useCallback(() => {
    setState({ status: 'idle' });
    window.requestAnimationFrame(() => uploadInputRef.current?.click());
  }, []);

  const handleTryAnotherFromSelectedError = useCallback(() => {
    handleReset();
    window.requestAnimationFrame(() => uploadInputRef.current?.click());
  }, [handleReset]);

  const handleCancelProcessing = useCallback(() => {
    // Discard the active run result without destroying the warm model session
    activeRunIdRef.current += 1;
    setState((prev) => ({
      status: 'selected',
      file: prev.file,
      originalUrl: prev.originalUrl,
      originalWidth: prev.originalWidth,
      originalHeight: prev.originalHeight,
    }));
  }, []);

  const handleRemoveBackground = useCallback(() => {
    const bitmap = bitmapRef.current;
    if (!bitmap || !state.file || !state.originalUrl) {
      handleReset();
      return;
    }

    const runId = ++activeRunIdRef.current;
    processingStartedAtRef.current = performance.now();
    releaseResultUrl();

    setState((prev) => ({
      ...prev,
      status: modelReadyRef.current ? 'processing' : 'loadingModel',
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

    const worker = ensureWorker();
    if (!worker) {
      setState((prev) => ({
        ...prev,
        status: 'selected',
        modelProgress: undefined,
        error: 'model',
        errorSource: 'selected',
      }));
      return;
    }

    worker.postMessage(
      {
        type: 'process',
        runId,
        imageData: inputData,
        size: MODEL_INPUT_SIZE,
      },
      [inputData.buffer]
    );
  }, [ensureWorker, handleReset, releaseResultUrl, state.file, state.originalUrl]);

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
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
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

  const activeHeroSample = SAMPLE_IMAGES[heroSampleIdx] ?? SAMPLE_IMAGES[0];

  // Auto-cycle hero demo showcase through all 5 images every 5.2s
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
    <div className="bria-canvas min-h-screen flex flex-col text-on-background">
      <Header
        onNavigate={handleNavigate}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <div className="w-full max-w-[1520px] mx-auto px-4 sm:px-6 xl:px-4 flex-1 grid grid-cols-1 xl:grid-cols-[176px_minmax(0,1fr)_176px] gap-x-4 gap-y-8 items-start">
        {/* Left sticky rail: Adsterra Banner 160x600 (33064013) */}
        <aside
          aria-label="Advertisement"
          className="hidden xl:flex xl:order-1 xl:pb-8 xl:pt-12 xl:sticky xl:top-[84px] justify-center"
        >
          <AdBanner unit={ADSTERRA_UNITS.banner160x600} />
        </aside>

        <main
          id="top"
          className={`order-1 xl:order-2 min-w-0 w-full flex flex-col ${
            isSelectedView || isProcessingView
              ? 'justify-center min-h-[calc(100vh-88px)]'
              : ''
          }`}
        >
          {isHomeView && (
            <div className="w-full max-w-[1160px] mx-auto px-1 sm:px-2 xl:px-3 pt-8 pb-10 md:pt-12 md:pb-16 xl:pb-24 flex flex-col gap-20 md:gap-24">
              {/* Exact live remove-bg.bria.ai split studio hero */}
              <section
                aria-labelledby="hero-heading"
                className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10 xl:gap-8"
              >
              {/* Left column: floating demo showcase + Free pill + giant DM Sans H1 */}
              <div className="lg:col-span-6 flex flex-col items-start text-left gap-5">
                <div
                  className="order-last lg:order-first relative w-full max-w-[320px] sm:max-w-[340px] flex flex-col items-center gap-3"
                  onMouseEnter={() => setIsHeroHovered(true)}
                  onMouseLeave={() => setIsHeroHovered(false)}
                >
                  <div className="bria-card w-full rounded-[24px] p-2 transition-transform duration-200 hover:-translate-y-0.5">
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
                          className={`btn-dot-animated h-2 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                            isActive
                              ? 'w-7 bg-gradient-to-r from-[#5300C9] via-[#A855D8] to-[#EE9CC0]'
                              : 'w-2 bg-outline-strong/60 hover:bg-accent/70'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="animate-rise-in flex flex-col items-start gap-3">
                  <div className="inline-flex items-center gap-2 text-[14px] leading-[20px] text-on-surface-variant">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-btn-bg text-btn-fg font-mono text-[11px] font-semibold">
                      Free
                    </span>
                    <span>browser-based background remover</span>
                  </div>

                  <h1
                    id="hero-heading"
                    className="pb-1 text-[42px] leading-[1.03] tracking-[-0.04em] sm:text-[54px] lg:text-[62px] xl:text-[50px] min-[1400px]:text-[60px] 2xl:text-[68px] font-semibold text-on-background text-balance"
                  >
                    Free Background Remover Online
                  </h1>

                  <p className="text-[20px] md:text-[24px] leading-[1.25] tracking-[-0.015em] font-medium text-on-surface text-pretty">
                    Remove BG from images and download transparent PNGs.
                  </p>
                  <p className="text-[15px] leading-[22px] text-on-surface-variant text-pretty max-w-md">
                    Remove the background from JPG, JPEG, PNG and WebP images in your browser. No sign-up, photo uploads or server-side image storage.
                  </p>
                </div>
              </div>

              {/* Right column: Bria segmented tab + rounded studio upload card */}
              <div className="animate-rise-in animate-delay-1 lg:col-span-6 w-full flex flex-col items-center lg:items-end gap-4">
                <UploadCard
                  onFileSelected={handleFileSelected}
                  onSelectSample={handleSelectSample}
                  onBrowseIntent={() => preloadModel(false)}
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

            <div className="w-full flex justify-center py-2" aria-label="Advertisement">
              <AdBanner unit={ADSTERRA_UNITS.banner160x300} />
            </div>

            <InfoSections onSelectSample={handleSelectSample} />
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
            processingDurationMs={state.processingDurationMs}
            onReset={handleReset}
          />
        )}
        </main>

        {/* Right sticky rail: Adsterra Banner 160x300 (33064011) + Smartlink (33064014) */}
        <aside
          aria-label="Sponsored link"
          className="order-2 xl:order-3 pt-2 xl:pt-12 xl:pb-8 xl:sticky xl:top-[84px] flex flex-row flex-wrap xl:flex-col items-start justify-center gap-5"
        >
          <AdSmartlinkCard unit={ADSTERRA_UNITS.smartlink} />
        </aside>
      </div>

      {isHomeView && <Footer onNavigate={handleNavigate} />}
    </div>
  );
}
