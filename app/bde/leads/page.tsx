import BdeLeadsPage from "../BdeLeadsPage";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const params = await searchParams;
  return <BdeLeadsPage initialSearch={params.search ?? ""} initialStatus={params.status ?? "all"} />;
}