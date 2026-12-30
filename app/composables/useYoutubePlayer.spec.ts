/**
 * @file Unit tests for useYoutubePlayer and loadYoutubeIframeApi.
 *
 * Covers:
 * - Loading: injects the API script once, reuses window.YT, keeps an existing
 *   ready callback, rejects (and allows a retry) when the script fails
 * - Player: attached to the iframe, currentTime polled once ready
 * - seekTo: seeks and plays once ready, ignored before
 * - pause: pauses once ready, ignored before
 * - moveTo: seeks and stays paused; waits for the player; a video that
 *   never played is started muted, then paused
 * - setPlaybackRate: sets the speed once ready, ignored before
 * - loadError set when the API cannot load
 * - Cleanup: polling stopped and player destroyed on unmount
 */
import { defineComponent, h, ref } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import {
  loadYoutubeIframeApi,
  resetYoutubeIframeApiForTests,
  TIME_POLL_INTERVAL_MS,
  PRIME_TIMEOUT_MS,
  useYoutubePlayer,
  YOUTUBE_IFRAME_API_SRC,
  type UseYoutubePlayerReturn,
  type YoutubeIframeApi,
  type YoutubePlayer,
} from "./useYoutubePlayer";

const playerMock: jest.Mocked<YoutubePlayer> = {
  getCurrentTime: jest.fn(() => 0),
  seekTo: jest.fn(),
  playVideo: jest.fn(),
  pauseVideo: jest.fn(),
  setPlaybackRate: jest.fn(),
  getPlayerState: jest.fn(() => 2),
  mute: jest.fn(),
  unMute: jest.fn(),
  isMuted: jest.fn(() => false),
  destroy: jest.fn(),
};
let triggerReady: () => void = () => undefined;
let triggerState: (state: number) => void = () => undefined;
const PlayerConstructor = jest.fn(
  (_frame: HTMLIFrameElement, options: ConstructorParameters<YoutubeIframeApi["Player"]>[1]) => {
    triggerReady = options.events.onReady;
    triggerState = (data) => options.events.onStateChange?.({ data });
    return playerMock;
  },
);

/** Installs a fake window.YT, as if the API script had already run. */
function installApi() {
  window.YT = { Player: PlayerConstructor as unknown as NonNullable<typeof window.YT>["Player"] };
}

const scriptTags = () =>
  document.head.querySelectorAll(`script[src="${YOUTUBE_IFRAME_API_SRC}"]`);

/** Mounts a host component rendering an iframe and using the composable. */
function mountHost() {
  let api!: UseYoutubePlayerReturn;
  const Host = defineComponent({
    setup() {
      const frame = ref<HTMLIFrameElement | null>(null);
      api = useYoutubePlayer(frame);
      return () => h("iframe", { ref: frame });
    },
  });
  const wrapper = mount(Host);
  return { wrapper, api: () => api };
}

beforeEach(() => {
  jest.clearAllMocks();
  delete window.YT;
  delete window.onYouTubeIframeAPIReady;
  document.head.innerHTML = "";
  resetYoutubeIframeApiForTests();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("loadYoutubeIframeApi", () => {
  it("resolves at once when the API is already there", async () => {
    installApi();

    await expect(loadYoutubeIframeApi()).resolves.toBe(window.YT);
    expect(scriptTags()).toHaveLength(0);
  });

  it("injects the script once and resolves when YouTube calls back", async () => {
    const first = loadYoutubeIframeApi();
    const second = loadYoutubeIframeApi();

    expect(scriptTags()).toHaveLength(1);
    installApi();
    window.onYouTubeIframeAPIReady?.();

    await expect(first).resolves.toBe(window.YT);
    expect(second).toBe(first);
  });

  it("still calls a ready callback registered before", async () => {
    const previous = jest.fn();
    window.onYouTubeIframeAPIReady = previous;
    const loading = loadYoutubeIframeApi();

    installApi();
    window.onYouTubeIframeAPIReady?.();
    await loading;

    expect(previous).toHaveBeenCalled();
  });

  it("rejects when the script fails, and tries again next time", async () => {
    const loading = loadYoutubeIframeApi();
    (scriptTags()[0] as HTMLScriptElement).onerror?.(new Event("error"));

    await expect(loading).rejects.toThrow("could not be loaded");
    loadYoutubeIframeApi();
    expect(scriptTags()).toHaveLength(2);
  });
});

describe("useYoutubePlayer", () => {
  it("attaches a player to the iframe", async () => {
    installApi();
    const { wrapper } = mountHost();
    await flushPromises();

    expect(PlayerConstructor).toHaveBeenCalledWith(wrapper.element, expect.any(Object));
  });

  it("polls the current time once the player is ready", async () => {
    jest.useFakeTimers();
    installApi();
    const { api } = mountHost();
    await flushPromises();

    playerMock.getCurrentTime.mockReturnValue(12.5);
    triggerReady();
    expect(api().isReady.value).toBe(true);
    expect(api().currentTime.value).toBe(12.5);

    playerMock.getCurrentTime.mockReturnValue(13);
    jest.advanceTimersByTime(TIME_POLL_INTERVAL_MS);
    expect(api().currentTime.value).toBe(13);
  });

  it("seeks and plays from the given time once ready", async () => {
    installApi();
    const { api } = mountHost();
    await flushPromises();
    triggerReady();

    api().seekTo(42);

    expect(playerMock.seekTo).toHaveBeenCalledWith(42, true);
    expect(playerMock.playVideo).toHaveBeenCalled();
    expect(api().currentTime.value).toBe(42);
  });

  it("ignores seekTo before the player is ready", async () => {
    installApi();
    const { api } = mountHost();
    await flushPromises();

    api().seekTo(42);

    expect(playerMock.seekTo).not.toHaveBeenCalled();
  });

  it("pauses the video once ready", async () => {
    installApi();
    const { api } = mountHost();
    await flushPromises();
    triggerReady();

    api().pause();

    expect(playerMock.pauseVideo).toHaveBeenCalled();
  });

  it("ignores pause before the player is ready", async () => {
    installApi();
    const { api } = mountHost();
    await flushPromises();

    api().pause();

    expect(playerMock.pauseVideo).not.toHaveBeenCalled();
  });

  it("reports an API that cannot load", async () => {
    const { api } = mountHost();
    (scriptTags()[0] as HTMLScriptElement).onerror?.(new Event("error"));
    await flushPromises();

    expect(api().loadError.value?.message).toContain("could not be loaded");
  });

  it("stops polling and destroys the player on unmount", async () => {
    jest.useFakeTimers();
    installApi();
    const { wrapper } = mountHost();
    await flushPromises();
    triggerReady();

    wrapper.unmount();
    playerMock.getCurrentTime.mockClear();
    jest.advanceTimersByTime(TIME_POLL_INTERVAL_MS * 4);

    expect(playerMock.destroy).toHaveBeenCalled();
    expect(playerMock.getCurrentTime).not.toHaveBeenCalled();
  });
});

describe("moveTo", () => {
  const UNSTARTED = -1;
  const PLAYING = 1;

  async function mountReady() {
    installApi();
    const { api } = mountHost();
    await flushPromises();
    triggerReady();
    return api();
  }

  it("seeks without playing", async () => {
    const api = await mountReady();

    api.moveTo(12);

    expect(playerMock.seekTo).toHaveBeenCalledWith(12, true);
    expect(playerMock.playVideo).not.toHaveBeenCalled();
    expect(playerMock.pauseVideo).toHaveBeenCalled();
    expect(api.currentTime.value).toBe(12);
  });

  it("waits for the player", async () => {
    installApi();
    const { api } = mountHost();
    api().moveTo(12);
    await flushPromises();
    expect(playerMock.seekTo).not.toHaveBeenCalled();

    triggerReady();

    expect(playerMock.seekTo).toHaveBeenCalledWith(12, true);
  });

  it("starts a video that never played, muted, and pauses it at the right time", async () => {
    playerMock.getPlayerState.mockReturnValueOnce(UNSTARTED);
    const api = await mountReady();

    api.moveTo(12);
    expect(playerMock.mute).toHaveBeenCalled();
    expect(playerMock.playVideo).toHaveBeenCalled();
    expect(playerMock.pauseVideo).not.toHaveBeenCalled();

    triggerState(PLAYING);
    expect(playerMock.pauseVideo).toHaveBeenCalledTimes(1);
    expect(playerMock.unMute).toHaveBeenCalledTimes(1);

    // The viewer presses play: nothing pauses it any more.
    triggerState(PLAYING);
    expect(playerMock.pauseVideo).toHaveBeenCalledTimes(1);
  });

  it("keeps the sound off when the viewer had muted the video", async () => {
    playerMock.getPlayerState.mockReturnValueOnce(UNSTARTED);
    playerMock.isMuted.mockReturnValueOnce(true);
    const api = await mountReady();

    api.moveTo(12);
    triggerState(PLAYING);

    expect(playerMock.unMute).not.toHaveBeenCalled();
  });

  it("plays with the sound when asked to while it is starting", async () => {
    playerMock.getPlayerState.mockReturnValueOnce(UNSTARTED);
    const api = await mountReady();

    api.moveTo(12);
    api.seekTo(12);
    triggerState(PLAYING);

    expect(playerMock.unMute).toHaveBeenCalled();
    expect(playerMock.pauseVideo).not.toHaveBeenCalled();
  });

  it("gives up when the browser does not start the video", async () => {
    playerMock.getPlayerState.mockReturnValueOnce(UNSTARTED);
    const api = await mountReady();
    jest.useFakeTimers();

    api.moveTo(12);
    jest.advanceTimersByTime(PRIME_TIMEOUT_MS);
    triggerState(PLAYING);

    expect(playerMock.unMute).toHaveBeenCalled();
    expect(playerMock.pauseVideo).not.toHaveBeenCalled();
  });
});

describe("setPlaybackRate", () => {
  it("changes the speed once the player is ready, not before", async () => {
    installApi();
    const { api } = mountHost();
    await flushPromises();

    api().setPlaybackRate(0.5);
    expect(playerMock.setPlaybackRate).not.toHaveBeenCalled();

    triggerReady();
    api().setPlaybackRate(0.5);
    expect(playerMock.setPlaybackRate).toHaveBeenCalledWith(0.5);
  });
});
