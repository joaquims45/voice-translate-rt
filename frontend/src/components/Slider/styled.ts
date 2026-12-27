import styled from "@emotion/styled";
import { Slider } from "radix-ui";

export const Root = styled(Slider.Root)`
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  height: 24px;
  touch-action: none;
  cursor: pointer;

  &[data-disabled] {
    cursor: default;
  }
`;

export const Track = styled(Slider.Track)`
  position: relative;
  flex: 1;
  height: 4px;
  border-radius: 999px;
  background: var(--surface-3);
`;

export const Range = styled(Slider.Range)`
  position: absolute;
  height: 100%;
  border-radius: 999px;
  background: var(--gradient);
`;

export const Thumb = styled(Slider.Thumb)`
  display: block;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--text);

  &[data-disabled] {
    visibility: hidden;
  }
`;
