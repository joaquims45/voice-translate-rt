import type { FC } from "react";

import { Label, Thumb, Track } from "./styled";
import type { SwitchProps } from "./types";

const Switch: FC<SwitchProps> = ({ label, checked, onChange }) => (
  <Label>
    <Track checked={checked} onCheckedChange={onChange}>
      <Thumb />
    </Track>
    {label}
  </Label>
);

export default Switch;
