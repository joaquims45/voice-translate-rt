import styled from "@emotion/styled";

export const Progress = styled.p`
  margin-top: 4px;
  color: var(--muted);
  font-size: 0.875rem;
`;

export const Body = styled.div`
  display: grid;
  gap: 18px;
  margin-top: 20px;
`;

export const Consent = styled.label`
  display: flex;
  align-items: start;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 14px;
  background: var(--surface-2);
  cursor: pointer;

  input {
    flex: none;
    width: 20px;
    height: 20px;
    margin: 2px 0 0;
    accent-color: var(--coral);
  }
`;

export const Script = styled.blockquote`
  margin: 0;
  padding: 14px 16px;
  border-radius: 14px;
  background: var(--surface-2);
  font-size: 1.0625rem;
`;

export const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
`;

export const Sample = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border-radius: 14px;
  background: var(--surface-2);

  p + p {
    color: var(--muted);
    font-size: 0.875rem;
  }
`;

export const ErrorText = styled.p`
  color: var(--danger);
`;
