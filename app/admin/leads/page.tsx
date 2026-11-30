import { Suspense } from "react";
import LeadsRoute from "../LeadsRoute";

export default function AdminLeadsPage() {
  return (
    <Suspense fallback={<div>Loading lead filters…</div>}>
      <LeadsRoute />
    </Suspense>
  );
}
