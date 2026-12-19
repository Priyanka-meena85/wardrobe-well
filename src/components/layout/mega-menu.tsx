import Link from "next/link";
import { megaMenu } from "@/config/site";

/**
 * Desktop mega menu. Pure CSS (hover and focus-within) so it works without
 * JavaScript, is keyboard reachable, and adds no bundle weight.
 */
export function MegaMenu() {
  return (
    <div className="group relative">
      <button
        type="button"
        className="text-ink hover:text-wine group-focus-within:text-wine text-sm tracking-wide whitespace-nowrap"
        aria-haspopup="true"
      >
        Occasions &amp; Edits
      </button>
      <div className="border-line bg-surface shadow-soft invisible absolute top-full left-1/2 z-50 w-[36rem] -translate-x-1/2 translate-y-2 rounded-lg border p-6 opacity-0 transition duration-200 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
        <div className="grid grid-cols-3 gap-6">
          {megaMenu.map((col) => (
            <div key={col.title}>
              <p className="eyebrow">{col.title}</p>
              <ul className="mt-3 space-y-2">
                {col.items.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="text-ink hover:text-wine text-sm">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
