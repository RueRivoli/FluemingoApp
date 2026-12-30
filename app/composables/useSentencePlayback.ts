import { ref, type Ref } from "vue";

/** What VideoPlayer exposes. */
export interface PlayerControls {
  seekTo: (seconds: number) => void;
  moveTo: (seconds: number) => void;
  pause: () => void;
  setPlaybackRate: (rate: number) => void;
}

export const SLOW_RATE = 0.5;
const NORMAL_RATE = 1;

export interface UseSentencePlaybackReturn {
  /** Plays the sentence again and again */
  isLooping: Ref<boolean>;
  isSlow: Ref<boolean>;
  /** Plays from start to end, then pauses (or starts again when looping) */
  play: (start: number, end: number) => void;
  /** Pauses the video at a time and lets it run freely from there */
  moveTo: (seconds: number) => void;
  toggleSlow: () => void;
  /** To call each time the video reports its time */
  handleTime: (seconds: number) => void;
}

/**
 * Plays a single sentence of the video.
 * @param player - Template ref of the VideoPlayer
 */
export function useSentencePlayback(
  player: Ref<PlayerControls | null>,
): UseSentencePlaybackReturn {
  const isLooping = ref(false);
  const isSlow = ref(false);
  let range: { start: number; end: number } | null = null;

  function play(start: number, end: number) {
    range = { start, end };
    player.value?.seekTo(start);
  }

  function moveTo(seconds: number) {
    range = null;
    player.value?.moveTo(seconds);
  }

  function toggleSlow() {
    isSlow.value = !isSlow.value;
    player.value?.setPlaybackRate(isSlow.value ? SLOW_RATE : NORMAL_RATE);
  }

  function handleTime(seconds: number) {
    if (!range || seconds < range.end) return;
    if (isLooping.value) {
      player.value?.seekTo(range.start);
      return;
    }
    player.value?.pause();
    range = null;
  }

  return { isLooping, isSlow, play, moveTo, toggleSlow, handleTime };
}
