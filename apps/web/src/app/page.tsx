import type { Metadata } from "next";
import { Landing } from "@/components/landing/landing";
import { appMode } from "@/lib/app-mode";

export const metadata: Metadata = {
  title: { absolute: "hale. — for the conversations you’ll want to remember" },
  description: "Hale records the moments you choose and turns them into notes your whole family can come back to. A memory aid for people living with memory loss and their families.",
};

export default function Home() {
  return <Landing demo={appMode === "demo"} />;
}
