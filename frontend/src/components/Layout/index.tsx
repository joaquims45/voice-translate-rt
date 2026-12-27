import { useEffect, useRef, type FC, type PropsWithChildren } from "react";
import { useLocation } from "react-router";

import ErrorBoundary from "@/components/ErrorBoundary";
import Navigation from "@/components/Navigation";
import NoticeBar from "@/components/NoticeBar";
import PlayerBar from "@/components/PlayerBar";
import UpdateNotice from "@/components/UpdateNotice";
import { APP_NAME } from "@/constants";
import { SECTIONS } from "@/routes";
import { Main, Shell, SkipLink } from "./styled";

const Layout: FC<PropsWithChildren> = ({ children }) => {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = SECTIONS.find(({ path }) => path === `/${pathname.split("/")[1]}`);
    document.title = section ? `${section.label} · ${APP_NAME}` : APP_NAME;
    main.current?.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Shell>
      <SkipLink
        href="#contenido"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        Saltar al contenido
      </SkipLink>
      <Navigation />
      <Main id="contenido" ref={main} tabIndex={-1}>
        {/* A new key per section, so that a failure does not outlive it. */}
        <ErrorBoundary key={pathname}>{children}</ErrorBoundary>
      </Main>
      <PlayerBar />
      <NoticeBar />
      <UpdateNotice />
    </Shell>
  );
};

export default Layout;
