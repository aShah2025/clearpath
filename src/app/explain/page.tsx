import type { Metadata } from "next";
import { GuestExplainer } from "@/components/document/guest-explainer";

export const metadata: Metadata = {
  title: "Explain a document",
  description: "Add a photo, PDF, or text of a notice and get a plain-language explanation. No account needed.",
};

export default function ExplainPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <GuestExplainer />
    </div>
  );
}
