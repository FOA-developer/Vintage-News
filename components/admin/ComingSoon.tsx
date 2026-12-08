import Link from "next/link";
import { Hammer } from "lucide-react";
import { AdminPage } from "./AdminPage";
import { btnSecondary, card } from "./ui/styles";

/** Placeholder for screens built in later phases, so every menu link works. */
export function ComingSoon({ title, phase, what }: { title: string; phase: number; what: string }) {
  return (
    <AdminPage title={title}>
      <div className={`${card} flex flex-col items-center px-6 py-14 text-center`}>
        <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-brand-cream text-brand-green">
          <Hammer className="size-6" />
        </span>
        <h2 className="text-lg font-semibold">Coming in Phase {phase}</h2>
        <p className="mt-1.5 max-w-md text-[15px] text-muted">{what}</p>
        <Link href="/admin" className={`${btnSecondary} mt-6`}>
          Back to Dashboard
        </Link>
      </div>
    </AdminPage>
  );
}
