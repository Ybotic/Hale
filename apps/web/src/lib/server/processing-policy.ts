export const MAX_PROCESSING_ATTEMPTS = 5;

function enabled(value: string | undefined) {
  return value === "true" || value === "1";
}

// How recently the worker must have checked in to count as online. A continuous worker beats every
// 10s; a scheduled worker (Vercel cron) checks in once per run, so set this above the cron interval.
export function workerOnlineWindowMs(value = process.env.WORKER_ONLINE_WINDOW_MS) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 15_000 ? parsed : 45_000;
}

export function workerOnline(lastSeen: number | null, now = Date.now()) {
  return lastSeen !== null && now - lastSeen < workerOnlineWindowMs();
}

export function localGpuEnabled(value = process.env.LOCAL_WHISPER_GPU) {
  return enabled(value);
}

export function transcriptionOnlyEnabled(transcriptionOnly = process.env.TRANSCRIPTION_ONLY) {
  return enabled(transcriptionOnly);
}

export function speakerIdentificationConfigured(input: {
  transcriptionOnly: boolean;
  pyannoteConfigured: boolean;
  audioOriginConfigured: boolean;
}) {
  return !input.transcriptionOnly && input.pyannoteConfigured && input.audioOriginConfigured;
}

export function processingFailureOutcome(input: {
  attempts: number;
  retryable: boolean;
  now: number;
  maxAttempts?: number;
}) {
  const attempts = input.attempts + 1;
  const failed = !input.retryable || attempts >= (input.maxAttempts ?? MAX_PROCESSING_ATTEMPTS);
  const delay = Math.min(5_000 * (2 ** Math.max(0, attempts - 1)), 60_000);
  return {
    attempts,
    state: failed ? "failed" as const : "queued" as const,
    nextAttemptAt: failed ? 0 : input.now + delay,
  };
}
