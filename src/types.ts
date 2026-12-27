export type Status =
  | 'idle'
  | 'selected'
  | 'loadingModel'
  | 'processing'
  | 'done'
  | 'error';

export type ErrorCode = 'type' | 'size' | 'decode' | 'model' | 'memory';

export interface AppState {
  status: Status;
  file?: File;
  originalUrl?: string;
  originalWidth?: number;
  originalHeight?: number;
  resultBlob?: Blob;
  processingDurationMs?: number;
  resultUrl?: string;
  modelProgress?: number; // 0 to 100 while downloading model
  error?: ErrorCode;
  errorSource?: 'upload' | 'selected';
}

export type WorkerRequest =
  | { type: 'preload'; onlyIfCached?: boolean }
  | { type: 'process'; runId: number; imageData: Float32Array; size: number };

export type WorkerResponse =
  | { type: 'status'; runId?: number; status: 'loadingModel' | 'processing' }
  | { type: 'progress'; runId?: number; percent: number }
  | { type: 'ready' }
  | {
      type: 'result';
      runId: number;
      mask: Uint8ClampedArray;
      width: number;
      height: number;
    }
  | { type: 'error'; runId?: number; code: ErrorCode };
