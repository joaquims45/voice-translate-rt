import styled from "@emotion/styled";

export const Form = styled.form`
  display: flex;
  align-items: start;
  gap: 10px;

  button {
    min-height: 44px;
  }
`;

export const Terms = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const Term = styled.li`
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  padding-left: 14px;
  border-radius: 999px;
  background: var(--surface-3);
  font-size: 0.9375rem;

  > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  button {
    width: 34px;
    height: 34px;
  }
`;

export const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  color: var(--muted);
  font-size: 0.875rem;

  > p {
    flex: 1;
  }
`;
