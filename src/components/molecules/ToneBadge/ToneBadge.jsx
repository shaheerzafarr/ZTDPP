"use client";
import { cn } from "@/lib/utils";
import { CLASSIFICATIONS, MATCH_LABELS, ORIGINS, VERDICTS } from "@/resources/constants/ztdpp";
import classes from "./ToneBadge.module.css";

/** Sentence-case a raw enum value ("revoked" → "Revoked") without touching the rest. */
const sentence = (value) =>
  typeof value === "string" && value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

/** Status label. tone: success | info | warning | danger | neutral. `mono` renders an identifier verbatim. */
export function ToneBadge({ tone = "neutral", children, className, size = "sm", dot = false, mono = false }) {
  return (
    <span className={cn(classes.badge, mono && classes.mono, className)} data-tone={tone} data-size={size}>
      {dot && <span className={classes.dot} />}
      {mono ? children : sentence(children)}
    </span>
  );
}

export function VerdictBadge({ verdict, size }) {
  const meta = VERDICTS[verdict] ?? { label: verdict ?? "—", tone: "neutral" };
  return (
    <ToneBadge tone={meta.tone} size={size} dot>
      {meta.label}
    </ToneBadge>
  );
}

export function OriginBadge({ origin, size, short = false }) {
  const meta = ORIGINS[origin] ?? ORIGINS.unknown;
  return (
    <ToneBadge tone={meta.tone} size={size}>
      {short ? meta.short : meta.label}
    </ToneBadge>
  );
}

export function ClassificationBadge({ classification, basis, size }) {
  const meta = CLASSIFICATIONS[classification] ?? ORIGINS.unknown;
  return (
    <ToneBadge tone={meta.tone} size={size}>
      {meta.label}
      {basis === "inferred" && <span className={classes.muted}> · inferred</span>}
    </ToneBadge>
  );
}

export function MatchBadge({ match, size }) {
  const tone = match === "exact" ? "success" : match === "near" ? "warning" : "neutral";
  return (
    <ToneBadge tone={tone} size={size}>
      {MATCH_LABELS[match] ?? match ?? "—"}
    </ToneBadge>
  );
}

export function StatusBadge({ status, size }) {
  const tone =
    status === "active" || status === "sealed"
      ? "success"
      : status === "pending"
        ? "warning"
        : status === "revoked" || status === "inactive"
          ? "danger"
          : "neutral";
  return (
    <ToneBadge tone={tone} size={size}>
      {status ?? "—"}
    </ToneBadge>
  );
}

export default ToneBadge;
