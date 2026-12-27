import styled from "@emotion/styled";

export const Day = styled.section`
  margin-top: 28px;

  h2 {
    margin-bottom: 12px;
    color: var(--muted);
    font-size: 0.9375rem;
    font-weight: 560;
    letter-spacing: 0;
  }

  ol {
    display: grid;
    gap: 12px;
  }

  /* Long histories only draw what is on screen. */
  li {
    content-visibility: auto;
    contain-intrinsic-size: auto 150px;
  }
`;
