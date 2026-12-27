import { Item, Root } from "./styled";
import type { SegmentedProps } from "./types";

function Segmented<T extends string>({
  label,
  value,
  options,
  disabled,
  onChange,
}: SegmentedProps<T>) {
  return (
    <Root
      aria-label={label}
      orientation="horizontal"
      value={value}
      disabled={disabled}
      onValueChange={(next) => onChange(next as T)}
    >
      {options.map((option) => (
        <Item key={option.value} value={option.value}>
          {option.label}
        </Item>
      ))}
    </Root>
  );
}

export default Segmented;
