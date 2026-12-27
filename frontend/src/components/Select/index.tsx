import { Check, ChevronDown } from "lucide-react";
import { Select as Radix } from "radix-ui";
import type { FC } from "react";

import { Content, Item, Trigger } from "./styled";
import type { SelectProps } from "./types";

// Radix reserves the empty value for "nothing chosen".
const EMPTY = " ";

const Select: FC<SelectProps> = ({ label, value, options, disabled, onChange }) => (
  <Radix.Root
    value={value || EMPTY}
    disabled={disabled}
    onValueChange={(next) => onChange(next === EMPTY ? "" : next)}
  >
    <Trigger aria-label={label}>
      <Radix.Value />
      <ChevronDown size={16} aria-hidden="true" />
    </Trigger>
    <Radix.Portal>
      <Content position="popper" sideOffset={6} collisionPadding={8}>
        <Radix.Viewport>
          {options.map((option) => (
            <Item key={option.value} value={option.value || EMPTY}>
              <Radix.ItemText>{option.label}</Radix.ItemText>
              <Radix.ItemIndicator>
                <Check size={16} color="var(--amber)" />
              </Radix.ItemIndicator>
            </Item>
          ))}
        </Radix.Viewport>
      </Content>
    </Radix.Portal>
  </Radix.Root>
);

export default Select;
