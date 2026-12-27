import styled from "@emotion/styled";

export const Card = styled.article`
  display: grid;
  gap: 16px;
  height: 100%;
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);

  &[data-current="true"] {
    border-color: var(--amber);
  }
`;

export const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;

  > div {
    min-width: 0;
  }

  h2 {
    overflow: hidden;
    font-size: 1.0625rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  p {
    color: var(--muted);
    font-size: 0.8125rem;
  }
`;

export const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;

  > :last-child:not(:only-child) {
    margin-left: auto;
  }
`;
