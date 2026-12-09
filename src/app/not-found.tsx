import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">We can&apos;t find that page</h1>
      <p className="mt-2">The link may be old, or the document may have been deleted.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link href="/explain" className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 font-semibold text-primary-foreground">
          Explain a document
        </Link>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-md border px-4 font-medium hover:bg-accent">
          Go to the home page
        </Link>
      </div>
    </div>
  );
}
