import type { ReactNode } from "react";
import AdminShell from "../admin/AdminShell";

export default function CeoLayout({ children }: { children: ReactNode }) {
  return <AdminShell mode="CEO/MD">{children}</AdminShell>;
}
