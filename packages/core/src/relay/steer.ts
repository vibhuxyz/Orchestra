import type { RelayOptions } from "./types.ts";

export interface Steer {
  readonly signal: AbortSignal;
  readonly wasSteered: () => boolean;
  readonly dispose: () => void;
}

export function steerFor(signal: AbortSignal | undefined, onRetarget: RelayOptions["onRetarget"]): Steer {
  const steering = new AbortController();
  const dispose = onRetarget?.(() => steering.abort()) ?? (() => undefined);
  return {
    signal: signal ? AbortSignal.any([signal, steering.signal]) : steering.signal,
    wasSteered: () => steering.signal.aborted && signal?.aborted !== true,
    dispose,
  };
}
