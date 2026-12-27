import { X } from "lucide-react";
import { useRef, useState, type FC } from "react";

import Button from "@/components/Button";
import IconButton from "@/components/IconButton";
import TextField from "@/components/TextField";
import { useAppContext } from "@/context";
import { addTerms, MAX_TERMS } from "@/helpers/glossary";
import { useGlossary } from "@/hooks/api/useGlossary";
import { Footer, Form, Term, Terms } from "./styled";

const GlossaryEditor: FC = () => {
  const { ready, notify } = useAppContext();
  const { terms: saved, error: loadError, save } = useGlossary(ready);
  /** Unsaved changes, if any. */
  const [draft, setDraft] = useState<string[] | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  if (!saved) return <p>{loadError || "Cargando el glosario…"}</p>;
  const terms = draft ?? saved;

  async function submit() {
    setSaving(true);
    try {
      await save(terms);
      setDraft(null);
      notify("Glosario guardado. Se usa desde la próxima frase.", "info");
    } catch (e) {
      notify((e as Error).message);
    }
    setSaving(false);
  }

  return (
    <>
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          const result = addTerms(terms, text);
          if (typeof result === "string") return setError(result);
          setError("");
          setText("");
          if (result.length > terms.length) setDraft(result);
        }}
      >
        <TextField
          ref={input}
          label="Término nuevo"
          hideLabel
          placeholder="Kubernetes, pull request…"
          value={text}
          error={error}
          disabled={saving}
          onChange={(event) => {
            setText(event.target.value);
            setError("");
          }}
        />
        <Button type="submit" disabled={!text.trim() || saving}>
          Agregar
        </Button>
      </Form>
      <Terms aria-label="Términos">
        {terms.map((term) => (
          <Term key={term}>
            <span>{term}</span>
            <IconButton
              label={`Quitar ${term}`}
              disabled={saving}
              onClick={() => {
                setDraft(terms.filter((other) => other !== term));
                // The button is about to disappear with its term.
                input.current?.focus();
              }}
            >
              <X size={15} />
            </IconButton>
          </Term>
        ))}
      </Terms>
      <Footer>
        <p>
          {terms.length} de {MAX_TERMS} términos{draft && " · Cambios sin guardar"}
        </p>
        {draft && (
          <Button variant="quiet" disabled={saving} onClick={() => setDraft(null)}>
            Descartar
          </Button>
        )}
        <Button variant="primary" disabled={!draft || saving} onClick={submit}>
          {saving ? "Guardando…" : "Guardar glosario"}
        </Button>
      </Footer>
    </>
  );
};

export default GlossaryEditor;
