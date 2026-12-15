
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
  const [displayName, setDisplayName] = useState("");
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  useEffect(() => {
    setIsProfileMenuOpen(false);

    if (pathname === "/") {
      setIsAdminSession(false);
      setHasValidSession(false);
      setIsAuthenticated(false);
      setIsStaffSession(false);
      setDisplayName("");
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

        const authenticated = data?.authenticated === true;
        const user = data?.user;

        setHasValidSession(authenticated);
        setIsAuthenticated(
          authenticated && user?.canSaveConfigurations === true
        );
        setIsAdminSession(
          authenticated && user?.role === "ADMIN"
        );
        setIsStaffSession(
          authenticated && !!user?.id && isServiceStaff(user.role)
        );
        setDisplayName(
          authenticated && typeof user?.displayName === "string"
            ? user.displayName
            : ""
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setIsAdminSession(false);
          setHasValidSession(false);
          setIsAuthenticated(false);
          setIsStaffSession(false);
          setDisplayName("");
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

  if (isStaffSession) {
    currentNavItems.push({
      href: "/serwis/praca",
      label: "Praca serwisu",
      icon: "✓",
    });
  }

  if (isAdminSession && isStaffSession) {
    currentNavItems.push({
      href: "/admin/zgloszenia",
      label: "Nadzór zgłoszeń",
      icon: "☷",
    });
  }

  if (pathname === "/") {
    return <>{children}</>;
  }

  const profileTitle =
    displayName ||
    (isAdminMode
      ? "Administrator"
      : isStaffSession
        ? "Technik"
        : isAuthenticated
          ? "Twoje konto"
          : "Tryb gościa");

  const profileSubtitle = isAdminMode
    ? "Konto administratora"
    : isStaffSession
      ? "Konto serwisu"
      : isAuthenticated
        ? "Konto użytkownika"
        : "Zestawy po zalogowaniu";

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Image
              src="/brand/pcmaker-mark.png"
              alt=""
              width={330}
              height={264}
              sizes="40px"
            />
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
              (pathname === item.href ||
                pathname.startsWith(`${item.href}/`)) &&
              !(item.href === "/admin" && pathname !== "/admin") &&
              !(
                item.href === "/serwis" &&
                pathname.startsWith("/serwis/praca")
              );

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
                {isAdminMode
                  ? "Sesja administratora"
                  : isStaffSession
                    ? "Sesja pracownika"
                    : isAuthenticated
                      ? "Konto użytkownika"
                      : "Tryb gościa"}
              </strong>
              <small>
                {isAdminMode
                  ? "Konto administratora"
                  : isStaffSession
                    ? "Konto serwisu"
                    : isAuthenticated
                      ? "Zestawy zapisane w Firebase"
                      : "Zaloguj się, aby zapisywać"}
              </small>
            </div>
          </div>

          <div className="profile-area">
            {hasValidSession ? (
              <>
                <button
                  type="button"
                  className="profile-chip profile-trigger"
                  aria-expanded={isProfileMenuOpen}
                  aria-haspopup="menu"
                  onClick={() =>
                    setIsProfileMenuOpen((open) => !open)
                  }
                >
                  <span className="avatar">
                    {isAdminMode ? "AD" : isStaffSession ? "TE" : "TY"}
                  </span>

                  <span className="profile-copy">
                    <strong>{profileTitle}</strong>
                    <small>{profileSubtitle}</small>
                  </span>

                  <span
                    className={`profile-chevron ${
                      isProfileMenuOpen ? "open" : ""
                    }`}
                    aria-hidden="true"
                  >
                    ▾
                  </span>
                </button>

                {isProfileMenuOpen && (
                  <div className="profile-menu" role="menu">
                    <button
                      type="button"
                      className="profile-menu-item"
                      role="menuitem"
                      disabled
                    >
                      <span>Moje zestawy</span>
                      <small>Wkrótce</small>
                    </button>

                    <button
                      type="button"
                      className="profile-menu-item"
                      role="menuitem"
                      disabled
                    >
                      <span>Ustawienia</span>
                      <small>Wkrótce</small>
                    </button>

                    <div className="profile-menu-divider" />

                    <form
                      className="profile-menu-logout"
                      action="/api/v1/auth/logout"
                      method="post"
                    >
                      <button type="submit" role="menuitem">
                        <span aria-hidden="true">↪</span>
                        Wyloguj się
                      </button>
                    </form>
                  </div>
                )}
              </>
            ) : (
              <Link
                href="/"
                className="profile-chip profile-trigger"
                aria-label="Przejdź do logowania"
              >
                <span className="avatar">TY</span>

                <span className="profile-copy">
                  <strong>Tryb gościa</strong>
                  <small>Zaloguj się do swojego konta</small>
                </span>

                <span className="profile-chevron" aria-hidden="true">
                  →
                </span>
              </Link>
            )}
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            PCMaker <span>/</span>{" "}
            {pathname.startsWith("/admin/zgloszenia")
              ? "Nadzór zgłoszeń"
              : pathname === "/admin"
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
        </header>

        <div className="content-wrap">{children}</div>
      </main>
    </div>
  );
}
