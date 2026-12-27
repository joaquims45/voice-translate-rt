import type { FC } from "react";

import { Container, Header } from "./styled";
import type { PageProps } from "./types";

const Page: FC<PageProps> = ({ title, description, actions, children }) => (
  <Container>
    <Header>
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions}
    </Header>
    {children}
  </Container>
);

export default Page;
