import { lazy, Suspense, type FC } from "react";
import { Navigate, Route, Routes } from "react-router";

const Settings = lazy(() => import("@/pages/Settings"));
const Translate = lazy(() => import("@/pages/Translate"));
const Meetings = lazy(() => import("@/pages/Meetings"));
const SavedMeeting = lazy(() => import("@/pages/SavedMeeting"));
const History = lazy(() => import("@/pages/History"));
const Voices = lazy(() => import("@/pages/Voices"));

const AppRoutes: FC = () => (
  <Suspense>
    <Routes>
      <Route index element={<Translate />} />
      <Route path="reuniones" element={<Meetings />} />
      <Route path="reuniones/:id" element={<SavedMeeting />} />
      <Route path="historial" element={<History />} />
      <Route path="voces" element={<Voices />} />
      <Route path="ajustes" element={<Settings />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
);

export default AppRoutes;
