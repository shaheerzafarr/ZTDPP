"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { BookOpen, ChevronRight, ScanSearch } from "lucide-react";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import classes from "./AfterLoginHeader.module.css";

const SEGMENT_LABELS = {
  admin: "Admin",
  dashboard: "Overview",
  verify: "Verify image",
  verifications: "Verifications",
  assets: "Assets",
  manifest: "Manifest",
  "api-keys": "API keys",
  docs: "Integration docs",
  settings: "Settings",
  users: "Users",
  ledger: "Ledger explorer",
};

const ADMIN_LABELS = { settings: "Platform settings" };

/** Opaque identifiers (urn:…, hex ids, numbers) render as a short mono chip. */
function formatSegment(raw, mode) {
  const value = decodeURIComponent(raw);
  if (mode === "admin" && ADMIN_LABELS[value]) return { label: ADMIN_LABELS[value], id: false };
  if (SEGMENT_LABELS[value]) return { label: SEGMENT_LABELS[value], id: false };
  if (/^\d+$/.test(value)) return { label: `#${value}`, id: true };
  const tail = value.split(":").pop();
  return { label: tail.length > 14 ? `${tail.slice(0, 6)}…${tail.slice(-6)}` : tail, id: true, title: value };
}

function buildCrumbs(pathname, mode) {
  const parts = pathname.split("/").filter(Boolean);
  const root = mode === "admin"
    ? { label: "Admin console", href: "/admin/dashboard" }
    : { label: "Workspace", href: "/dashboard" };
  const crumbs = [root];
  const start = mode === "admin" ? 1 : 0;
  let href = mode === "admin" ? "/admin" : "";
  for (let i = start; i < parts.length; i++) {
    href += `/${parts[i]}`;
    // "manifest" is a namespace, not a page of its own.
    if (parts[i] === "manifest") continue;
    crumbs.push({ ...formatSegment(parts[i], mode), href });
  }
  return crumbs;
}

export default function AfterLoginHeader({ children, mode = "user" }) {
  const pathname = usePathname() ?? "";
  const crumbs = buildCrumbs(pathname, mode);

  return (
    <SidebarInset className={classes.inset}>
      <header className={classes.topbar}>
        <div className={classes.left}>
          <SidebarTrigger className={classes.trigger} />
          <nav aria-label="Breadcrumb" className={classes.crumbs}>
            {crumbs.map((c, i) => {
              const last = i === crumbs.length - 1;
              return (
                <Fragment key={c.href + i}>
                  {i > 0 && <ChevronRight size={14} className={classes.sep} aria-hidden="true" />}
                  {last ? (
                    <span className={c.id ? classes.crumbId : classes.crumbCurrent} title={c.title} aria-current="page">
                      {c.label}
                    </span>
                  ) : (
                    <Link href={c.href} className={c.id ? classes.crumbIdLink : classes.crumbLink} title={c.title}>
                      {c.label}
                    </Link>
                  )}
                </Fragment>
              );
            })}
          </nav>
        </div>

        <div className={classes.right}>
          {mode === "admin" ? (
            <span className={classes.envTag}>Super-admin</span>
          ) : (
            <>
              <Link href="/docs" className={classes.ghostLink}>
                <BookOpen size={15} strokeWidth={1.75} />
                <span>Docs</span>
              </Link>
              {!/^\/verif(y|ications)(\/|$)/.test(pathname) && (
                <Link href="/verify" className={classes.primaryLink}>
                  <ScanSearch size={15} strokeWidth={1.9} />
                  <span>Verify image</span>
                </Link>
              )}
            </>
          )}
        </div>
      </header>
      <main className={classes.main}>{children}</main>
    </SidebarInset>
  );
}
