"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { Activity, Boxes, Check, ChevronRight, KeyRound, ScanSearch, ShieldCheck } from "lucide-react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/molecules/PageHeader/PageHeader";
import { StatsCard } from "@/components/molecules/StatsCard/StatsCard";
import SectionCard from "@/components/molecules/SectionCard/SectionCard";
import EmptyState from "@/components/molecules/EmptyState/EmptyState";
import CustomButton from "@/components/atoms/CustomButton/CustomButton";
import AppTable from "@/components/organisms/AppTable";
import { RenderGeneralTextCell } from "@/components/organisms/AppTable/tableHelper";
import { MatchBadge, OriginBadge, VerdictBadge } from "@/components/molecules/ToneBadge/ToneBadge";
import useAxios from "@/interceptor/useAxios";
import { extractItems, extractTotalRecords } from "@/resources/utils/apiResponse";
import { formatDate, formatDateTime, formatNumber, getDisplayName } from "@/resources/utils/helper";
import { MATCH_LABELS, VERDICTS } from "@/resources/constants/ztdpp";
import shared from "@/styles/shared.module.css";
import classes from "./page.module.css";

const SERIES = [
  { key: "verify", label: "Verifications", color: "#2747a6" },
  { key: "register", label: "Registrations", color: "#17794a" },
  { key: "lookup", label: "Lookups", color: "#9ca3af" },
];

const tooltipStyle = {
  border: "1px solid hsl(220 14% 89%)",
  borderRadius: 6,
  boxShadow: "0 8px 24px -8px rgba(16,24,40,.18)",
  fontSize: 12,
  padding: "8px 10px",
};

export default function DashboardPage() {
  const router = useRouter();
  const { Get } = useAxios();
  const { user } = useSelector((state) => state.authReducer);
  const [loading, setLoading] = useState(true);
  const [keys, setKeys] = useState({ items: [], total: 0 });
  const [assets, setAssets] = useState({ items: [], total: 0 });
  const [verifications, setVerifications] = useState({ items: [], total: 0 });
  const [usage, setUsage] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const since = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
      const [k, a, v, u, st] = await Promise.all([
        Get({ route: "api-keys", params: { page: 1, limit: 5, status: "active" }, showAlert: false }),
        Get({ route: "assets", params: { page: 1, limit: 5 }, showAlert: false }),
        Get({ route: "verifications", params: { page: 1, limit: 8 }, showAlert: false }),
        Get({ route: "api-keys/usage", params: { days: 30 }, showAlert: false }),
        Get({ route: "verifications/stats", params: { from: since }, showAlert: false }),
      ]);
      setStats(st.response?.data ?? null);
      setKeys({ items: extractItems(k.response), total: extractTotalRecords(k.response) });
      setAssets({ items: extractItems(a.response), total: extractTotalRecords(a.response) });
      setVerifications({ items: extractItems(v.response), total: extractTotalRecords(v.response) });
      setUsage(Array.isArray(u.response?.data) ? u.response.data : []);
      setLoading(false);
    };
    void load();
  }, []);

  const series = useMemo(() => {
    const byDay = new Map();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      byDay.set(d, { day: d.slice(5), register: 0, verify: 0, lookup: 0 });
    }
    for (const row of usage) {
      const bucket = byDay.get(row.day);
      if (!bucket) continue;
      if (row.event === "register" || row.event === "edit") bucket.register += row.count;
      else if (row.event === "verify") bucket.verify += row.count;
      else bucket.lookup += row.count;
    }
    return [...byDay.values()];
  }, [usage]);

  const avgScore = stats?.averageTrustScore ?? null;

  const verificationHeaders = [
    {
      key: "file",
      title: "File",
      renderItem: ({ data }) => (
        <div>
          <RenderGeneralTextCell text={data.fileName ?? "upload"} fontType="medium" />
          <div className={classes.subCell}>{formatDateTime(data.createdAt)}</div>
        </div>
      ),
    },
    { key: "trustScore", title: "Score", style: { width: 72 }, renderItem: ({ data }) => <span className={classes.score}>{data.trustScore}</span> },
    { key: "verdict", title: "Verdict", renderItem: ({ data }) => <VerdictBadge verdict={data.verdict} /> },
    { key: "provenanceMatch", title: "Provenance", renderItem: ({ data }) => <MatchBadge match={data.provenanceMatch} /> },
  ];

  const assetHeaders = [
    {
      key: "title",
      title: "Asset",
      renderItem: ({ data }) => (
        <div>
          <RenderGeneralTextCell text={data.title || data.externalId || data.assetId.split(":").pop()} fontType="medium" />
          <div className={classes.subCell}>v{data.versionCount} · {formatDate(data.createdAt)}</div>
        </div>
      ),
    },
    { key: "origin", title: "Origin", style: { width: 1 }, renderItem: ({ data }) => <OriginBadge origin={data.currentOriginType} short /> },
  ];

  const matchedPct = stats?.total
    ? Math.round(
        (100 *
          Object.entries(stats.matches ?? {})
            .filter(([m]) => m !== "none")
            .reduce((sum, [, n]) => sum + n, 0)) /
          stats.total,
      )
    : null;

  const steps = [
    { done: keys.total > 0, href: "/api-keys", title: "Create an API key", detail: "Credentials for your publishing platform." },
    { done: assets.total > 0, href: "/docs", title: "Register content", detail: "Sign a manifest and anchor it in the ledger." },
    { done: verifications.total > 0, href: "/verify", title: "Run a verification", detail: "Score an image against registered claims." },
  ];
  const stepsDone = steps.filter((st) => st.done).length;

  return (
    <div className={shared.stack}>
      <PageHeader
        title="Overview"
        subtitle={`Signed in as ${getDisplayName(user) || "user"}. Integrity and provenance activity for your account.`}
      />

      <div className={shared.statsGrid}>
        <StatsCard icon={<Activity />} label="Verifications" value={loading ? "—" : formatNumber(verifications.total)} hint="All time" />
        <StatsCard icon={<Boxes />} label="Registered assets" value={loading ? "—" : formatNumber(assets.total)} hint="Content lineages" />
        <StatsCard icon={<ShieldCheck />} label="Average trust score" value={avgScore ?? "—"} hint="Last 30 days" />
        <StatsCard icon={<KeyRound />} label="Active API keys" value={loading ? "—" : formatNumber(keys.total)} hint="Integration credentials" />
      </div>

      <SectionCard
        title="Verification outcomes"
        description="Verdicts and provenance matches over the last 30 days."
      >
        {stats?.total ? (
          <div className={classes.outcomes}>
            <div className={classes.outcomeMain}>
              <div className={classes.stackBar} role="img" aria-label="Verdict distribution">
                {Object.entries(VERDICTS).map(([key, meta]) => {
                  const pct = stats.verdictPercentages?.[key] ?? 0;
                  return pct > 0 ? (
                    <span key={key} data-tone={meta.tone} style={{ width: `${pct}%` }} title={`${meta.label}: ${pct}%`} />
                  ) : null;
                })}
              </div>
              <table className={classes.verdictTable}>
                <tbody>
                  {Object.entries(VERDICTS).map(([key, meta]) => (
                    <tr key={key}>
                      <td>
                        <span className={classes.swatch} data-tone={meta.tone} />
                        {meta.label}
                      </td>
                      <td className={classes.num}>{formatNumber(stats.verdicts?.[key] ?? 0)}</td>
                      <td className={classes.pct}>{stats.verdictPercentages?.[key] ?? 0}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className={classes.kpis}>
              <div>
                <dt>Verifications</dt>
                <dd>{formatNumber(stats.total)}</dd>
              </div>
              <div>
                <dt>Matched a manifest</dt>
                <dd>{matchedPct}%</dd>
              </div>
              <div>
                <dt>Avg. processing</dt>
                <dd>
                  {stats.averageProcessingMs != null ? Math.round(stats.averageProcessingMs) : "—"}
                  <small>ms</small>
                </dd>
              </div>
              <div>
                <dt>Avg. model latency</dt>
                <dd>
                  {stats.averageAiLatencyMs != null ? Math.round(stats.averageAiLatencyMs) : "—"}
                  <small>ms</small>
                </dd>
              </div>
              <p className={classes.matchNote}>
                {Object.entries(stats.matches ?? {})
                  .map(([m, n]) => `${MATCH_LABELS[m] ?? m} ${n}`)
                  .join(" · ")}
              </p>
            </dl>
          </div>
        ) : (
          <p className={shared.muted}>{loading ? "Loading…" : "No verifications in the last 30 days."}</p>
        )}
      </SectionCard>

      <SectionCard
        title="API activity"
        description="Daily requests across your keys, last 30 days."
        actions={
          <ul className={classes.legend}>
            {SERIES.map((sr) => (
              <li key={sr.key}>
                <span style={{ background: sr.color }} />
                {sr.label}
              </li>
            ))}
          </ul>
        }
      >
        <div className={shared.chartWrap}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={series} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="gVerify" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={SERIES[0].color} stopOpacity={0.12} />
                  <stop offset="100%" stopColor={SERIES[0].color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="hsl(220 14% 92%)" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#6b7280" }} tickLine={false} axisLine={{ stroke: "hsl(220 14% 89%)" }} interval={4} tickMargin={8} />
              <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} tickLine={false} axisLine={false} allowDecimals={false} width={48} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: "hsl(220 12% 80%)", strokeWidth: 1 }} />
              <Area type="monotone" dataKey="verify" name="Verifications" stroke={SERIES[0].color} fill="url(#gVerify)" strokeWidth={1.75} dot={false} activeDot={{ r: 3 }} />
              <Line type="monotone" dataKey="register" name="Registrations" stroke={SERIES[1].color} strokeWidth={1.75} dot={false} activeDot={{ r: 3 }} />
              <Line type="monotone" dataKey="lookup" name="Lookups" stroke={SERIES[2].color} strokeWidth={1.5} strokeDasharray="3 3" dot={false} activeDot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      <div className={shared.twoCol}>
        <SectionCard
          title="Recent verifications"
          padded={false}
          actions={
            <Link href="/verifications" className={shared.linkButton}>
              View all <ChevronRight size={14} />
            </Link>
          }
        >
          {!loading && verifications.items.length === 0 ? (
            <EmptyState
              compact
              icon={<ScanSearch />}
              title="No verifications yet"
              description="Upload an image to produce your first trust report."
              action={<CustomButton onClick={() => router.push("/verify")}>Verify an image</CustomButton>}
            />
          ) : (
            <AppTable
              data={verifications.items}
              tableHeader={verificationHeaders}
              loading={loading}
              onRowClick={(row) => router.push(`/verifications/${encodeURIComponent(row.verificationId)}`)}
            />
          )}
        </SectionCard>

        <div className={classes.rightColumn}>
          {stepsDone < steps.length && (
            <SectionCard title="Set up" actions={<span className={classes.progress}>{stepsDone} of {steps.length}</span>} padded={false}>
              <ol className={classes.checklist}>
                {steps.map((st) => (
                  <li key={st.title} data-done={st.done}>
                    <span className={classes.checkMark} aria-hidden="true">{st.done && <Check size={12} strokeWidth={2.5} />}</span>
                    <div>
                      <Link href={st.href}>{st.title}</Link>
                      <p>{st.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </SectionCard>
          )}

          <SectionCard
            title="Latest assets"
            padded={false}
            actions={
              <Link href="/assets" className={shared.linkButton}>
                View all <ChevronRight size={14} />
              </Link>
            }
          >
            {!loading && assets.items.length === 0 ? (
              <EmptyState
                compact
                icon={<Boxes />}
                title="Nothing registered"
                description="Register content from the Assets page or through the API."
              />
            ) : (
              <AppTable
                data={assets.items}
                tableHeader={assetHeaders}
                loading={loading}
                onRowClick={(row) => router.push(`/assets/${encodeURIComponent(row.assetId)}`)}
              />
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
