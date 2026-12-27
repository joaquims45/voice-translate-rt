import type { FC } from "react";

import { Range, Root, Thumb, Track } from "./styled";
import type { SliderProps } from "./types";

const Slider: FC<SliderProps> = ({ label, value, max, step, text, disabled, onChange }) => (
  <Root
    value={[value]}
    max={max}
    step={step}
    disabled={disabled}
    onValueChange={([next]) => onChange(next!)}
  >
    <Track>
      <Range />
    </Track>
    <Thumb aria-label={label} aria-valuetext={text} />
  </Root>
);

export default Slider;
