import { GrimoireModelPageClient } from "@/components/GrimoireModelPageClient";
import { GRIMOIRE_MODEL_SLUGS } from "@/lib/grimoireStructure";

export function generateStaticParams() {
  return GRIMOIRE_MODEL_SLUGS.map((model) => ({ model }));
}

export default async function GrimoireModelPage({
  params,
}: {
  params: Promise<{ model: string }>;
}) {
  const { model } = await params;
  return <GrimoireModelPageClient modelSlug={model} />;
}
