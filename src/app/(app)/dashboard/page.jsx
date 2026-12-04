"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { Activity, Boxes, CheckCircle2, ChevronRight, Database, Fingerprint, KeyRound, ScanSearch, ShieldCheck } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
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
import HashChip from "@/components/molecules/HashChip/HashChip";
import useAxios from "@/interceptor/useAxios";
import { extractItems, extractTotalRecords } from "@/resources/utils/apiResponse";
import { formatDateTime, getDisplayName } from "@/resources/utils/helper";
import { MATCH_LABELS, VERDICTS } from "@/resources/constants/ztdpp";
import shared from "@/styles/shared.module.css";
import classes from "./page.module.css";

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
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
    { key: "trustScore", title: "Score", renderItem: ({ data }) => <span className={classes.score}>{data.trustScore}</span> },
    { key: "verdict", title: "Verdict", renderItem: ({ data }) => <VerdictBadge verdict={data.verdict} /> },
    { key: "provenanceMatch", title: "Provenance", renderItem: ({ data }) => <MatchBadge match={data.provenanceMatch} /> },
    { key: "contentHash", title: "SHA-256", renderItem: ({ data }) => <HashChip value={data.contentHash} /> },
  ];

  const assetHeaders = [
    {
      key: "title",
      title: "Asset",
      renderItem: ({ data }) => (
        <div>
          <RenderGeneralTextCell text={data.title || data.externalId || data.assetId.split(":").pop()} fontType="medium" />
          <div className={classes.subCell}>v{data.versionCount} · {formatDateTime(data.createdAt)}</div>
        </div>
      ),
    },
    { key: "origin", title: "Origin", renderItem: ({ data }) => <OriginBadge origin={data.currentOriginType} short /> },
    { key: "hash", title: "Latest hash", renderItem: ({ data }) => <HashChip value={data.latestContentHash} /> },
  ];

  return (
    <div className={shared.stack}>
      <PageHeader
        title="Trust workspace"
        subtitle={`${greeting()}, ${user?.firstName ?? getDisplayName(user)}. Monitor the integrity and provenance of your digital assets.`}
        actions={
          <CustomButton onClick={() => router.push("/verify")} leftIcon={<ScanSearch size={16} />}>
            Verify an image
          </CustomButton>
        }
      />

      <div className={classes.systemStrip}>
        <div className={classes.systemIntro}>
          <span className={classes.liveDot} />
          <span><strong>Evidence pipeline</strong> operational</span>
        </div>
        <div className={classes.systemSignals}>
          <span><Fingerprint size={14} /> SHA-256 + pHash</span>
          <span><Database size={14} /> Signed ledger proofs</span>
          <span><CheckCircle2 size={14} /> 60 / 40 trust policy</span>
        </div>
      </div>

      <div className={shared.statsGrid}>
        <StatsCard icon={<KeyRound />} label="Active API keys" value={keys.total} />
        <StatsCard icon={<Boxes />} label="Registered assets" value={assets.total} />
        <StatsCard icon={<Activity />} label="Verifications" value={verifications.total} />
        <StatsCard icon={<ShieldCheck />} label="Trust average (30 days)" value={avgScore ?? "—"} />
      </div>

      <SectionCard
        title="Verification outcomes"
        description="Verdicts, provenance matches and pipeline latency for your verifications in the last 30 days."
      >
        {stats?.total ? (
          <div className={classes.outcomes}>
            <ul className={classes.verdictList} aria-label="Verdict breakdown">
              {Object.entries(VERDICTS).map(([key, meta]) => {
                const count = stats.verdicts?.[key] ?? 0;
                const pct = stats.verdictPercentages?.[key] ?? 0;
                return (
                  <li key={key} className={classes.verdictRow} title={`${meta.label}: ${count} (${pct}%)`}>
                    <span className={classes.verdictLabel}>{meta.label}</span>
                    <span className={classes.verdictTrack}>
                      <span className={classes.verdictFill} data-tone={meta.tone} style={{ width: `${Math.max(pct, count ? 2 : 0)}%` }} />
                    </span>
                    <span className={classes.verdictValue}>
                      {count} <span>{pct}%</span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <dl className={classes.kpis}>
              <div>
                <dt>Verifications</dt>
                <dd>{stats.total}</dd>
              </div>
              <div>
                <dt>Avg. processing</dt>
                <dd>{stats.averageProcessingMs != null ? `${Math.round(stats.averageProcessingMs)} ms` : "—"}</dd>
              </div>
              <div>
                <dt>Avg. model latency</dt>
                <dd>{stats.averageAiLatencyMs != null ? `${Math.round(stats.averageAiLatencyMs)} ms` : "—"}</dd>
              </div>
              <div>
                <dt>Matched a manifest</dt>
                <dd>
                  {Math.round(
                    (100 *
                      Object.entries(stats.matches ?? {})
                        .filter(([m]) => m !== "none")
                        .reduce((sum, [, n]) => sum + n, 0)) /
                      stats.total,
                  )}
                  %
                </dd>
              </div>
            </dl>
            <p className={classes.matchNote}>
              {Object.entries(stats.matches ?? {})
                .map(([m, n]) => `${MATCH_LABELS[m] ?? m}: ${n}`)
                .join(" · ")}
            </p>
          </div>
        ) : (
          <p className={shared.muted}>{loading ? "Loading…" : "No verifications in the last 30 days."}</p>
        )}
      </SectionCard>

      <SectionCard title="API activity" description="Registrations, verifications and lookups over the last 30 days.">
        <div className={shared.chartWrap}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="gVerify" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(175 84% 32%)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="hsl(175 84% 32%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gRegister" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214 24% 92%)" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval={4} />
              <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
              <Area type="monotone" dataKey="verify" name="Verifications" stroke="hsl(175 84% 32%)" fill="url(#gVerify)" strokeWidth={2} />
              <Area type="monotone" dataKey="register" name="Registrations" stroke="#2563eb" fill="url(#gRegister)" strokeWidth={2} />
              <Area type="monotone" dataKey="lookup" name="Lookups" stroke="#f59e0b" fill="transparent" strokeWidth={1.5} strokeDasharray="4 3" />
            </AreaChart>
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
              icon={<ScanSearch size={22} />}
              title="No verifications yet"
              description="Upload an image to get your first trust report."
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
                icon={<Boxes size={22} />}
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

          <SectionCard title="Get started">
            <ol className={classes.checklist}>
              <li data-done={keys.total > 0}>
                <Link href="/api-keys">Create an API key</Link>
              </li>
              <li data-done={assets.total > 0}>
                <Link href="/docs">Register content from your platform</Link>
              </li>
              <li data-done={verifications.total > 0}>
                <Link href="/verify">Run a verification</Link>
              </li>
            </ol>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
