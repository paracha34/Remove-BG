import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatedBackground } from './components/AnimatedBackground';
import { Header } from './components/Header';
import { UploadCard } from './components/UploadCard';
import { ErrorCard } from './components/ErrorCard';
import { SelectedView } from './components/SelectedView';
import { ProcessingView } from './components/ProcessingView';
import { ResultView } from './components/ResultView';
import { InfoSections } from './components/InfoSections';
import { Footer } from './components/Footer';
import { decodeImageFile, prepareModelInput } from './utils/imageService';
import { exportTransparentPng } from './utils/exportService';
import { MODEL_INPUT_SIZE, validateImageFile } from './utils/imageValidation';
import type { AppState, ErrorCode, WorkerResponse } from './types';

function createInferenceWorker(): Worker {
  return new Worker(new URL('./workers/bgRemoval.worker.ts', import.meta.url), {
    type: 'module',
  });
}

export default function App() {
  const [state, setState] = useState<AppState>({ status: 'idle' });
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const bitmapRef = useRef<ImageBitmap | null>(null);
  const originalUrlRef = useRef<string | null>(null);
  const resultUrlRef = useRef<string | null>(null);
  const activeRunIdRef = useRef(0);
  const pendingScrollRef = useRef<string | null>(null);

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
        if (!isHomeVisible && state.status !== 'loadingModel' && state.status !== 'processing') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      if (isHomeVisible) {
        const target = document.getElementById(sectionId);
        target?.scrollIntoView({ behavior: 'smooth' });
        return;
      }

      // If user is in selected/done/processing error, keep or reset cleanly so anchor resolves
      if (state.status === 'loadingModel' || state.status === 'processing') {
        return;
      }
      pendingScrollRef.current = sectionId;
      handleReset();
    },
    [handleReset, state.errorSource, state.status]
  );

  const isHomeView =
    state.status === 'idle' || state.status === 'error';
  const isSelectedView = state.status === 'selected' && state.file && state.originalUrl;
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

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-on-background">
      <AnimatedBackground />
      <Header onNavigate={handleNavigate} />

      <main
        id="top"
        className={`flex-1 w-full flex flex-col ${
          isSelectedView || isProcessingView ? 'justify-center' : ''
        }`}
      >
        {isHomeView && (
          <div className="container-max w-full mx-auto px-6 py-12 md:py-20 flex flex-col gap-12 md:gap-20">
            {/* Hero + Upload Card */}
            <section
              aria-labelledby="hero-heading"
              className="flex flex-col items-center text-center gap-6 md:gap-8"
            >
              <div className="flex flex-col items-center gap-2 md:gap-4 max-w-2xl">
                <h1
                  id="hero-heading"
                  className="animate-rise-in text-[30px] leading-[38px] tracking-[-0.25px] md:text-[44px] md:leading-[52px] md:tracking-[-0.5px] font-bold text-on-background text-balance"
                >
                  Remove image{' '}
                  <span className="hero-gradient-text">backgrounds</span> in
                  seconds
                </h1>
                <p className="animate-rise-in animate-delay-1 text-[16px] leading-[24px] text-on-surface-variant text-pretty">
                  Free and private. Your image never leaves your device.
                </p>
              </div>

              <div className="animate-rise-in animate-delay-2 w-full flex flex-col items-center gap-4">
                <UploadCard
                  onFileSelected={handleFileSelected}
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

            <InfoSections />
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
