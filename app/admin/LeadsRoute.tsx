"use client";

import { useSearchParams } from "next/navigation";
import LeadsPage from "./LeadsPage";

export default function LeadsRoute() {
  const searchParams = useSearchParams();
  const status = searchParams.get("status") || "all";
  const owner = searchParams.get("owner") || "all";
  const query = searchParams.get("search") || "";
  return (
    <LeadsPage
      key={`${status}:${owner}:${query}`}
      initialStatus={status}
      initialOwner={owner}
      initialQuery={query}
    />
  );
}
