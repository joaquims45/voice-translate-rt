import styled from "@emotion/styled";

export const Label = styled.label`
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
  min-width: 0;
  font-size: 0.875rem;
  font-weight: 560;
`;

export const Box = styled.span`
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid var(--edge);
  border-radius: 14px;
  background: var(--bg);
  color: var(--muted);

  &:focus-within {
    outline: 2px solid var(--amber);
    outline-offset: 1px;
  }

  input {
    flex: 1;
    min-width: 0;
    padding: 0;
    border: 0;
    outline: none;
    background: none;
    color: var(--text);
    font-size: 1rem;
    font-weight: 400;
  }

  input::placeholder {
    color: var(--muted);
  }
`;

export const ErrorText = styled.span`
  color: var(--danger);
  font-weight: 400;
`;
