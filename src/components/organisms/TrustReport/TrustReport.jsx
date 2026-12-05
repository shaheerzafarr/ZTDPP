"use client";
import { useState } from "react";
import { AlertOctagon, AlertTriangle, CheckCircle2, FileDown, FileJson, Info, Lock } from "lucide-react";
import { toast } from "sonner";
import useAxios from "@/interceptor/useAxios";
import HeatmapOverlay from "@/components/molecules/HeatmapOverlay/HeatmapOverlay";
import { cn } from "@/lib/utils";
import SectionCard from "@/components/molecules/SectionCard/SectionCard";
import TrustGauge, { ScoreBar } from "@/components/molecules/TrustGauge/TrustGauge";
import HashChip from "@/components/molecules/HashChip/HashChip";
import KeyValueList from "@/components/molecules/KeyValueList/KeyValueList";
import CodeBlock from "@/components/molecules/CodeBlock/CodeBlock";
import {
  ClassificationBadge,
  MatchBadge,
  ToneBadge,
  VerdictBadge,
} from "@/components/molecules/ToneBadge/ToneBadge";
import ProvenanceTimeline from "@/components/organisms/ProvenanceTimeline/ProvenanceTimeline";
import Tabs from "@/components/molecules/Tabs/Tabs";
import { aiSignalLabel, SEVERITY_TONES, VERDICTS } from "@/resources/constants/ztdpp";
import { formatBytes, formatDateTime, formatPercent, scoreTone } from "@/resources/utils/helper";
import classes from "./TrustReport.module.css";

/** Signal codes are snake_case enums; render them as a sentence with known acronyms kept. */
const ACRONYMS = { ai: "AI", exif: "EXIF", xmp: "XMP", iptc: "IPTC", c2pa: "C2PA", gps: "GPS", phash: "pHash", dhash: "dHash", sha256: "SHA-256", png: "PNG", jpeg: "JPEG", id: "ID" };
function humanizeCode(code = "") {
  return String(code)
    .split("_")
    .filter(Boolean)
    .map((w, i) => ACRONYMS[w.toLowerCase()] ?? (i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}

const severityIcon = {
  critical: AlertOctagon,
  warning: AlertTriangle,
  positive: CheckCircle2,
  info: Info,
};

/**
 * Full trust report renderer used by /verify, /verifications/[id] and the
 * admin verification detail. `report` is the backend verification report.
 * `history` (optional) is the asset lineage { asset, timeline } to draw the
 * provenance chain when a manifest matched.
 */
export default function TrustReport({ report, history, manifestLinkBase, className, previewSrc, pdfRoute }) {
  const [tab, setTab] = useState("signals");
  const [pdfLoading, setPdfLoading] = useState(false);
  const { Get } = useAxios();
  if (!report) return null;

  const meta = VERDICTS[report.verdict] ?? { label: report.verdict, description: "" };
  const metadata = report.scores?.metadata ?? {};
  const ai = report.scores?.ai ?? {};
  const aiResult = report.ai ?? {};
  const manifest = report.provenance?.manifest ?? null;
  const embedded = report.embeddedMetadata ?? {};
  const checks = report.checks ?? {};

  const tabs = [
    { value: "signals", label: "Signals", badge: report.signals?.length || undefined },
    { value: "breakdown", label: "Score breakdown" },
    ...(aiResult.status === "ok" ? [{ value: "explanation", label: "AI explanation" }] : []),
    { value: "provenance", label: "Provenance" },
    { value: "metadata", label: "Embedded metadata" },
    { value: "raw", label: "Raw JSON" },
  ];

  const safeId = String(report.verificationId).replace(/[^a-zA-Z0-9_-]/g, "_");
  const saveBlob = (blob, name) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const downloadJson = () =>
    saveBlob(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }), `verification-${safeId}.json`);
  const downloadPdf = async () => {
    setPdfLoading(true);
    const { response } = await Get({ route: pdfRoute, responseType: "blob", timeout: 60000 });
    setPdfLoading(false);
    if (response) {
      saveBlob(response, `ztdpp-report-${safeId}.pdf`);
      toast.success("Signed PDF report downloaded");
    }
  };
  const imageSrc =
    previewSrc ?? (report.thumbnail?.data ? `data:${report.thumbnail.mimeType};base64,${report.thumbnail.data}` : null);
  const blocked = report.verdict === "untrusted";

  return (
    <div className={cn(classes.root, className)}>
      {report.provenance?.currentManifestStatus === "revoked" && (
        <p role="alert" className={classes.alert}>
          The referenced claim is currently revoked. The scores below reflect the original verification time.
        </p>
      )}
      {/* ------------------------------------------------------------ hero */}
      <section className={classes.hero} data-tone={meta.tone ?? "neutral"}>
        <header className={classes.heroHead}>
          <div className={classes.badges}>
            <VerdictBadge verdict={report.verdict} size="lg" />
            <ClassificationBadge
              classification={report.classification}
              basis={report.classificationBasis}
              size="lg"
            />
            <MatchBadge match={report.provenance?.match} size="lg" />
          </div>
          <div className={classes.actionsBar}>
            <button type="button" className={classes.actionButton} onClick={downloadJson}>
              <FileJson size={15} strokeWidth={1.75} /> JSON
            </button>
            {pdfRoute && (
              <button type="button" className={classes.actionButton} onClick={downloadPdf} disabled={pdfLoading}>
                <FileDown size={15} strokeWidth={1.75} /> {pdfLoading ? "Preparing PDF…" : "Signed PDF"}
              </button>
            )}
          </div>
        </header>
        <div className={classes.heroInner}>
          {imageSrc && <EvidencePreview src={imageSrc} verdict={report.verdict} />}
          <TrustGauge score={report.trustScore} sublabel={meta.label} />
          <div className={classes.heroText}>
            <p className={classes.verdictText}>{meta.description}</p>

            <div className={classes.weights}>
              <WeightCard
                title="Provenance & metadata"
                score={metadata.score}
                weight={metadata.weight}
                effective={metadata.effectiveWeight}
              />
              <WeightCard
                title="AI image analysis"
                score={ai.score}
                weight={ai.weight}
                effective={ai.effectiveWeight}
                note={
                  aiResult.status !== "ok"
                    ? `Model ${aiResult.status}${aiResult.error ? ` · ${aiResult.error}` : ""}`
                    : `${aiSignalLabel(aiResult.label)} · AI-generated probability ${formatPercent(aiResult.fakeProbability)} · ${aiResult.latencyMs} ms`
                }
              />
            </div>

            <div className={classes.inputRow}>
              <HashChip label="sha256" value={report.input?.contentHash} />
              {report.input?.phash && <HashChip label="phash" value={report.input.phash} head={16} tail={0} />}
              <span className={classes.inputMeta}>
                {report.input?.fileName ?? "upload"} · {report.input?.mimeType} · {formatBytes(report.input?.fileSize)}
                {report.input?.width ? ` · ${report.input.width}×${report.input.height}` : ""}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ tabs */}
      <SectionCard padded={false}>
        <div className={classes.tabsBar}>
          <Tabs tabs={tabs} activeTab={tab} onTabChange={setTab} variant="underline" />
        </div>

        <div className={classes.tabBody}>
          {tab === "signals" && <SignalList signals={report.signals} />}

          {tab === "breakdown" && (
            <div className={classes.breakdown}>
              <h4 className={classes.subheading}>
                Metadata score · {metadata.score}/100 (weight {metadata.effectiveWeight}%)
              </h4>
              <ul className={classes.componentList}>
                {(report.metadataBreakdown ?? []).map((c) => (
                  <li key={c.key} className={classes.component}>
                    <div className={classes.componentHead}>
                      <span className={classes.componentLabel}>{c.label}</span>
                      <span className={classes.componentScore}>
                        {c.score}/{c.max}
                      </span>
                    </div>
                    <ScoreBar score={c.score} max={c.max} tone={scoreTone((c.score / c.max) * 100)} />
                    {c.detail && <p className={classes.componentDetail}>{c.detail}</p>}
                  </li>
                ))}
              </ul>

              <h4 className={classes.subheading}>
                AI score · {ai.score ?? "n/a"}
                {ai.score !== null && ai.score !== undefined ? "/100" : ""} (weight {ai.effectiveWeight}%)
              </h4>
              <KeyValueList
                columns={3}
                dense
                items={[
                  { label: "Model status", value: aiResult.status },
                  { label: "Pixel-model signal", value: aiSignalLabel(aiResult.label) },
                  { label: "AI-generated probability", value: formatPercent(aiResult.fakeProbability, 1) },
                  { label: "Non-AI probability", value: formatPercent(aiResult.realProbability, 1) },
                  { label: "Confidence", value: formatPercent(aiResult.confidence, 1) },
                  { label: "Latency", value: aiResult.latencyMs ? `${aiResult.latencyMs} ms` : "—" },
                  { label: "Model version", value: aiResult.modelVersion },
                  { label: "Architecture", value: aiResult.architecture, hidden: !aiResult.architecture },
                  {
                    label: "Decision threshold",
                    value: typeof aiResult.threshold === "number" ? formatPercent(aiResult.threshold, 1) : null,
                    hidden: typeof aiResult.threshold !== "number",
                  },
                  { label: "Error", value: aiResult.error, hidden: !aiResult.error },
                ]}
              />
              <p className={classes.formula}>
                trust = {metadata.effectiveWeight}% × {metadata.score}
                {ai.score !== null && ai.score !== undefined ? ` + ${ai.effectiveWeight}% × ${ai.score}` : ""} ={" "}
                <strong>{report.trustScore}</strong>
              </p>
            </div>
          )}

          {tab === "explanation" && (
            <div className={classes.explanation}>
              {aiResult.explanation ? (
                <HeatmapOverlay explanation={aiResult.explanation} imageSrc={imageSrc} blocked={blocked} />
              ) : (
                <p className={classes.muted}>
                  {report.options?.explain
                    ? "The model service did not return an attribution map for this run."
                    : "No attribution map was requested for this verification. Enable \"Explain the AI decision\" before verifying to get a Grad-CAM heatmap."}
                </p>
              )}
            </div>
          )}

          {tab === "provenance" && (
            <div className={classes.provenance}>
              {manifest ? (
                <>
                  <KeyValueList
                    columns={3}
                    dense
                    items={[
                      { label: "Manifest", value: <HashChip value={manifest.manifestId} head={22} tail={10} />, },
                      { label: "Asset", value: <HashChip value={manifest.assetId} head={18} tail={10} /> },
                      { label: "Version", value: `v${manifest.version}` },
                      { label: "Declared origin", value: manifest.originLabel },
                      { label: "Claim generator", value: `${manifest.claimGenerator?.name ?? "—"}${manifest.claimGenerator?.platform ? ` · ${manifest.claimGenerator.platform}` : ""}` },
                      { label: "Registered", value: formatDateTime(manifest.registeredAt) },
                      { label: "Match", value: <MatchBadge match={report.provenance?.match} /> },
                      { label: "pHash distance", value: report.provenance?.phashDistance ?? "—" },
                      { label: "Manifest hash", value: <HashChip value={manifest.manifestHash} /> },
                    ]}
                  />

                  <div className={classes.checksGrid}>
                    <CheckCard
                      title="Manifest signature"
                      ok={checks.signature?.valid}
                      rows={[
                        ["Hash matches", checks.signature?.hashMatches],
                        ["Ed25519 valid", checks.signature?.valid],
                        ["Key id", manifest.signature?.keyId],
                      ]}
                    />
                    <CheckCard
                      title="ZTD ledger"
                      ok={checks.ledger?.found ? checks.ledger?.ok : null}
                      rows={[
                        ["Entry", checks.ledger?.found ? `#${checks.ledger.seq} · ${checks.ledger.status}` : "not found"],
                        ["Block", checks.ledger?.blockIndex ?? "pending"],
                        ["Entry hash valid", checks.ledger?.entryHashValid],
                        ["Chain link valid", checks.ledger?.chainLinkValid],
                        ["Merkle proof valid", checks.ledger?.merkleProofValid],
                        ["Block signature valid", checks.ledger?.blockSignatureValid],
                        ["Manifest hash matches", checks.ledger?.manifestHashMatches],
                      ]}
                    />
                  </div>

                  {history?.timeline?.length ? (
                    <>
                      <h4 className={classes.subheading}>Version history</h4>
                      <ProvenanceTimeline
                        manifests={history.timeline}
                        highlightManifestId={manifest.manifestId}
                        linkBase={manifestLinkBase}
                      />
                    </>
                  ) : (
                    <>
                      <h4 className={classes.subheading}>Matched manifest</h4>
                      <ProvenanceTimeline manifests={[manifest]} highlightManifestId={manifest.manifestId} linkBase={manifestLinkBase} />
                    </>
                  )}
                </>
              ) : (
                <p className={classes.muted}>
                  No registered manifest matched this content. The classification is inferred from embedded metadata
                  and the AI model only.
                </p>
              )}
              <C2paCard c2pa={report.c2pa} containerPresent={embedded.c2pa?.containerPresent} />
              <AttestationCard attestation={report.attestation} />
            </div>
          )}

          {tab === "metadata" && (
            <div className={classes.metadata}>
              <KeyValueList
                columns={3}
                dense
                items={[
                  { label: "Format", value: embedded.format },
                  { label: "Dimensions", value: embedded.width ? `${embedded.width} × ${embedded.height}` : "—" },
                  { label: "C2PA container", value: embedded.c2pa?.containerPresent ? `present (${embedded.c2pa.format})` : "absent" },
                  { label: "EXIF present", value: embedded.exif?.present ? "yes" : "no" },
                  { label: "Make / model", value: embedded.exif?.make ? `${embedded.exif.make} ${embedded.exif.model ?? ""}` : "—" },
                  { label: "Software", value: embedded.exif?.software },
                  { label: "Captured", value: embedded.exif?.dateTimeOriginal ? formatDateTime(embedded.exif.dateTimeOriginal) : "—" },
                  { label: "Lens", value: embedded.exif?.lensModel },
                  { label: "GPS", value: embedded.exif?.hasGps ? "present (not stored)" : "absent" },
                  { label: "XMP creator tool", value: embedded.xmp?.creatorTool },
                  { label: "Digital source type", value: embedded.xmp?.digitalSourceType ?? embedded.iptc?.digitalSourceType },
                  { label: "AI generator hints", value: embedded.aiHints?.detected ? embedded.aiHints.indicators.join(", ") : "none" },
                ]}
              />
              {embedded.xmp?.history?.length ? (
                <>
                  <h4 className={classes.subheading}>XMP edit history</h4>
                  <ul className={classes.historyList}>
                    {embedded.xmp.history.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          )}

          {tab === "raw" && <CodeBlock code={report} language="json" title="verification report" maxHeight={520} />}
        </div>
      </SectionCard>
    </div>
  );
}

function WeightCard({ title, score, weight, effective, note }) {
  const has = typeof score === "number";
  return (
    <div className={classes.weightCard} data-tone={scoreTone(has ? score : null)}>
      <div className={classes.weightHead}>
        <span className={classes.weightTitle}>{title}</span>
        <span className={classes.weightBadge}>
          {effective !== weight ? `${effective}% (configured ${weight}%)` : `${weight}%`}
        </span>
      </div>
      <div className={classes.weightScore}>{has ? score : "n/a"}</div>
      <ScoreBar score={has ? score : 0} tone={scoreTone(has ? score : null)} />
      {note && <p className={classes.weightNote}>{note}</p>}
    </div>
  );
}

/**
 * The verified image, rendered by verdict (SRS UC-07): untrusted content is
 * blurred behind a red overlay with a lock until the viewer chooses to reveal
 * it; suspicious content carries an amber warning.
 */
function EvidencePreview({ src, verdict }) {
  const blocked = verdict === "untrusted";
  const [revealed, setRevealed] = useState(false);
  const hidden = blocked && !revealed;
  return (
    <figure className={classes.preview} data-verdict={verdict}>
      <div className={classes.previewFrame}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="Verified image" className={cn(classes.previewImage, hidden && classes.previewBlocked)} />
        {hidden && (
          <div className={classes.previewOverlay} role="alert">
            <Lock size={18} />
            <strong>Content blocked</strong>
            <span>Potential synthetic or tampered media</span>
            <button type="button" onClick={() => setRevealed(true)}>
              Show anyway
            </button>
          </div>
        )}
      </div>
      {verdict === "suspicious" && (
        <figcaption className={classes.previewWarning}>
          <AlertTriangle size={14} /> Unverified: treat with caution
        </figcaption>
      )}
    </figure>
  );
}

function C2paCard({ c2pa, containerPresent }) {
  if (!c2pa && !containerPresent) return null;
  const state = c2pa?.validationState;
  const ok = state === "Valid" || state === "Trusted" ? true : state === "Invalid" ? false : null;
  return (
    <div className={classes.checksGrid}>
      <CheckCard
        title="External C2PA credential"
        ok={ok}
        rows={[
          ["Validator", c2pa?.available ? "c2pa reference implementation" : c2pa?.error ?? "not run"],
          ["Manifest present", c2pa?.present ?? containerPresent ?? null],
          ["Validation state", state ?? "—"],
          ["Issuer", c2pa?.issuer],
          ["Signed at", c2pa?.signedAt ? formatDateTime(c2pa.signedAt) : null],
          ["Claim generator", c2pa?.claimGenerator],
          ["Digital source type", c2pa?.digitalSourceType?.split("/").pop()],
          ["Failures", c2pa?.failures?.length ? c2pa.failures.join(", ") : null],
        ]}
      />
    </div>
  );
}

function AttestationCard({ attestation }) {
  if (!attestation) return null;
  return (
    <>
      <h4 className={classes.subheading}>Platform attestation</h4>
      <KeyValueList
        columns={2}
        dense
        items={[
          { label: "Algorithm", value: attestation.algorithm },
          { label: "Signer key id", value: <HashChip value={attestation.signerKeyId} head={16} tail={6} /> },
          { label: "Digest (SHA-256)", value: <HashChip value={attestation.digest} /> },
          { label: "Signature", value: <HashChip value={attestation.signature} head={16} tail={8} /> },
        ]}
      />
      <p className={classes.muted}>
        The digest covers {attestation.fields?.join(", ")}. Verify the signature with the platform public key from{" "}
        <code>GET /api/v1/ledger/public-key</code>. The PDF report carries the same attestation.
      </p>
    </>
  );
}

function CheckCard({ title, ok, rows }) {
  const tone = ok === true ? "success" : ok === false ? "danger" : "neutral";
  return (
    <div className={classes.checkCard}>
      <div className={classes.checkHead}>
        <span className={classes.checkTitle}>{title}</span>
        <ToneBadge tone={tone}>{ok === true ? "verified" : ok === false ? "failed" : "n/a"}</ToneBadge>
      </div>
      <ul className={classes.checkRows}>
        {rows.map(([label, value]) => (
          <li key={label}>
            <span>{label}</span>
            <span className={classes.checkValue}>{renderCheckValue(value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function renderCheckValue(value) {
  if (value === true) return <span className={classes.ok}>✓</span>;
  if (value === false) return <span className={classes.bad}>✕</span>;
  if (value === null || value === undefined) return "—";
  return String(value);
}

export function SignalList({ signals = [], compact = false }) {
  if (!signals.length) return <p className={classes.muted}>No signals were raised for this run.</p>;
  return (
    <ul className={cn(classes.signals, compact && classes.signalsCompact)}>
      {signals.map((s, i) => {
        const Icon = severityIcon[s.severity] ?? Info;
        return (
          <li key={`${s.code}-${i}`} className={classes.signal} data-tone={SEVERITY_TONES[s.severity] ?? "neutral"}>
            <Icon size={16} strokeWidth={1.9} className={classes.signalIcon} />
            <div>
              <span className={classes.signalCode}>{humanizeCode(s.code)}</span>
              <p className={classes.signalMessage}>{s.message}</p>
            </div>
            <ToneBadge tone={SEVERITY_TONES[s.severity] ?? "neutral"}>{s.severity}</ToneBadge>
          </li>
        );
      })}
    </ul>
  );
}
