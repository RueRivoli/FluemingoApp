/**
 * @file Unit tests for useSentencePlayback.
 *
 * Covers:
 * - play: seeks to the start, pauses at the end, once
 * - Loop: starts again at the end
 * - moveTo: goes to a time, then the video runs freely
 * - toggleSlow: half speed and back
 */
import { ref } from "vue";
import { useSentencePlayback, type PlayerControls } from "./useSentencePlayback";

function setup() {
  const player = { seekTo: jest.fn(), moveTo: jest.fn(), pause: jest.fn(), setPlaybackRate: jest.fn() };
  return { player, playback: useSentencePlayback(ref<PlayerControls | null>(player)) };
}

describe("useSentencePlayback", () => {
  it("plays the sentence then pauses", () => {
    const { player, playback } = setup();

    playback.play(3, 5);
    playback.handleTime(4.9);
    expect(player.seekTo).toHaveBeenCalledWith(3);
    expect(player.pause).not.toHaveBeenCalled();

    playback.handleTime(5.1);
    playback.handleTime(6);
    expect(player.pause).toHaveBeenCalledTimes(1);
  });

  it("starts again at the end when looping", () => {
    const { player, playback } = setup();
    playback.isLooping.value = true;

    playback.play(3, 5);
    playback.handleTime(5);

    expect(player.seekTo).toHaveBeenCalledTimes(2);
    expect(player.pause).not.toHaveBeenCalled();
  });

  it("goes to a time and no longer stops at the end of the sentence", () => {
    const { player, playback } = setup();

    playback.play(3, 5);
    playback.moveTo(4);
    playback.handleTime(6);

    expect(player.moveTo).toHaveBeenCalledWith(4);
    expect(player.pause).not.toHaveBeenCalled();
  });

  it("switches between half and normal speed", () => {
    const { player, playback } = setup();

    playback.toggleSlow();
    playback.toggleSlow();

    expect(player.setPlaybackRate.mock.calls).toEqual([[0.5], [1]]);
  });
});
