import { cookies } from "next/headers";
import { PatientShell } from "@/components/patient-shell";
import { WorkspaceProvider } from "@/components/providers";
import { GUEST_DEMO_COOKIE } from "@/lib/guest-demo";

export default async function PatientLayout({ children }: { children: React.ReactNode }) {
  const guest = (await cookies()).get(GUEST_DEMO_COOKIE)?.value === "1";
  return <WorkspaceProvider guest={guest}><PatientShell>{children}</PatientShell></WorkspaceProvider>;
}
