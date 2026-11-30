import BdeFollowUpsPage from "../BdeFollowUpsPage";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const params = await searchParams;
  const view = ["today", "overdue", "upcoming"].includes(params.view ?? "") ? params.view! : "all";
  return <BdeFollowUpsPage initialView={view} />;
}