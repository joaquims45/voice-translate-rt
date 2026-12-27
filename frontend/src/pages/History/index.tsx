import { History as HistoryIcon, Search, SearchX, Trash2, TriangleAlert } from "lucide-react";
import { useMemo, useState, type FC } from "react";
import { Link } from "react-router";

import Button from "@/components/Button";
import ConfirmDialog from "@/components/ConfirmDialog";
import Empty from "@/components/Empty";
import IconButton from "@/components/IconButton";
import Page from "@/components/Page";
import TextField from "@/components/TextField";
import TurnCard from "@/components/TurnCard";
import { useAppContext } from "@/context";
import { groupByDay, searchEntries } from "@/helpers/history";
import { useHistory } from "@/hooks/apps/useHistory";
import { clearEntries, deleteEntry } from "@/services/historyDb";
import { playback } from "@/services/playback";
import { Day } from "./styled";

const History: FC = () => {
  const { settings } = useAppContext();
  const { entries, failed } = useHistory();
  const [query, setQuery] = useState("");
  /** The id of one, or "all". */
  const [deleting, setDeleting] = useState("");

  const days = useMemo(() => groupByDay(searchEntries(entries ?? [], query)), [entries, query]);

  async function remove() {
    const playing = playback.getState().track?.id;
    if (playing && (deleting === playing || deleting === "all")) playback.close();
    try {
      await (deleting === "all" ? clearEntries() : deleteEntry(deleting));
    } catch {
      throw new Error("No se pudo borrar del historial.");
    }
  }

  let content = null;
  if (failed) {
    content = (
      <Empty icon={TriangleAlert} title="No se pudo abrir el historial">
        <p>El navegador no permite guardar datos. Puede pasar en modo incógnito.</p>
      </Empty>
    );
  } else if (entries?.length === 0) {
    content = (
      <Empty icon={HistoryIcon} title="Todavía no hay traducciones guardadas">
        <p>
          {settings.saveHistory ? (
            <>
              Las próximas van a quedar acá. <Link to="/">Empezar a traducir</Link>
            </>
          ) : (
            <>
              Guardar el historial está desactivado. <Link to="/ajustes">Ir a Ajustes</Link>
            </>
          )}
        </p>
      </Empty>
    );
  } else if (entries) {
    content = (
      <>
        <TextField
          label="Buscar en el historial"
          hideLabel
          type="search"
          placeholder="Buscar por texto o por voz"
          icon={<Search size={18} aria-hidden="true" />}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {days.length === 0 && <Empty icon={SearchX} title="Nada coincide con esa búsqueda" />}
        {days.map((day) => (
          <Day key={day.label} aria-label={day.label}>
            <h2>{day.label}</h2>
            <ol>
              {day.entries.map((entry) => (
                <li key={entry.id}>
                  <TurnCard turn={entry}>
                    <IconButton label="Borrar traducción" onClick={() => setDeleting(entry.id)}>
                      <Trash2 size={18} />
                    </IconButton>
                  </TurnCard>
                </li>
              ))}
            </ol>
          </Day>
        ))}
      </>
    );
  }

  return (
    <Page
      title="Historial"
      description="Se guarda solo en este navegador."
      actions={
        !!entries?.length && (
          <Button variant="quiet" onClick={() => setDeleting("all")}>
            <Trash2 size={16} aria-hidden="true" />
            Borrar todo
          </Button>
        )
      }
    >
      {content}
      {deleting && (
        <ConfirmDialog
          title={deleting === "all" ? "¿Borrar todo el historial?" : "¿Borrar esta traducción?"}
          description="Se eliminan los textos y los audios. No se puede deshacer."
          action={deleting === "all" ? "Borrar todo" : "Borrar"}
          onConfirm={remove}
          onClose={() => setDeleting("")}
        />
      )}
    </Page>
  );
};

export default History;
