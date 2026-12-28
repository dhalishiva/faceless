import type {
  Narration,
  NarrationErrorCode,
  NarrationProgress,
  NarrationRequest,
  WorkerRequest,
  WorkerResponse,
} from './protocol';

export class NarrationError extends Error {
  constructor(
    readonly code: NarrationErrorCode,
    detail: string,
  ) {
    super(detail);
    this.name = 'NarrationError';
  }
}

/** Talks to the voice worker. One request runs at a time. */
export class Narrator {
  private worker: Worker | null = null;
  private nextId = 1;

  private getWorker(): Worker {
    this.worker ??= new Worker(new URL('./tts.worker.ts', import.meta.url), { type: 'module', name: 'storyloop-voice' });
    return this.worker;
  }

  generate(
    request: NarrationRequest,
    onProgress: (progress: NarrationProgress) => void,
    signal: AbortSignal,
  ): Promise<Narration> {
    const worker = this.getWorker();
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const send = (message: WorkerRequest) => worker.postMessage(message);
      const cancel = () => send({ type: 'cancel' });
      const finish = () => {
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onCrash);
        signal.removeEventListener('abort', cancel);
      };
      const onMessage = ({ data }: MessageEvent<WorkerResponse>) => {
        if (data.id !== id) return;
        if (data.type === 'progress') {
          onProgress(data.progress);
          return;
        }
        finish();
        if (data.type === 'done') resolve(data.narration);
        else if (data.type === 'cancelled') reject(new DOMException('Cancelled', 'AbortError'));
        else reject(new NarrationError(data.code, data.detail));
      };
      const onCrash = (event: ErrorEvent) => {
        finish();
        this.dispose();
        reject(new NarrationError('unknown', event.message));
      };
      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onCrash);
      signal.addEventListener('abort', cancel);
      send({ type: 'generate', id, request });
    });
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
  }
}
