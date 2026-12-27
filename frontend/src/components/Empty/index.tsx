import type { FC } from "react";

import { Box } from "./styled";
import type { EmptyProps } from "./types";

const Empty: FC<EmptyProps> = ({ icon: Icon, title, children }) => (
  <Box>
    <Icon size={36} strokeWidth={1.5} aria-hidden="true" />
    <h2>{title}</h2>
    {children}
  </Box>
);

export default Empty;
