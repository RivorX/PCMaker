
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { isServiceStaff } from "@/lib/service-ticket-workflow";

const navItems = [
  { href: "/home", label: "Przegląd", icon: "⌂" },
  { href: "/katalog", label: "Katalog części", icon: "▤" },
  { href: "/konfigurator", label: "Konfigurator", icon: "▦" },
  { href: "/serwis", label: "Serwis sprzętu", icon: "♧" },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const [isAdminSession, setIsAdminSession] = useState(false);
  const [hasValidSession, setHasValidSession] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isStaffSession, setIsStaffSession] = useState(false);

  useEffect(() => {
    if (pathname === "/") {
      setIsAdminSession(false);
      setIsAuthenticated(false);
      setIsStaffSession(false);
      return;
    }

    const controller = new AbortController();

    fetch("/api/v1/auth/session", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return response.json();
      })
      .then((data) => {
        if (controller.signal.aborted) return;

        setHasValidSession(data?.authenticated === true);
        setIsAuthenticated(data?.authenticated === true && data?.user?.canSaveConfigurations === true);
        setIsAdminSession(data?.authenticated === true && data?.user?.role === "ADMIN");
        setIsStaffSession(data?.authenticated === true && !!data?.user?.id && isServiceStaff(data.user.role));
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setIsAdminSession(false);
          setHasValidSession(false);
          setIsAuthenticated(false);
          setIsStaffSession(false);
        }
      });

    return () => controller.abort();
  }, [pathname]);

  const isAdminMode =
    pathname.startsWith("/admin") || isAdminSession;

  const currentNavItems = navItems.map((item) =>
    item.href === "/home" && isAdminMode
      ? {
          ...item,
          href: "/admin",
          label: "Panel administratora",
        }
      : item
  );

  if (isStaffSession) currentNavItems.push({ href: "/serwis/praca", label: "Praca serwisu", icon: "✓" });
  if (isAdminSession && isStaffSession) currentNavItems.push({ href: "/admin/zgloszenia", label: "Nadzór zgłoszeń", icon: "☷" });

  if (pathname === "/") {
    return <>{children}</>;
  }

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Image src="/brand/pcmaker-mark.png" alt="" width={330} height={264} sizes="40px" />
          </span>
          <span>
            <strong>PCMaker</strong>
            <small>centrum sprzętu</small>
          </span>
        </div>

        <div className="sidebar-label">Workspace</div>

        <nav className="main-nav" aria-label="Główna nawigacja">
          {currentNavItems.map((item) => {
            const active =
              (pathname === item.href || pathname.startsWith(`${item.href}/`)) &&
              !(item.href === "/admin" && pathname !== "/admin") &&
              !(item.href === "/serwis" && pathname.startsWith("/serwis/praca"));

            return (
              <Link
                className={active ? "nav-link active" : "nav-link"}
                href={item.href}
                key={item.href}
                aria-current={active ? "page" : undefined}
              >
                <span className="nav-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
                {active && (
                  <span className="nav-dot" aria-hidden="true" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="connection-card">
            <span className="status-dot" />
            <div>
              <strong>
                {isAdminMode ? "Sesja administratora" : isStaffSession ? "Sesja pracownika" : isAuthenticated ? "Konto użytkownika" : "Tryb gościa"}
              </strong>
              <small>
                {isAdminMode ? "Konto administratora" : isStaffSession ? "Konto serwisu" : isAuthenticated ? "Zestawy zapisane w Firebase" : "Zaloguj się, aby zapisywać"}
              </small>
            </div>
          </div>

          <div className="profile-chip">
            <span className="avatar">{isAdminMode ? "AD" : isStaffSession ? "TE" : "TY"}</span>
            <span>
              <strong>
                {isAdminMode ? "Administrator" : isStaffSession ? "Technik" : isAuthenticated ? "Twoje konto" : "Tryb gościa"}
              </strong>
              <small>
                {isAdminMode ? "PCMaker Admin" : isStaffSession ? "Obsługa zgłoszeń" : isAuthenticated ? "Zapis zestawów online" : "Zestawy po zalogowaniu"}
              </small>
            </span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            PCMaker <span>/</span>{" "}
            {pathname.startsWith("/admin/zgloszenia") ? "Nadzór zgłoszeń" : pathname === "/admin"
              ? "Panel administratora"
              : pathname === "/home"
                ? "Przegląd"
                : pathname.startsWith("/katalog")
                  ? "Katalog części"
                : pathname.startsWith("/serwis/praca")
                  ? "Praca serwisu"
                : pathname.startsWith("/serwis")
                  ? "Serwis sprzętu"
                  : "Konfigurator"}
          </div>

          <div className="topbar-actions">
            <span className="environment-pill">
              <span className="status-dot" />{isAdminMode ? "sesja administratora" : isAuthenticated ? "konto aktywne" : "wymagane logowanie"}
            </span>

            {hasValidSession && (
              <form
                className="shell-logout-form"
                action="/api/v1/auth/logout"
                method="post"
              >
                <button
                  type="submit"
                  className="shell-logout-button"
                  title="Zakończ sesję i wróć do logowania"
                >
                  <span aria-hidden="true">↪</span>
                  Wyloguj się
                </button>
              </form>
            )}
          </div>
        </header>

        <div className="content-wrap">{children}</div>
      </main>
    </div>
  );
}
