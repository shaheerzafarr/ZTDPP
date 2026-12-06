"use client";
import Link from "next/link";
import { Sidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { logout } from "@/store/auth/authSlice";
import {
  Activity,
  ArrowLeftRight,
  BookOpen,
  Boxes,
  Blocks,
  KeyRound,
  LayoutGrid,
  LogOut,
  ScanSearch,
  Settings,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { usePathname, useRouter } from "next/navigation";
import useAxios from "@/interceptor/useAxios";
import { useState } from "react";
import { clearAllCookies } from "@/resources/utils/cookie";
import { getDisplayName, getInitials, getRoleName } from "@/resources/utils/helper";
import { ROLE_SUPER_ADMIN } from "@/resources/constants/ztdpp";
import { APP_CONFIG } from "@/config";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import classes from "./AppSidebar.module.css";

const userNav = [
  {
    label: "Workspace",
    items: [
      { title: "Overview", url: "/dashboard", icon: LayoutGrid },
      { title: "Verify image", url: "/verify", icon: ScanSearch },
      { title: "Verifications", url: "/verifications", icon: Activity },
      { title: "Assets", url: "/assets", icon: Boxes },
    ],
  },
  {
    label: "Developers",
    items: [
      { title: "API keys", url: "/api-keys", icon: KeyRound },
      { title: "Integration docs", url: "/docs", icon: BookOpen },
    ],
  },
];

const adminNav = [
  {
    label: "Console",
    items: [{ title: "Overview", url: "/admin/dashboard", icon: LayoutGrid }],
  },
  {
    label: "Access",
    items: [
      { title: "Users", url: "/admin/users", icon: Users },
      { title: "API keys", url: "/admin/api-keys", icon: KeyRound },
    ],
  },
  {
    label: "Evidence",
    items: [
      { title: "Assets", url: "/admin/assets", icon: Boxes },
      { title: "Verifications", url: "/admin/verifications", icon: Activity },
      { title: "Ledger explorer", url: "/admin/ledger", icon: Blocks },
    ],
  },
  {
    label: "System",
    items: [{ title: "Platform settings", url: "/admin/settings", icon: SlidersHorizontal }],
  },
];

function isNavActive(pathname, path) {
  return pathname === path || pathname.startsWith(path + "/");
}

export function AppSidebar({ mode = "user" }) {
  const dispatch = useDispatch();
  const pathname = usePathname();
  const router = useRouter();
  const { Post } = useAxios();
  const { user } = useSelector((state) => state.authReducer);
  const [loading, setLoading] = useState(false);

  const role = getRoleName(user);
  const isAdmin = role === ROLE_SUPER_ADMIN;
  const groups = mode === "admin" ? adminNav : userNav;
  const userName = getDisplayName(user) || "User";

  const renderNavRow = (item) => {
    const active = isNavActive(pathname, item.url);
    const Icon = item.icon;
    return (
      <Link
        key={item.url}
        href={item.url}
        aria-current={active ? "page" : undefined}
        className={cn(classes.navLink, active && classes.navLinkActive)}
      >
        <Icon className={classes.navIcon} strokeWidth={1.75} />
        <span>{item.title}</span>
      </Link>
    );
  };

  const handleLogout = async () => {
    setLoading(true);
    await Post({ route: "auth/logout", showAlert: false });
    dispatch(logout());
    clearAllCookies();
    router.replace(mode === "admin" ? "/admin/login" : "/login");
    setLoading(false);
  };

  return (
    <Sidebar collapsible="offcanvas" className={classes.sidebarRoot}>
      <aside className={classes.aside}>
        <div className={classes.brand}>
          <BrandMark size={28} inverted className={classes.brandMark} />
          <span className={classes.brandText}>
            <span className={classes.brandName}>{APP_CONFIG.APP_NAME}</span>
            <span className={classes.brandTag}>
              {mode === "admin" ? "Administration" : "Provenance console"}
            </span>
          </span>
        </div>

        <nav className={classes.nav} aria-label="Primary">
          {groups.map((group) => (
            <div key={group.label} className={classes.group}>
              <p className={classes.groupLabel}>{group.label}</p>
              <div className={classes.groupItems}>{group.items.map(renderNavRow)}</div>
            </div>
          ))}
        </nav>

        <div className={classes.secondary}>
          {mode === "user" && renderNavRow({ title: "Account settings", url: "/settings", icon: Settings })}
          {mode === "admin" && isAdmin && (
            <Link href="/dashboard" className={classes.navLink}>
              <ArrowLeftRight className={classes.navIcon} strokeWidth={1.75} />
              <span>Switch to workspace</span>
            </Link>
          )}
          {mode === "user" && isAdmin && (
            <Link href="/admin/dashboard" className={classes.navLink}>
              <ArrowLeftRight className={classes.navIcon} strokeWidth={1.75} />
              <span>Admin console</span>
            </Link>
          )}
        </div>

        <div className={classes.account}>
          <div className={classes.avatar} aria-hidden="true">
            {getInitials(userName) || "U"}
          </div>
          <div className={classes.accountInfo}>
            <p className={classes.accountName}>{userName}</p>
            <p className={classes.accountMeta}>{user?.email ?? role ?? "user"}</p>
          </div>
          <button
            type="button"
            className={classes.logout}
            onClick={() => void handleLogout()}
            disabled={loading}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={16} strokeWidth={1.75} />
          </button>
        </div>
      </aside>
    </Sidebar>
  );
}
