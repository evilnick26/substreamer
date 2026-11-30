import { useEffect, useRef } from 'react';
import { restorePersistedQueueAfterBoot } from '../services/playerService';
import { awaitKvHydration } from '../store/persistence/rehydrate';

/**
 * Restore the persisted queue once startup is eligible and persisted
 * playback settings are available.
 *
 * Waiting for KV hydration prevents restoration from interpreting
 * default playback settings as the user's persisted preferences (#99).
 */
export function useDeferredQueueRestore(eligible: boolean): void {
  const startedRef = useRef(false);

  useEffect(() => {
    if (!eligible || startedRef.current) {
      return;
    }

    let cancelled = false;

    void (async () => {
      await awaitKvHydration();

      if (cancelled || startedRef.current) {
        return;
      }

      startedRef.current = true;
      restorePersistedQueueAfterBoot();
    })();

    return () => {
      cancelled = true;
    };
  }, [eligible]);
}
