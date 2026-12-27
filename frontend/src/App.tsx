import type { FC } from "react";
import { BrowserRouter } from "react-router";

import AppRoutes from "@/AppRoutes";
import Layout from "@/components/Layout";
import { AppProvider } from "@/context";
import { SessionProvider } from "@/context/session";

const App: FC = () => (
  <BrowserRouter>
    <AppProvider>
      <SessionProvider>
        <Layout>
          <AppRoutes />
        </Layout>
      </SessionProvider>
    </AppProvider>
  </BrowserRouter>
);

export default App;
