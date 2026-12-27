import { useId, type FC } from "react";

import { Box, ErrorText, Label } from "./styled";
import type { TextFieldProps } from "./types";

const TextField: FC<TextFieldProps> = ({ label, hideLabel, error, icon, ...props }) => {
  const errorId = useId();
  return (
    <Label>
      <span className={hideLabel ? "sr-only" : undefined}>{label}</span>
      <Box>
        {icon}
        <input
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          autoComplete="off"
          {...props}
        />
      </Box>
      {error && <ErrorText id={errorId}>{error}</ErrorText>}
    </Label>
  );
};

export default TextField;
