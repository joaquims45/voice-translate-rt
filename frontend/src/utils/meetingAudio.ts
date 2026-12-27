export class NoAudioError extends Error {}

/** Options newer than the types of TypeScript. Browsers ignore unknown ones. */
interface MeetingMediaOptions extends DisplayMediaStreamOptions {
  systemAudio: "include";
  windowAudio: "window";
  selfBrowserSurface: "exclude";
  surfaceSwitching: "include";
  controller?: CaptureController;
}

interface CaptureController {
  setFocusBehavior: (behavior: "no-focus-change") => void;
}

/** Stay here instead of jumping to the meeting, to open the floating subtitles. */
function keepFocus(): CaptureController | undefined {
  const { CaptureController: Controller } = window as unknown as {
    CaptureController?: new () => CaptureController;
  };
  if (!Controller) return undefined;
  const controller = new Controller();
  controller.setFocusBehavior("no-focus-change");
  return controller;
}

/** Asks which tab, window or screen to listen to. */
export async function openMeetingAudio(): Promise<{
  stream: MediaStream;
  /** Whether the sound of this application is heard too. */
  hearsItself: boolean;
}> {
  const options: MeetingMediaOptions = {
    // The browser does not give audio alone. The image is never used, so ask for
    // as little as possible.
    video: { width: 320, height: 180, frameRate: 1 },
    audio: {
      // These are meant for microphones and damage other sounds.
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      restrictOwnAudio: true,
    } as MediaTrackConstraints,
    systemAudio: "include",
    windowAudio: "window",
    selfBrowserSurface: "exclude",
    surfaceSwitching: "include",
    controller: keepFocus(),
  };
  const stream = await navigator.mediaDevices.getDisplayMedia(options);
  const [audio] = stream.getAudioTracks();
  if (!audio) {
    stream.getTracks().forEach((track) => track.stop());
    throw new NoAudioError();
  }
  const surface = stream.getVideoTracks()[0]?.getSettings().displaySurface;
  const restricted = (audio.getSettings() as { restrictOwnAudio?: boolean }).restrictOwnAudio;
  return { stream, hearsItself: surface === "monitor" && !restricted };
}
