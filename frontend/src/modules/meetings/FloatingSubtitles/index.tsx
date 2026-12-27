import createCache from "@emotion/cache";
import { CacheProvider } from "@emotion/react";
import { useEffect, useMemo, useRef, type FC } from "react";
import { createPortal } from "react-dom";

import { personName } from "@/helpers/meeting";
import { personColor } from "../personColor";
import { Panel, Waiting } from "./styled";
import type { FloatingSubtitlesProps } from "./types";

const LAST_LINES = 8;

const FloatingSubtitles: FC<FloatingSubtitlesProps> = ({ window: target, meeting, active }) => {
  const cache = useMemo(
    () => createCache({ key: "floating", container: target.document.head }),
    [target],
  );
  const end = useRef<HTMLDivElement>(null);
  const lines = meeting?.lines.slice(-LAST_LINES) ?? [];
  const last = lines.at(-1)?.id;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [last]);

  return createPortal(
    <CacheProvider value={cache}>
      <Panel aria-live="polite">
        {lines.length === 0 && (
          <Waiting>{active ? "Esperando que alguien hable…" : "No hay una reunión en curso."}</Waiting>
        )}
        {lines.map((line) => (
          <p key={line.id}>
            <b style={{ color: personColor(line.person) }}>
              {personName(meeting!.people, line.person)}
            </b>
            {line.target}
          </p>
        ))}
        <div ref={end} />
      </Panel>
    </CacheProvider>,
    target.document.body,
  );
};

export default FloatingSubtitles;
