"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import classes from "./not-found.module.css";

export default function NotFound() {
  const pathname = usePathname();
  return (
    <div className={classes.wrapper}>
      <span className={classes.code}>404</span>
      <h1 className={classes.title}>Page not found</h1>
      <p className={classes.description}>
        The page <code className={classes.path}>{pathname}</code> could not be found.
      </p>
      <Link href="/dashboard" className={classes.link}>
        Back to overview
      </Link>
    </div>
  );
}
