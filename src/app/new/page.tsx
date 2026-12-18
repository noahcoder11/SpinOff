import { getCurrentUser } from "@/lib/auth";
import { getRuntime, isActiveRuntime } from "@/lib/runtimes/registry";
import { ProgramWorkspace } from "@/components/ProgramWorkspace";

export const dynamic = "force-dynamic";

export default async function NewProgramPage({
  searchParams,
}: {
  searchParams: Promise<{ env?: string }>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();
  const env = params.env && isActiveRuntime(params.env) ? params.env : "pjs";
  const rt = getRuntime(env);

  return (
    <ProgramWorkspace
      mode="new"
      currentUserId={user?.id ?? null}
      initialProgram={{
        title: `My New ${rt.shortName} Program`,
        description: "",
        environment: rt.id,
        code: rt.starterCode,
        width: rt.defaultWidth,
        height: rt.defaultHeight,
        tags: rt.id,
        voteCount: 0,
        spinoffCount: 0,
      }}
    />
  );
}
