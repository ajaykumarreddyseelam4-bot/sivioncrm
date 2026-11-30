import BdeLeadDetails from "../../BdeLeadDetails";

export default async function Page({ params }: PageProps<"/bde/leads/[id]">) {
  const { id } = await params;
  return <BdeLeadDetails id={id} />;
}