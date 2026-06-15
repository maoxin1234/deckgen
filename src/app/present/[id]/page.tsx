import { PresentView } from "@/components/PresentView";

export default async function PresentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PresentView id={id} />;
}
