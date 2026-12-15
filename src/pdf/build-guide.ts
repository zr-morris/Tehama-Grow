/** Starts a Field Guide build in a Web Worker, falling back to the main thread if the worker can't start. */
import type { GuideMsg } from './guide.worker';
import type { GuideInput } from './guide-plan';

export interface GuideJob {
  promise: Promise<Blob>;
  cancel: () => void;
}

export class Cancelled extends Error {}

export function startGuide(g: GuideInput): GuideJob {
  let worker: Worker | null = null;
  let fail: (e: Error) => void = () => {};
  const stop = () => {
    worker?.terminate();
    worker = null;
  };
  const onMain = async () => (await import('./FieldGuide')).renderFieldGuidePdf(g);
  const promise = new Promise<Blob>((resolve, reject) => {
    fail = reject;
    let ready = false;
    try {
      worker = new Worker(new URL('./guide.worker.ts', import.meta.url), { type: 'module', name: 'field-guide' });
    } catch {
      onMain().then(resolve, reject);
      return;
    }
    worker.onmessage = (e: MessageEvent<GuideMsg>) => {
      const m = e.data;
      if (m.type === 'ready') {
        ready = true;
        return;
      }
      stop();
      if (m.type === 'done') resolve(m.blob);
      else reject(new Error(m.error));
    };
    worker.onerror = (e) => {
      e.preventDefault();
      stop();
      // Before "ready", the worker script failed to load (old browser, blocked worker): build here instead.
      // After it, the build itself failed, and retrying on the main thread would only freeze the page.
      if (ready) reject(new Error(e.message || 'The guide builder stopped unexpectedly.'));
      else onMain().then(resolve, reject);
    };
    worker.postMessage(g);
  });
  return {
    promise,
    cancel: () => {
      stop();
      fail(new Cancelled('cancelled'));
    },
  };
}
