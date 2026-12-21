import Link from "next/link";

export default function AdminPublicLayout({ children }: LayoutProps<"/admin">) {
  return (
    <main className="bg-ivory flex flex-1 flex-col items-center justify-center px-4 py-12">
      <Link
        href="/admin/dashboard"
        className="font-display text-wine text-3xl font-semibold tracking-wider"
      >
        HOUSE OF D&apos;SEEHRA
      </Link>
      <p className="font-display text-gold-dark mt-1 text-lg italic">Admin</p>
      <div className="border-line bg-surface shadow-soft mt-8 w-full max-w-md rounded-lg border p-6 sm:p-8">
        {children}
      </div>
    </main>
  );
}
