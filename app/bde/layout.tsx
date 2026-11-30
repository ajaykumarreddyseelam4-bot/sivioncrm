import type { ReactNode } from "react";
import { BdeProvider } from "./BdeProvider";
import BdeShell from "./BdeShell";

export default function BdeLayout({ children }: { children: ReactNode }) {
  return (
    <BdeProvider>
      <BdeShell>{children}</BdeShell>
    </BdeProvider>
  );
}