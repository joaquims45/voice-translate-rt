import type { FC } from "react";

import { Base } from "./styled";
import type { ButtonProps } from "./types";

const Button: FC<ButtonProps> = ({ variant = "secondary", type = "button", ...props }) => (
  <Base variant={variant} type={type} {...props} />
);

export default Button;
