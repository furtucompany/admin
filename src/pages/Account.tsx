import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { api, unwrap } from "@/api/client";
import { formValues, useAction, useTitle } from "@/lib/hooks";
import { meQuery, useMe } from "@/lib/session";

function Result({ ok, error }: { ok?: string; error?: string }) {
  if (error)
    return (
      <span className="a-msg a-msg--err" role="alert">
        {error}
      </span>
    );
  if (ok) return <span className="a-msg a-msg--ok">{ok}</span>;
  return null;
}

export default function AccountPage() {
  useTitle("Account");
  const me = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const everywhere = useAction(() => unwrap(api.POST("/v1/auth/sign-out-everywhere")), {
    onDone: () => {
      qc.clear();
      void navigate("/login", { replace: true });
    },
  });
  return (
    <>
      <div className="a-head">
        <div>
          <h1>Account</h1>
          <p>Signed in as {me.email}</p>
        </div>
      </div>
      <div className="a-stack" style={{ maxWidth: 640 }}>
        <section className="a-card">
          <div className="a-card__head">
            <h2>Change password</h2>
          </div>
          <PasswordForm />
        </section>
        <section className="a-card" id="two-step">
          <div className="a-card__head">
            <h2>Two-step login</h2>
          </div>
          <TwoStep enabled={me.twoStep} codesLeft={me.recoveryCodesLeft} />
        </section>
        <section className="a-card">
          <div className="a-card__head">
            <h2>Sessions</h2>
          </div>
          <div className="a-card__body">
            <p style={{ color: "var(--a-muted)", marginBottom: 12 }}>Lost a laptop or used a shared computer? Sign out of the admin on every device.</p>
            <button className="a-btn a-btn--line" type="button" disabled={everywhere.pending} onClick={() => everywhere.run(undefined)}>
              Sign out everywhere
            </button>{" "}
            <Result error={everywhere.error} />
          </div>
        </section>
      </div>
    </>
  );
}

function PasswordForm() {
  const form = useRef<HTMLFormElement>(null);
  const save = useAction((v: { current: string; password: string; confirm: string }) => unwrap(api.POST("/v1/auth/password", { body: v })), {
    onDone: () => form.current?.reset(),
  });
  const cls = (k: string) => `a-field${save.fields[k] ? " is-invalid" : ""}`;
  return (
    <form
      ref={form}
      className="a-card__body a-form"
      style={{ maxWidth: 420 }}
      onSubmit={(e) => {
        e.preventDefault();
        const v = formValues(e.currentTarget);
        save.run({ current: v.current ?? "", password: v.password ?? "", confirm: v.confirm ?? "" });
      }}
    >
      <label className={cls("current")}>
        <span>Current password</span>
        <input type="password" name="current" autoComplete="current-password" required />
      </label>
      <label className={cls("password")}>
        <span>New password</span>
        <input type="password" name="password" autoComplete="new-password" minLength={10} required />
        <small>At least 10 characters.</small>
      </label>
      <label className={cls("confirm")}>
        <span>Repeat new password</span>
        <input type="password" name="confirm" autoComplete="new-password" minLength={10} required />
      </label>
      <div className="a-form__foot">
        <button className="a-btn" type="submit" disabled={save.pending}>
          {save.pending ? "Saving…" : "Change password"}
        </button>
        <Result ok={save.ok} error={save.error} />
      </div>
    </form>
  );
}

function Codes({ codes }: { codes: string[] }) {
  return (
    <div className="a-codes">
      <p>
        <strong>Save these recovery codes</strong> somewhere safe (a password manager, or printed). Each one signs you in once if you lose your phone. They are shown only now.
      </p>
      <ol>
        {codes.map((c) => (
          <li key={c}>
            <code>{c}</code>
          </li>
        ))}
      </ol>
      <button type="button" className="a-btn a-btn--line a-btn--sm" onClick={() => void navigator.clipboard?.writeText(codes.join("\n"))}>
        Copy codes
      </button>
    </div>
  );
}

type Setup = { secret: string; qr: string; uri: string };

/** Account → Two-step login: turn on with an authenticator app, turn off, new recovery codes */
function TwoStep({ enabled, codesLeft }: { enabled: boolean; codesLeft: number }) {
  const [setup, setSetup] = useState<Setup | null>(null);
  const [onCodes, setOnCodes] = useState<string[] | null>(null);
  const refreshMe = [[...meQuery.queryKey]];
  const start = useAction(() => unwrap(api.POST("/v1/auth/two-step/start")) as Promise<Setup>, { onDone: (s) => setSetup(s) });
  const confirm = useAction((code: string) => unwrap(api.POST("/v1/auth/two-step/confirm", { body: { code } })), { invalidate: refreshMe, onDone: (r) => setOnCodes(r.codes) });
  const off = useAction((password: string) => unwrap(api.POST("/v1/auth/two-step/disable", { body: { password } })), {
    invalidate: refreshMe,
    onDone: () => setSetup(null),
  });
  const fresh = useAction((password: string) => unwrap(api.POST("/v1/auth/two-step/recovery-codes", { body: { password } })), { invalidate: refreshMe });

  if (onCodes) {
    return (
      <div className="a-card__body">
        <p className="a-note a-note--ok" style={{ marginBottom: 14 }}>
          Two-step login is on. Next time you sign in, you will also enter a code from your app.
        </p>
        <Codes codes={onCodes} />
      </div>
    );
  }

  if (enabled && !off.ok) {
    return (
      <div className="a-card__body a-stack">
        <p>
          <span className="a-badge a-badge--won">On</span> Signing in needs your password and a code from your authenticator app. {codesLeft} recovery code{codesLeft === 1 ? "" : "s"} left.
        </p>
        {fresh.data ? (
          <Codes codes={fresh.data.codes} />
        ) : (
          <form
            className="a-form a-inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              fresh.run(formValues(e.currentTarget).password ?? "");
            }}
          >
            <label className="a-field">
              <span>New recovery codes</span>
              <input type="password" name="password" placeholder="Your password" autoComplete="current-password" required />
            </label>
            <button className="a-btn a-btn--line" type="submit" disabled={fresh.pending}>
              Make new codes
            </button>
            <Result error={fresh.error} />
          </form>
        )}
        <form
          className="a-form a-inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            off.run(formValues(e.currentTarget).password ?? "");
          }}
        >
          <label className="a-field">
            <span>Turn off two-step login</span>
            <input type="password" name="password" placeholder="Your password" autoComplete="current-password" required />
          </label>
          <button className="a-btn a-btn--line" type="submit" disabled={off.pending}>
            Turn off
          </button>
          <Result error={off.error} />
        </form>
      </div>
    );
  }

  if (!setup) {
    return (
      <div className="a-card__body">
        <p style={{ color: "var(--a-muted)", marginBottom: 12 }}>
          Protect the admin even if your password leaks: after the password, sign-in also asks for a 6-digit code from an app on your phone (Google Authenticator, Microsoft Authenticator, 1Password…).
        </p>
        {off.ok && (
          <p className="a-note" style={{ marginBottom: 12 }}>
            {off.ok}
          </p>
        )}
        <button type="button" className="a-btn" disabled={start.pending} onClick={() => start.run(undefined)}>
          {start.pending ? "Preparing…" : "Turn on two-step login"}
        </button>{" "}
        <Result error={start.error} />
      </div>
    );
  }

  return (
    <div className="a-card__body a-twostep">
      <ol className="a-steps">
        <li>Open your authenticator app and add an account.</li>
        <li>
          Scan this code, or on this phone <a href={setup.uri}>open it in the app</a>, or type the key.
        </li>
      </ol>
      {/* the SVG is generated by the API (qrcode library) from our own otpauth link */}
      <div className="a-qr" role="img" aria-label="QR code for your authenticator app" dangerouslySetInnerHTML={{ __html: setup.qr }} />
      <p className="a-sub">
        Key: <code className="a-key">{setup.secret}</code>
      </p>
      <form
        className="a-form a-inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          confirm.run(formValues(e.currentTarget).code ?? "");
        }}
      >
        <label className="a-field">
          <span>Then enter the 6-digit code it shows</span>
          <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required placeholder="123 456" />
        </label>
        <button className="a-btn" type="submit" disabled={confirm.pending}>
          {confirm.pending ? "Checking…" : "Turn on"}
        </button>
        <Result error={confirm.error} />
      </form>
    </div>
  );
}
