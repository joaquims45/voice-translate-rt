import { X } from "lucide-react";
import { Dialog as Radix } from "radix-ui";
import type { FC } from "react";

import IconButton from "@/components/IconButton";
import { Content, Description, Header, Overlay } from "./styled";
import type { DialogProps } from "./types";

const Dialog: FC<DialogProps> = ({ title, description, busy = false, onClose, children }) => (
  <Radix.Root open onOpenChange={(open) => !open && !busy && onClose()}>
    <Radix.Portal>
      <Overlay>
        <Content {...(description ? {} : { "aria-describedby": undefined })}>
          <Header>
            <Radix.Title>{title}</Radix.Title>
            <Radix.Close asChild>
              <IconButton label="Cerrar" disabled={busy}>
                <X size={20} />
              </IconButton>
            </Radix.Close>
          </Header>
          {description && <Description>{description}</Description>}
          {children}
        </Content>
      </Overlay>
    </Radix.Portal>
  </Radix.Root>
);

export { Actions } from "./styled";
export default Dialog;
