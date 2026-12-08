
"use client";

import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  hasGuestConfigurationDraft,
  readConfigurationHandoff,
} from "@/lib/configuration-handoff";

type AuthMode =
  | "login"
  | "register"
  | "activate"
  | "forgot"
  | "reset"
  | "checking";

const EMPTY_ACTIVATION_CODE = ["", "", "", "", "", ""];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export default function LoginPage() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [registrationEmail, setRegistrationEmail] = useState("");
  const [registrationPassword, setRegistrationPassword] = useState("");
  const [activationEmail, setActivationEmail] = useState("");
  const [activationCode, setActivationCode] = useState<string[]>(
    EMPTY_ACTIVATION_CODE
  );
  const [canResendActivation, setCanResendActivation] = useState(false);
  const [isResendingActivation, setIsResendingActivation] = useState(false);

  const activationInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const activationRequestInProgress = useRef(false);

  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("resetToken");

    if (!token) return;

    let cancelled = false;

    setMode("checking");
    setResetToken(token);
    setMessage("");

    async function validateToken() {
      try {
        const response = await fetch("/api/v1/auth/validate-reset-token", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token }),
        });

        const result = await response.json();

        if (cancelled) return;

        if (!response.ok || !result.valid) {
          window.history.replaceState({}, "", "/");
          setResetToken("");
          setMode("login");
          setMessage(
            result.error ?? "Link resetowania hasła jest nieprawidłowy."
          );
          return;
        }

        setMode("reset");
      } catch {
        if (cancelled) return;

        window.history.replaceState({}, "", "/");
        setResetToken("");
        setMode("login");
        setMessage("Nie udało się zweryfikować linku. Spróbuj ponownie.");
      }
    }

    validateToken();

    return () => {
      cancelled = true;
    };
  }, []);

  function changeMode(newMode: "login" | "register") {
    setMode(newMode);
    setMessage("");
    setActivationEmail("");
    setActivationCode([...EMPTY_ACTIVATION_CODE]);
    setCanResendActivation(false);
    setRegistrationEmail("");
    setRegistrationPassword("");
  }

  function openForgotMode() {
    setMode("forgot");
    setMessage("");
  }

  async function handleResendActivation() {
    if (!activationEmail || isResendingActivation) return;

    setIsResendingActivation(true);
    setMessage("");

    try {
      const response = await fetch("/api/v1/auth/resend-activation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: activationEmail,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(
          result.error ?? "Nie udało się wysłać wiadomości. Spróbuj ponownie."
        );
        return;
      }

      setActivationCode([...EMPTY_ACTIVATION_CODE]);

      setMessage(
        result.message ??
          "Link aktywacyjny został wysłany ponownie. Sprawdź swoją skrzynkę pocztową."
      );

      activationInputRefs.current[0]?.focus();
    } catch {
      setMessage("Nie udało się połączyć z serwerem. Spróbuj ponownie.");
    } finally {
      setIsResendingActivation(false);
    }
  }

  async function submitActivation(code: string) {
    if (
      activationRequestInProgress.current ||
      isSubmitting ||
      code.length !== 6
    ) {
      return;
    }

    if (!activationEmail) {
      setMessage(
        "Nie znamy adresu e-mail przypisanego do konta. Wróć do logowania i użyj adresu e-mail zamiast loginu."
      );
      return;
    }

    activationRequestInProgress.current = true;
    setIsSubmitting(true);
    setMessage("");

    try {
      const response = await fetch("/api/v1/auth/activate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: activationEmail.trim().toLowerCase(),
          code,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error ?? "Nie udało się aktywować konta.");
        return;
      }

      setMode("login");
      setActivationEmail("");
      setActivationCode([...EMPTY_ACTIVATION_CODE]);
      setCanResendActivation(false);
      setMessage(
        result.message ??
          "Konto zostało aktywowane. Możesz się zalogować."
      );
    } catch {
      setMessage("Nie udało się połączyć z serwerem. Spróbuj ponownie.");
    } finally {
      activationRequestInProgress.current = false;
      setIsSubmitting(false);
    }
  }

  function updateActivationCode(index: number, value: string) {
    if (isSubmitting) return;

    const digits = value.replace(/\D/g, "");
    const nextCode = [...activationCode];

    if (digits.length > 1) {
      const pastedDigits = digits.slice(0, 6 - index);

      for (let i = 0; i < pastedDigits.length; i++) {
        nextCode[index + i] = pastedDigits[i];
      }

      setActivationCode(nextCode);

      const nextFocusIndex = Math.min(index + pastedDigits.length, 5);
      activationInputRefs.current[nextFocusIndex]?.focus();
    } else {
      nextCode[index] = digits.slice(-1);
      setActivationCode(nextCode);

      if (digits && index < 5) {
        activationInputRefs.current[index + 1]?.focus();
      }
    }

    if (nextCode.every((digit) => digit !== "")) {
      void submitActivation(nextCode.join(""));
    }
  }

  function handleActivationKeyDown(
    index: number,
    event: KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === "Backspace" && !activationCode[index] && index > 0) {
      activationInputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      activationInputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < 5) {
      event.preventDefault();
      activationInputRefs.current[index + 1]?.focus();
    }
  }

  function handleActivationPaste(
    index: number,
    event: ClipboardEvent<HTMLInputElement>
  ) {
    event.preventDefault();

    if (isSubmitting) return;

    const digits = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6 - index);

    if (!digits) return;

    const nextCode = [...activationCode];

    for (let i = 0; i < digits.length; i++) {
      nextCode[index + i] = digits[i];
    }

    setActivationCode(nextCode);

    const nextFocusIndex = Math.min(index + digits.length, 5);
    activationInputRefs.current[nextFocusIndex]?.focus();

    if (nextCode.every((digit) => digit !== "")) {
      void submitActivation(nextCode.join(""));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (isSubmitting || mode === "checking" || mode === "activate") return;

    const formData = new FormData(event.currentTarget);
    const rememberMe = formData.get("rememberMe") === "on";
    setIsSubmitting(true);

    try {
      if (mode === "register") {
        const firstName = String(formData.get("firstName") ?? "").trim();
        const lastName = String(formData.get("lastName") ?? "").trim();
        const email = String(formData.get("email") ?? "").trim();
        const password = String(formData.get("password") ?? "");
        const confirmPassword = String(
          formData.get("confirm-password") ?? ""
        );

        if (password !== confirmPassword) {
          setMessage("Podane hasła nie są identyczne.");
          return;
        }

        setActivationEmail(email.toLowerCase());
        setCanResendActivation(false);
        setActivationCode([...EMPTY_ACTIVATION_CODE]);

        const response = await fetch("/api/v1/auth/register", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            firstName,
            lastName,
            email,
            password,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          if (response.status >= 500) {
            setCanResendActivation(true);
          }

          setMessage(result.error ?? "Nie udało się utworzyć konta.");
          return;
        }

        setCanResendActivation(true);
        setMode("activate");
        setMessage(
          result.message ??
            "Konto zostało utworzone. Sprawdź pocztę i wpisz kod aktywacyjny."
        );
        return;
      }

      if (mode === "forgot") {
        const email = String(formData.get("email") ?? "").trim();

        const response = await fetch("/api/v1/auth/forgot-password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        });

        const result = await response.json();

        if (!response.ok) {
          setMessage(result.error ?? "Nie udało się wysłać wiadomości.");
          return;
        }

        setMessage(
          result.message ??
            "Jeśli konto z podanym adresem istnieje, wysłaliśmy wiadomość z instrukcją resetowania hasła."
        );
        return;
      }

      if (mode === "reset") {
        const password = String(formData.get("password") ?? "");
        const confirmPassword = String(
          formData.get("confirm-password") ?? ""
        );

        if (password !== confirmPassword) {
          setMessage("Podane hasła nie są identyczne.");
          return;
        }

        if (!resetToken) {
          setMessage("Brak prawidłowego tokenu resetowania hasła.");
          return;
        }

        const response = await fetch("/api/v1/auth/reset-password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token: resetToken,
            password,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          setMessage(result.error ?? "Nie udało się zmienić hasła.");
          return;
        }

        window.history.replaceState({}, "", "/");
        setResetToken("");
        setMode("login");
        setMessage(
          result.message ?? "Hasło zostało zmienione. Możesz się zalogować."
        );

        return;
      }

      const identifier = String(formData.get("identifier") ?? "").trim();
      const password = String(formData.get("password") ?? "");

      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          identifier,
          password,
          rememberMe,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        if (result.code === "ACCOUNT_NOT_ACTIVATED") {
          const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
            identifier
          );

          setActivationEmail(
            looksLikeEmail ? identifier.toLowerCase() : ""
          );
          setActivationCode([...EMPTY_ACTIVATION_CODE]);
          setCanResendActivation(true);
          setMode("activate");
        } else {
          setActivationEmail("");
          setCanResendActivation(false);
        }

        setMessage(result.error ?? "Nieprawidłowy e-mail lub hasło.");
        return;
      }

      const returnTo = new URLSearchParams(
        window.location.search
      ).get("returnTo");

      const accountCanSaveConfigurations = result.accountBacked === true;
      let hasLocalDraft = false;

      if (accountCanSaveConfigurations) {
        try {
          hasLocalDraft = hasGuestConfigurationDraft(window.localStorage);

          if (!hasLocalDraft) {
            hasLocalDraft =
              readConfigurationHandoff(window.sessionStorage) !== null;
          }
        } catch {
          // Keep the normal post-login destination when browser storage is unavailable.
        }
      }

      const destination =
        accountCanSaveConfigurations &&
        (returnTo === "/konfigurator" || hasLocalDraft)
          ? "/konfigurator"
          : result.role === "ADMIN"
            ? "/admin"
            : "/home";

      router.replace(destination);
      router.refresh();
    } catch {
      if (mode === "register") {
        setCanResendActivation(true);
      }

      setMessage("Nie udało się połączyć z serwerem. Spróbuj ponownie.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isActivate = mode === "activate";
  const isForgot = mode === "forgot";
  const isReset = mode === "reset";
  const isChecking = mode === "checking";

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <Link href="/" className="auth-brand">
          <span className="auth-brand-icon">P</span>
          <span>
            PC<span className="auth-brand-accent">maker</span>
          </span>
        </Link>

        <div className="auth-visual-content">
          <p className="eyebrow">PCMAKER / WARSZTAT</p>

          <h1>
            Twój warsztat.
            <br />
            <em>Czeka.</em>
          </h1>

          <p>
            Konfiguracje, drafty i zgłoszenia serwisowe
            są zapisane — gotowe, gdy wrócisz.
          </p>

          <div className="auth-workspace-preview" aria-hidden="true">
            <div className="auth-workspace-head">
              <span className="auth-workspace-badge">TWÓJ WARSZTAT</span>
              <span className="auth-workspace-live">
                <span className="auth-workspace-live-dot" />
                online
              </span>
            </div>

            <ul className="auth-workspace-list">
              <li>
                <span className="auth-workspace-status status-teal" />
                <div className="auth-workspace-text">
                  <strong>Konfiguracja · Setup do gier</strong>
                  <small>3 podzespoły · gotowe</small>
                </div>
              </li>
              <li>
                <span className="auth-workspace-status status-amber" />
                <div className="auth-workspace-text">
                  <strong>Zgłoszenie serwis · Dysk SSD</strong>
                  <small>Draft · edytowany 2 dni temu</small>
                </div>
              </li>
              <li>
                <span className="auth-workspace-status status-muted" />
                <div className="auth-workspace-text">
                  <strong>Serwis</strong>
                  <small>Brak aktywnych zgłoszeń</small>
                </div>
              </li>
            </ul>

            <div className="auth-workspace-foot">
              Zapisane — czekają na Ciebie
              <span>→</span>
            </div>
          </div>
        </div>

        <p className="auth-footer-note">
          TWÓJ WARSZTAT · TWOJE PROJEKTY CZEKAJĄ
        </p>
      </section>

      <section className="auth-form-side">
        <div className="auth-form-container">
          <div className="auth-mobile-brand">
            <span className="auth-brand-icon">P</span>
            <span>
              PC<span className="auth-brand-accent">maker</span>
            </span>
          </div>

          <div className="auth-heading">
            <p className="eyebrow">
              {isLogin
                ? "WITAJ PONOWNIE"
                : isRegister
                  ? "DOŁĄCZ DO PCMAKER"
                  : isActivate
                    ? "AKTYWACJA KONTA"
                    : isForgot
                      ? "ODZYSKIWANIE DOSTĘPU"
                      : isReset
                        ? "NOWE HASŁO"
                        : "WERYFIKACJA LINKU"}
            </p>

            <h2>
              {isLogin
                ? "Zaloguj się."
                : isRegister
                  ? "Utwórz konto."
                  : isActivate
                    ? "Wpisz kod."
                    : isForgot
                      ? "Resetuj hasło."
                      : isReset
                        ? "Ustaw nowe hasło."
                        : "Sprawdzanie linku."}
            </h2>

            <p>
              {isLogin
                ? "Zaloguj się, aby przejść do swojego workspace."
                : isRegister
                  ? "Utwórz konto, aby w przyszłości korzystać ze wszystkich funkcji PCMaker."
                  : isActivate
                    ? "Wpisz sześciocyfrowy kod wysłany na Twój adres e-mail, aby aktywować konto."
                    : isForgot
                      ? "Podaj adres e-mail przypisany do konta. Wyślemy na niego link do zmiany hasła."
                      : isReset
                        ? "Wprowadź nowe hasło do swojego konta."
                        : "Trwa sprawdzanie poprawności linku resetowania hasła."}
            </p>
          </div>

          {(isLogin || isRegister) && (
            <div className="auth-switch" aria-label="Wybierz formularz">
              <button
                type="button"
                className={isLogin ? "active" : ""}
                aria-pressed={isLogin}
                onClick={() => changeMode("login")}
              >
                Logowanie
              </button>

              <button
                type="button"
                className={isRegister ? "active" : ""}
                aria-pressed={isRegister}
                onClick={() => changeMode("register")}
              >
                Rejestracja
              </button>
            </div>
          )}

          {isChecking ? (
            <p className="auth-message" role="status">
              Weryfikowanie linku resetowania hasła...
            </p>
          ) : (
            <form
              key={mode}
              className="auth-form"
              onSubmit={handleSubmit}
            >
              {isLogin && (
                <div className="auth-field">
                  <label htmlFor="identifier">
                    Adres e-mail
                  </label>

                  <input
                    id="identifier"
                    name="identifier"
                    type="text"
                    inputMode="email"
                    placeholder="Wprowadź adres e-mail"
                    autoComplete="email"
                    required
                  />
                </div>
              )}

              {isActivate && (
                <>
                  <div className="auth-field">
                    <label>Adres e-mail</label>

                    <div
                      style={{
                        padding: "13px 15px",
                        border: "1px solid var(--auth-border, #343434)",
                        borderRadius: "8px",
                        background: "rgba(255,255,255,0.035)",
                        color: "var(--auth-text, inherit)",
                        fontSize: "15px",
                        fontWeight: 500,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {activationEmail || "Adres e-mail podany przy rejestracji"}
                    </div>
                  </div>

                  <div className="auth-field">
                    <label id="activation-code-label">
                      Sześciocyfrowy kod aktywacyjny
                    </label>

                    <div
                      role="group"
                      aria-labelledby="activation-code-label"
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "8px",
                        marginTop: "8px",
                      }}
                    >
                      {activationCode.map((digit, index) => (
                        <input
                          key={index}
                          ref={(element) => {
                            activationInputRefs.current[index] = element;
                          }}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={6}
                          value={digit}
                          disabled={isSubmitting || !activationEmail}
                          aria-label={`Cyfra ${index + 1} z 6`}
                          autoComplete={index === 0 ? "one-time-code" : "off"}
                          onChange={(event) =>
                            updateActivationCode(index, event.target.value)
                          }
                          onKeyDown={(event) =>
                            handleActivationKeyDown(index, event)
                          }
                          onPaste={(event) =>
                            handleActivationPaste(index, event)
                          }
                          style={{
                            width: "100%",
                            minWidth: 0,
                            height: "58px",
                            padding: 0,
                            border: "1px solid #555555",
                            borderRadius: "9px",
                            background: "#1c1c1c",
                            color: "#ffffff",
                            textAlign: "center",
                            fontSize: "24px",
                            fontWeight: 700,
                            fontVariantNumeric: "tabular-nums",
                            outline: "none",
                            outlineOffset: "3px",
                            opacity: isSubmitting || !activationEmail ? 0.6 : 1,
                          }}
                        />
                      ))}
                    </div>

                    <p
                      style={{
                        marginTop: "10px",
                        fontSize: "12px",
                        opacity: 0.65,
                        lineHeight: 1.5,
                      }}
                    >
                      Wpisz kod lub wklej wszystkie sześć cyfr. Konto
                      aktywuje się automatycznie po uzupełnieniu pól.
                    </p>
                  </div>

                  {isSubmitting && (
                    <p className="auth-message" role="status">
                      Weryfikowanie kodu i aktywowanie konta...
                    </p>
                  )}
                </>
              )}

              {isRegister && (
                <>
                  <div className="auth-field">
                    <label htmlFor="firstName">Imię</label>
                    <input
                      id="firstName"
                      name="firstName"
                      type="text"
                      placeholder="Jan"
                      autoComplete="given-name"
                      required
                    />
                  </div>

                  <div className="auth-field">
                    <label htmlFor="lastName">Nazwisko</label>
                    <input
                      id="lastName"
                      name="lastName"
                      type="text"
                      placeholder="Kowalski"
                      autoComplete="family-name"
                      required
                    />
                  </div>

                  <div className="auth-field">
                    <label htmlFor="email">Adres e-mail</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="jan@example.com"
                      autoComplete="email"
                      value={registrationEmail}
                      onChange={(event) => setRegistrationEmail(event.target.value)}
                      required
                    />

                    {registrationEmail.length > 0 &&
                      !EMAIL_PATTERN.test(registrationEmail.trim()) && (
                        <p
                          style={{
                            marginTop: "7px",
                            color: "#c24141",
                            fontSize: "12px",
                            lineHeight: 1.5,
                          }}
                        >
                          Podaj prawidłowy adres e-mail, np. jan@example.com.
                        </p>
                      )}
                  </div>
                </>
              )}

              {isForgot && (
                <div className="auth-field">
                  <label htmlFor="email">Adres e-mail</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="jan@example.com"
                    autoComplete="email"
                    required
                  />
                </div>
              )}

              {(isLogin || isRegister || isReset) && (
                <div className="auth-field">
                  <label htmlFor="password">
                    {isReset ? "Nowe hasło" : "Hasło"}
                  </label>

                  <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder={
                      isReset ? "Wprowadź nowe hasło" : "Wprowadź hasło"
                    }
                    autoComplete={
                      isLogin ? "current-password" : "new-password"
                    }
                    minLength={isRegister || isReset ? 8 : undefined}
                    required
                  />
                </div>
              )}

              {(isRegister || isReset) && (
                <div className="auth-field">
                  <label htmlFor="confirm-password">
                    Powtórz hasło
                  </label>

                  <input
                    id="confirm-password"
                    name="confirm-password"
                    type="password"
                    placeholder="Wpisz hasło ponownie"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
              )}

              {isLogin && (
                <div className="auth-form-options">
                  <label className="auth-checkbox">
                    <input type="checkbox" name="rememberMe" />
                    <span>Zapamiętaj mnie</span>
                  </label>

                  <button
                    type="button"
                    className="auth-muted"
                    onClick={openForgotMode}
                    style={{
                      background: "none",
                      border: 0,
                      padding: 0,
                      cursor: "pointer",
                      font: "inherit",
                    }}
                  >
                    Nie pamiętasz hasła?
                  </button>
                </div>
              )}

              {!isActivate && (
                <button
                  type="submit"
                  className="auth-submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? isLogin
                      ? "Sprawdzanie..."
                      : isRegister
                        ? "Tworzenie konta..."
                        : isForgot
                          ? "Wysyłanie..."
                          : "Zmienianie hasła..."
                    : isLogin
                      ? "Zaloguj się"
                      : isRegister
                        ? "Utwórz konto"
                        : isForgot
                          ? "Wyślij link"
                          : "Zmień hasło"}

                  <span>→</span>
                </button>
              )}

              {message && (
                <p className="auth-message" role="alert">
                  {message}
                </p>
              )}

              {(isRegister || isLogin || isActivate) &&
                canResendActivation && (
                  <button
                    type="button"
                    className="auth-muted"
                    onClick={handleResendActivation}
                    disabled={isResendingActivation || !activationEmail}
                    style={{
                      display: "block",
                      marginTop: "12px",
                      background: "none",
                      border: 0,
                      padding: 0,
                      cursor: isResendingActivation ? "wait" : "pointer",
                      font: "inherit",
                      opacity:
                        isResendingActivation || !activationEmail ? 0.6 : 1,
                    }}
                  >
                    {isResendingActivation
                      ? "Wysyłanie..."
                      : "Wyślij kod aktywacyjny ponownie"}
                  </button>
                )}
            </form>
          )}

          {isLogin && (
            <div className="auth-guest">
              <div className="auth-guest-divider">
                <span>lub</span>
              </div>

              <Link href="/home" className="auth-guest-button">
                Kontynuuj bez logowania <span>→</span>
              </Link>

              <p className="auth-guest-note">
                Tryb testowy — wejście bez uwierzytelniania.
              </p>
            </div>
          )}

          <div className="auth-bottom">
            {isLogin ? (
              <>
                Nie masz jeszcze konta?{" "}
                <button
                  type="button"
                  onClick={() => changeMode("register")}
                >
                  Zarejestruj się
                </button>
              </>
            ) : isRegister ? (
              <>
                Masz już konto?{" "}
                <button
                  type="button"
                  onClick={() => changeMode("login")}
                >
                  Zaloguj się
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => changeMode("login")}
              >
                ← Wróć do logowania
              </button>
            )}
          </div>

          <p className="auth-legal">
            PCMAKER <span>·</span> KONFIGURATOR I SERWIS SPRZĘTU
          </p>
        </div>
      </section>
    </main>
  );
}
