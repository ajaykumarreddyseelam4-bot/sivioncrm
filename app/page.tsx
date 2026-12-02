import AdminShell from "./admin/AdminShell";
import OverviewPage from "./admin/OverviewPage";
import { Suspense } from "react";

export default function Home() {
  return (
    <Suspense fallback={null}>
      <AdminShell>
        <OverviewPage />
      </AdminShell>
    </Suspense>
  );
}
