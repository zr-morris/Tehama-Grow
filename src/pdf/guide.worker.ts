/** Builds the Field Guide off the main thread, so the page stays responsive during a long build. */
import { renderFieldGuidePdf } from './FieldGuide';
import type { GuideInput } from './guide-plan';

export type GuideMsg = { type: 'ready' } | { type: 'done'; blob: Blob } | { type: 'error'; error: string };

const post = (m: GuideMsg) => self.postMessage(m);

self.onmessage = async (e: MessageEvent<GuideInput>) => {
  try {
    post({ type: 'done', blob: await renderFieldGuidePdf(e.data) });
  } catch (err) {
    console.error(err);
    post({ type: 'error', error: err instanceof Error ? err.message : String(err) });
  }
};

// Tells the page the worker loaded. Errors before this mean the worker couldn't start, so the page builds on the main thread instead.
post({ type: 'ready' });
