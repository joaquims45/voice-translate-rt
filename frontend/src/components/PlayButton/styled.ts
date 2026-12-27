import styled from "@emotion/styled";

export const Circle = styled.button`
  display: inline-grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex: none;
  border: 0;
  border-radius: 50%;
  background: var(--text);
  color: var(--bg);
  transition: transform 0.15s;

  &:hover {
    transform: scale(1.06);
  }
`;
