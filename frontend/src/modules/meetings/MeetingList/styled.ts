import styled from "@emotion/styled";

export const Section = styled.section`
  margin-top: 48px;

  h2 {
    margin-bottom: 12px;
    font-size: 1.125rem;
  }
`;

export const Row = styled.li`
  display: flex;
  align-items: center;
  gap: 8px;
  border-top: 1px solid var(--line);

  a {
    flex: 1;
    min-width: 0;
    padding: 14px 0;
    color: var(--text);
    text-decoration: none;
  }

  a:hover {
    color: var(--amber);
  }

  small {
    display: block;
    overflow: hidden;
    color: var(--muted);
    font-size: 0.875rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;
