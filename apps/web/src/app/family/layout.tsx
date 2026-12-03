import { cookies } from "next/headers";
import { FamilyShell } from "@/components/family-shell";
import { WorkspaceProvider } from "@/components/providers";
import { GUEST_DEMO_COOKIE } from "@/lib/guest-demo";

export default async function FamilyLayout({ children }: { children: React.ReactNode }) {
  const guest = (await cookies()).get(GUEST_DEMO_COOKIE)?.value === "1";
  return <WorkspaceProvider guest={guest}><FamilyShell>{children}</FamilyShell></WorkspaceProvider>;
}
