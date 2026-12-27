import styled from "@emotion/styled";

export const Grid = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr));
  gap: 14px;
`;

export const Hint = styled.p`
  margin-bottom: 20px;
  color: var(--muted);
`;
