import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import QRCode from "react-qr-code";
import { api } from "./api";

/**
 * Hidden owner access — nothing on the public site links here or hints at
 * it. Reached only via #/owner-access in the site address, the
 * Ctrl+Alt+L shortcut (fallbacks Ctrl+Alt+Shift+L / Ctrl+Shift+L), or
 * 5 quick clicks/taps on the name in the nav
 * (see App.tsx). Creating a password happens once, at first-time setup:
 * create password -> QR scan + authenticator code -> recovery codes.
 * Every login after that, in this order: (1) 6-digit code from the
 * authenticator account saved at setup (or a one-time recovery code) —
 * the QR code is never shown at login, (2) password last.
 * No email verification step. No session exists before both pass.
 */
export function OwnerAccess({
  sessionToken,
  onAuthenticated,
  onClose,
}: {
  sessionToken: string;
  onAuthenticated: (token: string) => void;
  onClose: () => void;
}) {
  const status = useQuery({
    queryKey: ["owner-auth-status", sessionToken],
    queryFn: () => api.ownerAuthStatus({ sessionToken }),
  });

  // setup state
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [enrol, setEnrol] = useState<{
    secret: string;
    otpauthUri: string;
  } | null>(null);
  const [setupCode, setSetupCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [pendingToken, setPendingToken] = useState("");
  const [savedCodes, setSavedCodes] = useState(false);

  // login state — every login, in order: authenticator code first
  // (no QR at login), password last.
  const [loginCode, setLoginCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [passwordToken, setPasswordToken] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [notice, setNotice] = useState("");
  const fail = (e: unknown) =>
    setNotice(
      e instanceof Error
        ? e.message
        : "Something went wrong. Please try again.",
    );

  const beginSetup = useMutation({
    mutationFn: () => api.beginOwnerSetup({ password }),
    onSuccess: (r) => {
      setEnrol(r);
      setNotice("");
    },
    onError: fail,
  });
  const confirmSetup = useMutation({
    mutationFn: () => api.confirmOwnerSetup({ code: setupCode.trim() }),
    onSuccess: (r) => {
      // Setup complete: recovery codes shown once, then admin opens.
      setRecoveryCodes(r.recoveryCodes);
      setPendingToken(r.sessionToken);
      setNotice("");
    },
    onError: fail,
  });
  const step1 = useMutation({
    mutationFn: () => api.ownerLoginStep1({ code: loginCode.trim() }),
    onSuccess: (r) => {
      // Step 1 of 2 done — password last.
      setLoginCode("");
      setPasswordToken(r.passwordToken);
      setLoginPassword("");
      setNotice("");
    },
    onError: (e) => {
      setLoginCode("");
      fail(e);
    },
  });
  const passwordStep = useMutation({
    mutationFn: () =>
      api.ownerLoginPassword({ passwordToken, password: loginPassword }),
    onSuccess: (r) => onAuthenticated(r.sessionToken),
    onError: (e) => {
      // Single-use token: a wrong password means starting again from
      // the code step (the code itself is not burned server-side).
      setPasswordToken("");
      setLoginPassword("");
      fail(e);
    },
  });

  const shell = (children: React.ReactNode) => (
    <main className="mx-auto max-w-xl px-5 py-14 pb-32">
      <div className="pf-card pf-login-card p-6 sm:p-9">
        <p className="pf-mono text-[12px] uppercase tracking-[.24em] pf-accent">
          Owner access
        </p>
        {children}
        {notice ? (
          <p role="alert" className="mt-5 text-sm" style={{ color: "#c0392b" }}>
            {notice}
          </p>
        ) : null}
        <p className="mt-7 text-sm pf-dim">
          <a
            href="#top"
            className="pf-accent underline underline-offset-4"
            onClick={(e) => {
              e.preventDefault();
              onClose();
            }}
          >
            ← Back to the portfolio
          </a>
        </p>
      </div>
    </main>
  );

  if (status.isPending)
    return shell(<p className="pf-dim mt-4">Checking access…</p>);
  if (status.error) {
    return shell(
      <>
        <h1 className="pf-display text-3xl font-bold mt-2">
          Could not check access.
        </h1>
        <button
          type="button"
          className="pf-btn pf-btn-solid mt-5"
          onClick={() => status.refetch()}
        >
          Try again
        </button>
      </>,
    );
  }
  if (!status.data.isOwner) {
    return shell(
      <>
        <h1 className="pf-display text-3xl font-bold mt-2">
          This page is not available.
        </h1>
        <p className="pf-dim mt-3 leading-relaxed">
          This page is not available right now. Please go back to the portfolio
          and try again.
        </p>
      </>,
    );
  }

  /* ---- recovery codes, shown once after setup ---- */
  if (recoveryCodes) {
    return shell(
      <>
        <h1 className="pf-display text-3xl font-bold mt-2">
          Save your recovery codes
        </h1>
        <p className="pf-dim mt-3 leading-relaxed">
          Each code works once if you ever lose your authenticator app. They are
          shown only now — store them somewhere safe and private, not on this
          site.
        </p>
        <ul className="pf-recovery-grid mt-5" aria-label="Recovery codes">
          {recoveryCodes.map((c) => (
            <li key={c} className="pf-mono">
              {c}
            </li>
          ))}
        </ul>
        <label className="mt-6 flex items-start gap-3 text-sm font-medium">
          <input
            aria-label="I have saved my recovery codes"
            type="checkbox"
            className="w-5 h-5 mt-0.5"
            checked={savedCodes}
            onChange={(e) => setSavedCodes(e.target.checked)}
          />
          I have saved these recovery codes somewhere safe.
        </label>
        <button
          type="button"
          className="pf-btn pf-btn-solid mt-5"
          disabled={!savedCodes}
          onClick={() => onAuthenticated(pendingToken)}
        >
          Open admin panel
        </button>
      </>,
    );
  }

  /* ---- first-time setup ---- */
  if (status.data.setupNeeded && !enrol) {
    const submit = (e: FormEvent) => {
      e.preventDefault();
      if (password !== confirm) {
        setNotice("The two passwords do not match.");
        return;
      }
      setNotice("");
      beginSetup.mutate();
    };
    return shell(
      <>
        <h1 className="pf-display text-3xl font-bold mt-2">
          Set up secure owner login
        </h1>
        <p className="pf-dim mt-3 leading-relaxed">
          One-time setup. Step 1 of 2: create your own password. Step 2: scan
          the QR code with an authenticator app such as Google Authenticator or
          Authy and enter its code — setup mukammal. Password sirf ek dafa banta
          hai, aur QR code bhi sirf setup par dikhega — us ke baad har login par
          authenticator app ke saved account ka 6-digit code, aur sab se aakhir
          mein password. Koi email verification nahi hai.
        </p>
        <form onSubmit={submit} className="grid gap-4 mt-6">
          <label className="grid gap-1.5 text-sm font-medium">
            Create password
            <input
              aria-label="Create password"
              type="password"
              autoComplete="new-password"
              className="pf-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Confirm password
            <input
              aria-label="Confirm password"
              type="password"
              autoComplete="new-password"
              className="pf-input"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Type it again"
            />
          </label>
          <button
            type="submit"
            className="pf-btn pf-btn-solid"
            disabled={beginSetup.isPending}
          >
            {beginSetup.isPending
              ? "Setting up…"
              : "Continue to authenticator setup"}
          </button>
        </form>
      </>,
    );
  }
  if (status.data.setupNeeded && enrol) {
    const submit = (e: FormEvent) => {
      e.preventDefault();
      if (!/^\d{6}$/.test(setupCode.trim())) {
        setNotice("Enter the 6-digit code from your authenticator app.");
        return;
      }
      setNotice("");
      confirmSetup.mutate();
    };
    return shell(
      <>
        <h1 className="pf-display text-3xl font-bold mt-2">
          Connect your authenticator
        </h1>
        <p className="pf-dim mt-3">Step 2 of 2</p>
        <ol className="pf-dim mt-2 grid gap-2 leading-relaxed list-decimal pl-5">
          <li>Open Google Authenticator or Authy and add a new account.</li>
          <li>Scan this QR code (or type the secret key below).</li>
          <li>
            Enter the 6-digit code the app shows — setup mukammal ho jayega aur
            recovery codes milenge.
          </li>
        </ol>
        <div className="pf-qr mt-6">
          <QRCode
            value={enrol.otpauthUri}
            size={196}
            aria-label="Authenticator enrolment QR code"
          />
        </div>
        <p className="mt-4 text-sm font-medium" role="note">
          Ye QR code kisi ke saath share ya screenshot na karein.
        </p>
        <p className="pf-dim text-sm mt-4">
          Secret key (only if you cannot scan):
        </p>
        <p className="pf-mono text-[15px] mt-1 break-all select-all">
          {enrol.secret}
        </p>
        <form onSubmit={submit} className="grid gap-4 mt-6">
          <label className="grid gap-1.5 text-sm font-medium">
            6-digit authenticator code
            <input
              aria-label="6-digit authenticator code"
              inputMode="numeric"
              autoComplete="one-time-code"
              className="pf-input pf-code-input"
              value={setupCode}
              onChange={(e) =>
                setSetupCode(e.target.value.replace(/[^\d]/g, "").slice(0, 6))
              }
              placeholder="123456"
            />
          </label>
          <button
            type="submit"
            className="pf-btn pf-btn-solid"
            disabled={confirmSetup.isPending}
          >
            {confirmSetup.isPending
              ? "Verifying…"
              : "Verify karein — setup mukammal karein"}
          </button>
        </form>
      </>,
    );
  }

  /* ---- login step 2 of 2: password last ---- */
  if (passwordToken) {
    const submit = (e: FormEvent) => {
      e.preventDefault();
      if (!loginPassword) {
        setNotice("Apna password likhein.");
        return;
      }
      setNotice("");
      passwordStep.mutate();
    };
    return shell(
      <>
        <h1 className="pf-display text-3xl font-bold mt-2">Password likhein</h1>
        <p className="pf-dim mt-3 leading-relaxed">
          Login ka aakhri step (2 of 2). Authenticator code verify ho gaya hai —
          ab apna owner password likhein, phir admin panel khulega.
        </p>
        <form onSubmit={submit} className="grid gap-4 mt-6">
          <label className="grid gap-1.5 text-sm font-medium">
            Password
            <input
              aria-label="Password"
              type="password"
              autoComplete="current-password"
              className="pf-input"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Your owner password"
            />
          </label>
          <button
            type="submit"
            className="pf-btn pf-btn-solid"
            disabled={passwordStep.isPending}
          >
            {passwordStep.isPending ? "Check ho raha hai…" : "Login karein"}
          </button>
        </form>
      </>,
    );
  }

  /* ---- login step 1 of 2: authenticator code first (no QR) ---- */
  const submitLogin = (e: FormEvent) => {
    e.preventDefault();
    if (!loginCode.trim()) {
      setNotice(
        useRecovery
          ? "Recovery code likhein."
          : "Authenticator app ka 6-digit code likhein.",
      );
      return;
    }
    setNotice("");
    step1.mutate();
  };
  return shell(
    <>
      <h1 className="pf-display text-3xl font-bold mt-2">Owner login</h1>
      <p className="pf-dim mt-3 leading-relaxed">
        Step 1 of 2 — authenticator app kholein aur saved account (Ahmed Raza
        Shaikh Portfolio) ka 6-digit code likhein. QR code login par band kar
        diya gaya hai, scan karne ki zaroorat nahi. Us ke baad sab se aakhir
        mein password. Koi email verification nahi hai.
      </p>
      <form onSubmit={submitLogin} className="grid gap-4 mt-6">
        <label className="grid gap-1.5 text-sm font-medium">
          {useRecovery ? "Recovery code" : "Authenticator code"}
          <input
            aria-label={useRecovery ? "Recovery code" : "Authenticator code"}
            inputMode={useRecovery ? "text" : "numeric"}
            autoComplete="one-time-code"
            className="pf-input pf-code-input"
            value={loginCode}
            onChange={(e) =>
              setLoginCode(
                useRecovery
                  ? e.target.value.toUpperCase().slice(0, 16)
                  : e.target.value.replace(/[^\d]/g, "").slice(0, 6),
              )
            }
            placeholder={useRecovery ? "XXXX-XXXX-XXXX" : "123456"}
          />
        </label>
        <button
          type="submit"
          className="pf-btn pf-btn-solid"
          disabled={step1.isPending}
        >
          {step1.isPending ? "Check ho raha hai…" : "Code verify karein"}
        </button>
        <button
          type="button"
          className="pf-btn"
          onClick={() => {
            setUseRecovery(!useRecovery);
            setLoginCode("");
            setNotice("");
          }}
        >
          {useRecovery
            ? "Use authenticator code instead"
            : "Use a recovery code instead"}
        </button>
      </form>
    </>,
  );
}
