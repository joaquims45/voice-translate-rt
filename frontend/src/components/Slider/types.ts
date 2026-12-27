export interface SliderProps {
  label: string;
  value: number;
  max: number;
  step: number;
  /** The value in words, for screen readers. */
  text: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}
