import styled from "@emotion/styled";
import { Switch } from "radix-ui";

export const Label = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-height: 40px;
  font-size: 0.9375rem;
  cursor: pointer;
`;

export const Track = styled(Switch.Root)`
  flex: none;
  width: 44px;
  height: 26px;
  padding: 3px;
  border: 0;
  border-radius: 999px;
  background: var(--edge);
  transition: background 0.15s;

  &[data-state="checked"] {
    background: var(--gradient);
  }
`;

export const Thumb = styled(Switch.Thumb)`
  display: block;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.15s;

  &[data-state="checked"] {
    transform: translateX(18px);
  }
`;
