"use client";
import { AlertTriangle } from "lucide-react";
import Modal from "@/components/organisms/Modal/Modal";
import CustomButton from "@/components/atoms/CustomButton/CustomButton";
import classes from "./AreYouSure.module.css";

export default function AreYouSure({
  show, setShow,
  message = "This action cannot be undone. Please confirm if you'd like to continue.",
  text = "Are you sure?", buttonText = "Confirm", handleConfirm, loading = false,
  destructive = true,
}) {
  return (
    <Modal show={show} setShow={setShow} size="small" showHeader={false}>
      <div className={classes.wrapper}>
        <span className={classes.icon} data-destructive={destructive} aria-hidden="true">
          <AlertTriangle size={18} strokeWidth={1.9} />
        </span>
        <div className={classes.textBlock}>
          <h2 className={classes.heading}>{text}</h2>
          <p className={classes.message}>{message}</p>
        </div>
      </div>
      <div className={classes.actions}>
        <CustomButton variant="outline" onClick={() => setShow(false)}>Cancel</CustomButton>
        <CustomButton variant={destructive ? "danger" : "primary"} onClick={handleConfirm} loading={loading} disabled={loading}>{buttonText}</CustomButton>
      </div>
    </Modal>
  );
}
