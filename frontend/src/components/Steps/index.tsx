import type { FC } from "react";

import { STEPS } from "@/helpers/steps";
import { Item, List } from "./styled";
import type { StepsProps } from "./types";

const Steps: FC<StepsProps> = ({ current, compact }) => (
  <List aria-label="Etapas de la traducción" data-compact={compact}>
    {STEPS.map((step) => (
      <Item key={step} aria-current={step === current ? "step" : undefined}>
        {step}
      </Item>
    ))}
  </List>
);

export default Steps;
