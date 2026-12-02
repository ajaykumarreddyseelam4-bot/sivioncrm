import { Suspense, type ReactNode } from "react";
import AdminShell from "../admin/AdminShell";

export default function CeoLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminShell mode="CEO/MD">{children}</AdminShell>
    </Suspense>
  );
}
