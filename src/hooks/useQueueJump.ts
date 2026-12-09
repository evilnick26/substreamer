import { type FlashListRef } from '@shopify/flash-list';
import { useCallback, useEffect, useRef, useState } from 'react';
import { playbackSettingsStore } from '../store/playbackSettingsStore';
import type { Child } from '@/services/subsonicService';

/**
 * Scroll a queue to its active entry without modifying playback state.
 * Each queue presentation owns its own FlashList reference.
 */
export function useQueueJump(
  currentTrackIndex: number | null,
  queueLength: number,
  closeOpenRow: () => void,
  queueVisible = false,
  keepMounted = false,
) {
  const queueListRef = useRef<FlashListRef<Child>>(null);
  const autoCentreQueue = playbackSettingsStore((s) => s.autoCentreQueue);
  const [queueReady, setQueueReady] = useState(false);
  const autoJumpConsumed = useRef(false);

  const handleQueueLoad = useCallback(() => {
    setQueueReady(true);
  }, []);

  const canJumpToNowPlaying =
    currentTrackIndex != null &&
    Number.isInteger(currentTrackIndex) &&
    currentTrackIndex >= 0 &&
    currentTrackIndex < queueLength;

  const handleJumpToNowPlaying = useCallback(() => {
    if (
      currentTrackIndex == null ||
      !Number.isInteger(currentTrackIndex) ||
      currentTrackIndex < 0 ||
      currentTrackIndex >= queueLength
    ) {
      return;
    }

    closeOpenRow();

    void queueListRef.current?.scrollToIndex({
      index: currentTrackIndex,
      animated: true,
      viewPosition: 0.5,
    }).catch((error) => {
      console.warn('Unable to jump to now playing:', error);
    });
  }, [currentTrackIndex, queueLength, closeOpenRow]);

  useEffect(() => {
    if (!queueVisible) {
      autoJumpConsumed.current = false;
      if (!keepMounted) setQueueReady(false);
      return;
    }

    if (autoJumpConsumed.current || !queueReady) return;

    // Consume this opening even if automatic centring is disabled
    // or there is no valid active entry. Later playback changes
    // must not unexpectedly move the user's viewport.
    autoJumpConsumed.current = true;

    if (autoCentreQueue && canJumpToNowPlaying) {
      handleJumpToNowPlaying();
    }
  }, [
    queueVisible,
    queueReady,
    keepMounted,
    autoCentreQueue,
    canJumpToNowPlaying,
    handleJumpToNowPlaying,
  ]);

  return {
    queueListRef,
    handleQueueLoad,
    canJumpToNowPlaying,
    handleJumpToNowPlaying,
  };
}
