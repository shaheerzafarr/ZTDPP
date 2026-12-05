"use client";

import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import Link from "next/link";
import { ScanSearch, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/molecules/PageHeader/PageHeader";
import SectionCard from "@/components/molecules/SectionCard/SectionCard";
import CustomButton from "@/components/atoms/CustomButton/CustomButton";
import FileDropzone from "@/components/organisms/FileDropzone/FileDropzone";
import TrustReport from "@/components/organisms/TrustReport/TrustReport";
import useAxios from "@/interceptor/useAxios";
import { setLastVerification } from "@/store/common/commonSlice";
import shared from "@/styles/shared.module.css";
import classes from "./page.module.css";

export default function VerifyPage() {
  const { Post, Get } = useAxios();
  const dispatch = useDispatch();
  const [file, setFile] = useState(null);
  const [manifestId, setManifestId] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState(null);
  const [explain, setExplain] = useState(true);
  const [retainThumbnail, setRetainThumbnail] = useState(false);
  const [previewSrc, setPreviewSrc] = useState(null);

  // Local preview for the heatmap overlay; it never leaves the browser.
  useEffect(() => {
    if (!file || !file.type?.startsWith("image/")) {
      setPreviewSrc(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const runVerification = async () => {
    if (!file) return;
    setLoading(true);
    setProgress(0);
    setReport(null);
    setHistory(null);

    const form = new FormData();
    form.append("file", file);

    const { response } = await Post({
      route: "verifications",
      params: {
        ...(manifestId.trim() ? { manifestId: manifestId.trim() } : {}),
        explain: String(explain),
        retainThumbnail: String(retainThumbnail),
      },
      data: form,
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120000,
      onUploadProgress: (e) => {
        if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
      },
    });

    if (response?.data) {
      const data = response.data;
      setReport(data);
      dispatch(setLastVerification({ verificationId: data.verificationId, trustScore: data.trustScore, verdict: data.verdict }));
      toast.success(`Trust score ${data.trustScore} · ${data.verdictLabel}`);

      const assetId = data.provenance?.manifest?.assetId;
      if (assetId && data.provenance?.manifest) {
        // The matched asset may belong to another platform; history is optional.
        const h = await Get({ route: `assets/${encodeURIComponent(assetId)}/history`, showAlert: false });
        if (h.response?.data) setHistory(h.response.data);
      }
    }
    setLoading(false);
  };

  const reset = () => {
    setFile(null);
    setManifestId("");
    setReport(null);
    setHistory(null);
    setProgress(0);
  };

  return (
    <div className={shared.stack}>
      <PageHeader
        title="Image integrity analysis"
        subtitle="Inspect origin claims, tamper signals, metadata, and model evidence in one verification run."
        actions={
          report && (
            <CustomButton variant="outline" onClick={reset} leftIcon={<RotateCcw size={16} />}>
              Verify another
            </CustomButton>
          )
        }
      />

      {!report && (
        <SectionCard
          title="Start a verification"
          description="Your image is processed in memory to produce an evidence report. The uploaded file is not retained unless you opt in to a thumbnail."
        >
          <div className={classes.uploadGrid}>
            <div>
              <FileDropzone file={file} onChange={setFile} disabled={loading} />
              <label htmlFor="manifest-reference" className={classes.inputLabel}>Manifest reference <span>Optional</span></label>
              <input id="manifest-reference" value={manifestId} onChange={e => setManifestId(e.target.value)}
                maxLength={100} disabled={loading} placeholder="urn:ztdpp:manifest:..." className={classes.manifestInput} />
              <p className={classes.inputHint}>Use the publisher&apos;s manifest reference when multiple claims exist for the same image.</p>
              <p className={classes.inputLabel}>Options</p>
              <div className={shared.checkList}>
                <label className={shared.checkItem}>
                  <input type="checkbox" checked={explain} onChange={(e) => setExplain(e.target.checked)} disabled={loading} />
                  <span>
                    <span className={shared.checkTitle}>Explain the AI decision</span>
                    <span className={shared.checkDesc}>Return a Grad-CAM heatmap of the regions that drove the model. Adds about a second.</span>
                  </span>
                </label>
                <label className={shared.checkItem}>
                  <input type="checkbox" checked={retainThumbnail} onChange={(e) => setRetainThumbnail(e.target.checked)} disabled={loading} />
                  <span>
                    <span className={shared.checkTitle}>Keep a thumbnail with the report</span>
                    <span className={shared.checkDesc}>Stores a 320 px JPEG so the heatmap and PDF can show the picture later. Off by default: no image content is stored otherwise.</span>
                  </span>
                </label>
              </div>
            </div>
            <div className={classes.side}>
              <p className={classes.pipelineLabel}>What the run checks</p>
              <ol className={classes.steps}>
                <li><strong>Fingerprint</strong><span>SHA-256, pHash and dHash; EXIF, XMP, IPTC and C2PA container scan.</span></li>
                <li><strong>Provenance</strong><span>Exact or perceptual manifest match, Ed25519 signature and ledger Merkle proof.</span></li>
                <li><strong>Model signal</strong><span>AI-generated probability when the model service is enabled. No signal is not proof of camera origin.</span></li>
                <li><strong>Trust verdict</strong><span>Weighted score with every contributing signal listed.</span></li>
              </ol>
              <CustomButton
                onClick={runVerification}
                disabled={!file || loading}
                loading={loading}
                fullWidth
                leftIcon={<ScanSearch size={16} />}
              >
                {loading ? (progress < 100 ? `Uploading ${progress}%` : "Analysing…") : "Run verification"}
              </CustomButton>
              <p className={shared.muted}>
                Verifying from your own platform? See the{" "}
                <Link href="/docs" className={shared.linkButton}>
                  integration docs
                </Link>
                .
              </p>
            </div>
          </div>
        </SectionCard>
      )}

      {report && (
        <>
          <div className={classes.reportMeta}>
            <span className={shared.muted}>
              Verification <code className={classes.reportId}>{report.verificationId}</code> · processed in {report.processingMs} ms
            </span>
            <Link href={`/verifications/${encodeURIComponent(report.verificationId)}`} className={shared.linkButton}>
              Permanent link
            </Link>
          </div>
          <TrustReport
            report={report}
            history={history}
            manifestLinkBase="/assets/manifest"
            previewSrc={previewSrc}
            pdfRoute={`verifications/${encodeURIComponent(report.verificationId)}/pdf`}
          />
        </>
      )}
    </div>
  );
}
