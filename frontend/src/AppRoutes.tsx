import { lazy, Suspense, type FC } from "react";
import { Navigate, Route, Routes } from "react-router";

const Translate = lazy(() => import("@/pages/Translate"));

const AppRoutes: FC = () => (
  <Suspense>
    <Routes>
      <Route index element={<Translate />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
);

export default AppRoutes;
