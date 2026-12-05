"use client";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import classes from "./StatsCard.module.css";

/** Metric tile: label, value, optional hint and trend. */
export function StatsCard({ icon, label, value, hint, trend }) {
  return (
    <div className={classes.root}>
      <div className={classes.header}>
        <p className={classes.label}>{label}</p>
        {icon && <span className={classes.icon} aria-hidden="true">{icon}</span>}
      </div>
      <p className={classes.value}>{value}</p>
      {(hint || trend) && (
        <div className={classes.footer}>
          {trend && (
            <span className={classes.trend} data-trend={trend.direction}>
              {trend.direction === "up" && <ArrowUpRight size={12} />}
              {trend.direction === "down" && <ArrowDownRight size={12} />}
              {trend.direction === "neutral" && <Minus size={12} />}
              {trend.value}
            </span>
          )}
          {hint && <span className={classes.hint}>{hint}</span>}
        </div>
      )}
    </div>
  );
}

export default StatsCard;
