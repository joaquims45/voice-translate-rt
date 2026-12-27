import { Component, type PropsWithChildren } from "react";

import Button from "@/components/Button";
import { Box } from "./styled";

/** Also catches a section that cannot be loaded after an update. */
class ErrorBoundary extends Component<PropsWithChildren, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Box role="alert">
        <h1>Algo falló al mostrar esta pantalla</h1>
        <Button variant="primary" onClick={() => location.reload()}>
          Volver a cargar
        </Button>
      </Box>
    );
  }
}

export default ErrorBoundary;
