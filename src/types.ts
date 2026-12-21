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
  resultUrl?: string;
  modelProgress?: number; // 0 to 100 while downloading model
  error?: ErrorCode;
  errorSource?: 'upload' | 'selected';
}

export type WorkerRequest = {
  type: 'process';
  imageData: Float32Array;
  size: number;
};

export type WorkerResponse =
  | { type: 'status'; status: 'loadingModel' | 'processing' }
  | { type: 'progress'; percent: number }
  | { type: 'result'; mask: Uint8ClampedArray; width: number; height: number }
  | { type: 'error'; code: ErrorCode };
