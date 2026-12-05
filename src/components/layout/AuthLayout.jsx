"use client";
import React from "react";
import { APP_CONFIG } from "@/config";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import classes from "./AuthLayout.module.css";

/** Illustrative record shown beside the sign-in form. Static, labelled as a specimen. */
const SPECIMEN = [
  ["Content hash", "sha256:9f2c…41ab"],
  ["Manifest", "urn:ztdpp:manifest:…7c1e"],
  ["Signature", "Ed25519 · valid"],
  ["Ledger", "Block 1,204 · Merkle proof valid"],
];

export default function AuthLayout({ children, badge }) {
  return (
    <div className={classes.wrapper}>
      <aside className={classes.contextPanel}>
        <div className={classes.brand}>
          <BrandMark size={30} inverted />
          <span className={classes.brandText}>
            <span className={classes.brandName}>{APP_CONFIG.APP_NAME}</span>
            <span className={classes.brandTag}>Zero Trust Digital Provenance Platform</span>
          </span>
        </div>

        <div className={classes.message}>
          <h2>Evidence-grade provenance for digital images.</h2>
          <p>
            Register what an image is and where it came from, anchor the claim in a signed ledger, and
            verify any copy against it with explainable trust scoring.
          </p>
        </div>

        <figure className={classes.specimen} aria-label="Example verification record">
          <figcaption className={classes.specimenHead}>
            <span>Verification record</span>
            <span className={classes.specimenTag}>Specimen</span>
          </figcaption>
          <dl className={classes.specimenBody}>
            {SPECIMEN.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className={classes.specimenFoot}>
            <span className={classes.verdict}>Trusted</span>
            <span className={classes.score}>
              Trust score <strong>92</strong>
            </span>
          </div>
        </figure>

        <p className={classes.legal}>
          Records a publisher&apos;s declaration and the evidence around it. It does not by itself prove copyright or authorship.
        </p>
      </aside>

      <main className={classes.formPanel}>
        <div className={classes.formInner}>
          <div className={classes.mobileBrand}>
            <BrandMark size={28} />
            <span className={classes.mobileBrandName}>{APP_CONFIG.APP_NAME}</span>
          </div>
          {badge && <span className={classes.badge}>{badge}</span>}
          {children}
        </div>
        <p className={classes.securityNote}>Sessions use HTTP-only cookies and origin-checked requests.</p>
      </main>
    </div>
  );
}
