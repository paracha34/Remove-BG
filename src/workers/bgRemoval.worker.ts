import * as ort from 'onnxruntime-web';
import { normalizeMaskToAlpha } from '../utils/imageMath';
import type { ErrorCode, WorkerRequest, WorkerResponse } from '../types';

const MODEL_URL =
  'https://huggingface.co/briaai/RMBG-1.4/resolve/main/onnx/model_quantized.onnx';
const MODEL_CACHE_NAME = 'bg-remover-model-v2';

// Load pinned ONNX Runtime WASM binaries from jsDelivr so every deployed
// Cloudflare Pages asset stays well under the 25 MiB per-file limit.
ort.env.wasm.wasmPaths =
  'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
ort.env.wasm.simd = true;
ort.env.wasm.proxy = false;

const HARDWARE_THREADS =
  typeof self.navigator?.hardwareConcurrency === 'number'
    ? Math.max(1, Math.min(8, self.navigator.hardwareConcurrency))
    : 4;
const PREFERRED_WASM_THREADS = self.crossOriginIsolated ? HARDWARE_THREADS : 1;
ort.env.wasm.numThreads = PREFERRED_WASM_THREADS;

let cachedSession: ort.InferenceSession | null = null;
let sessionPromise: Promise<ort.InferenceSession> | null = null;
let activeFetchPromise: Promise<ArrayBuffer> | null = null;
// Track active removal requests that join a model download started by preloading.
const progressRunIds = new Set<number>();
let latestDownloadProgress = 0;

function post(msg: WorkerResponse, transfer?: Transferable[]) {
  if (transfer && transfer.length > 0) {
    (self as unknown as Worker).postMessage(msg, transfer);
  } else {
    (self as unknown as Worker).postMessage(msg);
  }
}

function classifyError(err: unknown): ErrorCode {
  const message =
    err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (
    message.includes('out of memory') ||
    message.includes('oom') ||
    message.includes('allocation') ||
    message.includes('cannot enlarge memory') ||
    message.includes('array buffer allocation failed')
  ) {
    return 'memory';
  }
  return 'model';
}

async function readModelFromCache(): Promise<ArrayBuffer | null> {
  if (!('caches' in self)) return null;
  try {
    const cache = await caches.open(MODEL_CACHE_NAME);
    const cached = await cache.match(MODEL_URL);
    if (cached && cached.ok) {
      const cachedBytes = await cached.arrayBuffer();
      // Reject truncated or corrupted partial downloads (>10 MB expected for RMBG-1.4)
      if (cachedBytes.byteLength > 10_000_000) {
        return cachedBytes;
      }
      await cache.delete(MODEL_URL);
    }
  } catch {
    // Cache API may be restricted in private browsing; ignore safely
  }
  return null;
}

function persistModelInCacheAsync(bytes: ArrayBuffer): void {
  if (!('caches' in self)) return;
  const copy = bytes.slice(0);
  void (async () => {
    try {
      const cache = await caches.open(MODEL_CACHE_NAME);
      await cache.put(
        MODEL_URL,
        new Response(copy, {
          headers: { 'Content-Type': 'application/octet-stream' },
        })
      );
    } catch {
      // Ignore quota or private-mode cache write errors
    }
  })();
}

async function fetchModelBytes(
  emitProgress: boolean,
  runId?: number
): Promise<ArrayBuffer> {
  const cached = await readModelFromCache();
  if (cached) {
    return cached;
  }

  if (activeFetchPromise) {
    if (emitProgress && runId !== undefined) {
      progressRunIds.add(runId);
      post({ type: 'progress', runId, percent: latestDownloadProgress });
    }
    return activeFetchPromise;
  }
  if (emitProgress && runId !== undefined) progressRunIds.add(runId);

  activeFetchPromise = (async () => {
    const controller = new AbortController();
    const downloadTimeout = setTimeout(() => controller.abort(), 180_000);
    try {
      const response = await fetch(MODEL_URL, {
        mode: 'cors',
        credentials: 'omit',
        signal: controller.signal,
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error(`Model download failed with status ${response.status}`);
      }

      const contentLengthHeader = response.headers.get('content-length');
      const totalBytes = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : 0;
      // Cross-origin responses may hide Content-Length; this is the published model size.
      const effectiveTotal =
        Number.isFinite(totalBytes) && totalBytes > 0 ? totalBytes : 44_403_226;

      let bytes: ArrayBuffer;
      if (response.body) {
        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let received = 0;
        let lastReported = -1;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (!value) continue;
            chunks.push(value);
            received += value.byteLength;
            // A preload may start this download silently. If the user starts
            // processing while it is in flight, begin reporting progress to the
            // newly attached run IDs instead of leaving the progress UI stuck.
            if (progressRunIds.size > 0) {
              const percent = Math.max(0, Math.min(99, Math.floor((received / effectiveTotal) * 100)));
              if (percent !== lastReported) {
                lastReported = percent;
                latestDownloadProgress = percent;
                for (const activeRunId of progressRunIds) {
                  post({ type: 'progress', runId: activeRunId, percent });
                }
              }
            }
          }
        } catch (error) {
          await reader.cancel().catch(() => undefined);
          throw error;
        }

        const merged = new Uint8Array(received);
        let offset = 0;
        for (const chunk of chunks) {
          merged.set(chunk, offset);
          offset += chunk.byteLength;
        }
        bytes = merged.buffer;
      } else {
        bytes = await response.arrayBuffer();
      }

      if (bytes.byteLength < 10_000_000) {
        throw new Error('The downloaded AI model is incomplete. Please retry.');
      }

      latestDownloadProgress = 100;
      for (const activeRunId of progressRunIds) {
        post({ type: 'progress', runId: activeRunId, percent: 100 });
      }
      // Cache asynchronously; don't delay ONNX session initialization.
      persistModelInCacheAsync(bytes);
      return bytes;
    } catch (error) {
      if (controller.signal.aborted) {
        throw new Error('AI model download timed out after 180 seconds. Check your connection and retry.');
      }
      throw error;
    } finally {
      clearTimeout(downloadTimeout);
    }
  })().finally(() => {
    activeFetchPromise = null;
    progressRunIds.clear();
    latestDownloadProgress = 0;
  });

  return activeFetchPromise;
}

async function hasHardwareWebGPU(): Promise<boolean> {
  try {
    const nav = self.navigator as Navigator & {
      gpu?: {
        requestAdapter?: (opts?: { powerPreference?: string }) => Promise<unknown>;
      };
    };
    if (!nav.gpu || typeof nav.gpu.requestAdapter !== 'function') {
      return false;
    }
    const adapter = (await nav.gpu.requestAdapter({
      powerPreference: 'high-performance',
    })) as
      | { isFallbackAdapter?: boolean; info?: { isFallbackAdapter?: boolean } }
      | null
      | undefined;
    if (!adapter) {
      return false;
    }
    if (adapter.isFallbackAdapter || adapter.info?.isFallbackAdapter) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function createFastSession(
  modelBytes: ArrayBuffer
): Promise<ort.InferenceSession> {
  const baseOptions: ort.InferenceSession.SessionOptions = {
    graphOptimizationLevel: 'all',
    enableCpuMemArena: true,
    enableMemPattern: true,
    executionMode: 'sequential',
  };

  // Fastest path: hardware WebGPU (typically ~0.6-2s per cutout on modern devices)
  if (await hasHardwareWebGPU()) {
    try {
      return await ort.InferenceSession.create(modelBytes, {
        ...baseOptions,
        executionProviders: ['webgpu'],
      });
    } catch {
      // Fall through cleanly to SIMD / multi-threaded WASM
    }
  }

  // Second path: multi-threaded SIMD WASM when cross-origin isolated
  ort.env.wasm.numThreads = PREFERRED_WASM_THREADS;
  try {
    return await ort.InferenceSession.create(modelBytes, {
      ...baseOptions,
      executionProviders: ['wasm'],
    });
  } catch {
    // Safe fallback for restricted iframes or CDN thread-worker restrictions
    if (PREFERRED_WASM_THREADS > 1) {
      ort.env.wasm.numThreads = 1;
      return await ort.InferenceSession.create(modelBytes, {
        ...baseOptions,
        executionProviders: ['wasm'],
      });
    }
    throw new Error('WASM session initialization failed');
  }
}

async function getOrCreateSession(
  emitStatus: boolean,
  runId?: number,
  onlyIfCached: boolean = false
): Promise<ort.InferenceSession | null> {
  if (cachedSession) return cachedSession;
  if (sessionPromise) {
    // A user may start removal while a silent pre-download is already running.
    // Attach this run to the existing download so its UI receives status/progress.
    if (emitStatus) {
      post({ type: 'status', runId, status: 'loadingModel' });
      if (runId !== undefined) {
        progressRunIds.add(runId);
        post({ type: 'progress', runId, percent: latestDownloadProgress });
      }
    }
    return sessionPromise;
  }

  if (onlyIfCached) {
    const cachedBytes = await readModelFromCache();
    if (!cachedBytes) return null;
    if (sessionPromise) return sessionPromise;

    sessionPromise = createFastSession(cachedBytes)
      .then((session) => {
        cachedSession = session;
        post({ type: 'ready' });
        return session;
      })
      .catch((err) => {
        sessionPromise = null;
        throw err;
      });
    return sessionPromise;
  }

  sessionPromise = (async () => {
    if (emitStatus) {
      post({ type: 'status', runId, status: 'loadingModel' });
      if (runId !== undefined) progressRunIds.add(runId);
    }
    const modelBytes = await fetchModelBytes(emitStatus, runId);
    const session = await createFastSession(modelBytes);
    cachedSession = session;
    post({ type: 'ready' });
    return session;
  })().catch((err) => {
    sessionPromise = null;
    throw err;
  });

  return sessionPromise;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'preload') {
    try {
      await getOrCreateSession(false, undefined, Boolean(data.onlyIfCached));
    } catch {
      // Preload failures are silent; real errors surface when user starts removal
    }
    return;
  }

  if (data.type !== 'process') return;

  const { runId } = data;
  let inputTensor: ort.Tensor | null = null;
  let outputs: Record<string, ort.Tensor> | null = null;

  try {
    const session = await getOrCreateSession(true, runId, false);
    if (!session) {
      throw new Error('Model session unavailable');
    }
    post({ type: 'status', runId, status: 'processing' });

    const size = data.size;
    inputTensor = new ort.Tensor('float32', data.imageData, [1, 3, size, size]);
    const inputName = session.inputNames[0] || 'input';

    outputs = await session.run({ [inputName]: inputTensor });

    const outputName = session.outputNames[0] || Object.keys(outputs)[0];
    const outputTensor = outputs[outputName];
    if (!outputTensor) {
      throw new Error('Model returned no output tensor');
    }

    const dims = outputTensor.dims;
    const maskHeight = dims.length >= 2 ? Number(dims[dims.length - 2]) : size;
    const maskWidth = dims.length >= 2 ? Number(dims[dims.length - 1]) : size;
    const expectedLen = maskWidth * maskHeight;
    const rawAny = outputTensor.data as ArrayLike<number>;
    if (!rawAny || rawAny.length < expectedLen) {
      throw new Error('Model returned an incomplete output mask');
    }
    const rawData =
      rawAny instanceof Float32Array && rawAny.length === expectedLen
        ? rawAny
        : Float32Array.from({ length: expectedLen }, (_, i) => Number(rawAny[i]));
    const mask = normalizeMaskToAlpha(rawData);

    post({ type: 'result', runId, mask, width: maskWidth, height: maskHeight }, [
      mask.buffer,
    ]);
  } catch (err) {
    post({ type: 'error', runId, code: classifyError(err) });
  } finally {
    if (inputTensor && typeof inputTensor.dispose === 'function') {
      inputTensor.dispose();
    }
    if (outputs) {
      for (const tensor of Object.values(outputs)) {
        if (tensor && typeof tensor.dispose === 'function') {
          tensor.dispose();
        }
      }
    }
  }
};
