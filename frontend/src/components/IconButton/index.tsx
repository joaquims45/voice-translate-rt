import type { FC } from "react";

import { Base } from "./styled";
import type { IconButtonProps } from "./types";

const IconButton: FC<IconButtonProps> = ({ label, ...props }) => (
  <Base type="button" aria-label={label} title={label} {...props} />
);

export default IconButton;
