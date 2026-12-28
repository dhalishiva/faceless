/**
 * Kokoro 82M (Apache-2.0), 8-bit, pinned to an exact revision and checksum so a
 * change on the model host can never silently change what visitors run.
 * The VITE_ overrides exist for local testing against another copy.
 */
const REVISION = 'dd4401a9add81ac692d20e240d22ec9dda82cc29';

export const MODEL = {
  url:
    import.meta.env.VITE_MODEL_URL ??
    `https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped/resolve/${REVISION}/onnx/model_quantized.onnx`,
  sha256:
    import.meta.env.VITE_MODEL_SHA256 ??
    'c0c02b3299fd97c34ea92a98e6d41eaa1a739c8f77bf685aac34bd7b34c1132c',
  bytes: 92_361_055,
  cacheName: 'storyloop-model-v1',
} as const;

export const MODEL_SAMPLE_RATE = 24_000;
/** Longest phoneme sequence the model accepts, padding excluded. */
export const MODEL_MAX_TOKENS = 510;
export const MODEL_SIZE_LABEL = '92 MB';
