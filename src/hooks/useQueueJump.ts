import { type FlashListRef } from '@shopify/flash-list';
import { useCallback, useRef } from 'react';
import type { Child } from '@/services/subsonicService';

/**
 * Scroll a queue to its active entry without modifying playback state.
 * Each queue presentation owns its own FlashList reference.
 */
export function useQueueJump(
  currentTrackIndex: number | null,
  queueLength: number,
  closeOpenRow: () => void,
) {
  const queueListRef = useRef<FlashListRef<Child>>(null);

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

  return {
    queueListRef,
    canJumpToNowPlaying,
    handleJumpToNowPlaying,
  };
}
