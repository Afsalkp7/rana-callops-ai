import { redirect } from "next/navigation";

export default async function WorkspaceIndex({ params }: PageProps<"/workspaces/[workspaceId]">) {
  const { workspaceId } = await params;
  redirect(`/workspaces/${encodeURIComponent(workspaceId)}/dashboard`);
}
