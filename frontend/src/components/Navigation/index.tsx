import type { FC } from "react";

import Logo from "@/components/Logo";
import { APP_NAME } from "@/constants";
import { useAppContext } from "@/context";
import { SECTIONS } from "@/routes";
import { Bar, Brand, Item, Links, Status } from "./styled";

const Navigation: FC = () => {
  const { ready } = useAppContext();
  return (
    <Bar aria-label="Secciones">
      <Brand>
        <Logo />
        <span>{APP_NAME}</span>
      </Brand>
      <Links>
        {SECTIONS.map(({ path, label, icon: Icon }) => (
          <li key={path}>
            <Item to={path} end={path === "/"}>
              <Icon size={20} aria-hidden="true" />
              {label}
            </Item>
          </li>
        ))}
      </Links>
      <Status role="status" data-ready={ready}>
        {ready ? "Modelos listos" : "Cargando modelos"}
      </Status>
    </Bar>
  );
};

export default Navigation;
