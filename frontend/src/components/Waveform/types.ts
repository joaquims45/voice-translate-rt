export interface WaveformProps {
  /** Current volume, from 0 to 1. Asked on every frame. */
  read: () => number;
  active: boolean;
  height?: number;
}
