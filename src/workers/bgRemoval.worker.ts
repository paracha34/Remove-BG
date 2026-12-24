import * as ort from 'onnxruntime-web';
import { normalizeMaskToAlpha } from '../utils/imageMath';
import type { ErrorCode, WorkerRequest, WorkerResponse } from '../types';

const MODEL_URL =
  'https://huggingface.co/briaai/RMBG-1.4/resolve/main/onnx/model_quantized.onnx';
const MODEL_CACHE_NAME = 'bg-remover-model-v1';

// Load the pinned ONNX Runtime WASM assets from jsDelivr. Keeping the large
// .wasm binary out of /public avoids Cloudflare Pages' per-file asset limit.
ort.env.wasm.wasmPaths =
  'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
// Single-threaded WASM works reliably without COOP/COEP headers in iframes
ort.env.wasm.numThreads = 1;
ort.env.wasm.proxy = false;

let sessionPromise: Promise<ort.InferenceSession> | null = null;
let cachedSession: ort.InferenceSession | null = null;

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

async function fetchModelBytes(): Promise<ArrayBuffer> {
  // Check browser Cache API first (only model weights are ever cached, never images)
  if ('caches' in self) {
    try {
      const cache = await caches.open(MODEL_CACHE_NAME);
      const cached = await cache.match(MODEL_URL);
      if (cached && cached.ok) {
        const cachedBytes = await cached.arrayBuffer();
        // Reject truncated/corrupted partial downloads (>10 MB expected for RMBG-1.4)
        if (cachedBytes.byteLength > 10_000_000) {
          return cachedBytes;
        }
        await cache.delete(MODEL_URL);
      }
    } catch {
      // Cache API may be restricted in private browsing; continue with network fetch
    }
  }

  const response = await fetch(MODEL_URL, {
    mode: 'cors',
    credentials: 'omit',
  });

  if (!response.ok) {
    throw new Error(`Model download failed with status ${response.status}`);
  }

  const contentLengthHeader = response.headers.get('content-length');
  const totalBytes = contentLengthHeader ? parseInt(contentLengthHeader, 10) : 0;
  const hasMeasurableTotal = Number.isFinite(totalBytes) && totalBytes > 0;

  let bytes: ArrayBuffer;

  if (response.body) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    let lastReported = -1;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        if (hasMeasurableTotal) {
          const percent = Math.max(
            0,
            Math.min(100, Math.floor((received / totalBytes) * 100))
          );
          if (percent !== lastReported) {
            lastReported = percent;
            post({ type: 'progress', percent });
          }
        }
      }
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

  // Persist model in Cache API for future visits (best-effort)
  if ('caches' in self) {
    try {
      const cache = await caches.open(MODEL_CACHE_NAME);
      await cache.put(
        MODEL_URL,
        new Response(bytes.slice(0), {
          headers: { 'Content-Type': 'application/octet-stream' },
        })
      );
    } catch {
      // Ignore quota or private-mode cache write errors
    }
  }

  return bytes;
}

async function hasWebGPUAdapter(): Promise<boolean> {
  try {
    const nav = self.navigator as Navigator & {
      gpu?: { requestAdapter?: () => Promise<unknown | null> };
    };
    if (!nav.gpu || typeof nav.gpu.requestAdapter !== 'function') {
      return false;
    }
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

async function getSession(): Promise<ort.InferenceSession> {
  if (cachedSession) return cachedSession;
  if (sessionPromise) return sessionPromise;

  sessionPromise = (async () => {
    post({ type: 'status', status: 'loadingModel' });
    const modelBytes = await fetchModelBytes();

    const tryWebGPU = await hasWebGPUAdapter();
    let session: ort.InferenceSession;

    if (tryWebGPU) {
      try {
        session = await ort.InferenceSession.create(modelBytes, {
          executionProviders: ['webgpu', 'wasm'],
          graphOptimizationLevel: 'all',
        });
      } catch {
        // Gracefully fall back to WASM if WebGPU session init fails
        session = await ort.InferenceSession.create(modelBytes, {
          executionProviders: ['wasm'],
          graphOptimizationLevel: 'all',
        });
      }
    } else {
      session = await ort.InferenceSession.create(modelBytes, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
      });
    }

    cachedSession = session;
    return session;
  })().catch((err) => {
    sessionPromise = null;
    throw err;
  });

  return sessionPromise;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const data = event.data;
  if (!data || data.type !== 'process') return;

  const { runId } = data;
  let inputTensor: ort.Tensor | null = null;
  let outputs: Record<string, ort.Tensor> | null = null;

  try {
    const session = await getSession();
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
