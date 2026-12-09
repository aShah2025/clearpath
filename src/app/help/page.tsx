import type { Metadata } from "next";
import { HelpView } from "@/components/language/help-view";

export const metadata: Metadata = {
  title: "Language and legal help",
  description: "Ask for an interpreter and find official U.S. immigration and legal aid resources without an account.",
};

export default function HelpPage() {
  return <div className="mx-auto w-full max-w-3xl px-4 py-10"><HelpView /></div>;
}
