import type { FC } from "react";
import { BrowserRouter } from "react-router";

import AppRoutes from "@/AppRoutes";
import Layout from "@/components/Layout";
import { AppProvider } from "@/context";
import { MeetingProvider } from "@/context/meeting";
import { SessionProvider } from "@/context/session";

const App: FC = () => (
  <BrowserRouter>
    <AppProvider>
      <MeetingProvider>
        <SessionProvider>
          <Layout>
            <AppRoutes />
          </Layout>
        </SessionProvider>
      </MeetingProvider>
    </AppProvider>
  </BrowserRouter>
);

export default App;
