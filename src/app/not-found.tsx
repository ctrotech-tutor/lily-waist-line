import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link
        href="/"
        className="rounded-lg border px-4 py-2 text-sm transition-colors hover:bg-neutral-100"
      >
        Go home
      </Link>
    </main>
  );
}
