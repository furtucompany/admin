import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { api, unwrap } from "@/api/client";
import { ApiError, errorMessage } from "@/api/errors";
import Logo from "@/components/Logo";
import { formValues, useTitle } from "@/lib/hooks";
import { env } from "@/env";
import { meQuery, useBrand, type Me } from "@/lib/session";

/** Only same-app paths are followed after signing in. */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : "/";
}

export default function LoginPage() {
  useTitle("Sign in");
  const brand = useBrand();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const me = useQuery({ ...meQuery, retry: false });

  return (
    <main className="a-login">
      <div className="a-card a-login__card">
        <div className="a-login__brand">
          <Logo style={brand.logo} image={brand.logoImage} name={brand.brand} />
        </div>
        <h1>Sign in to admin</h1>
        <p>Manage enquiries, products and site content.</p>
        {me.data ? <Navigate to={next} replace /> : me.isPending ? <div className="a-loading">Loading…</div> : <LoginForm next={next} />}
        <p className="a-login__foot">
          <a href={env.webUrl}>← Back to the website</a>
        </p>
      </div>
    </main>
  );
}

type LoginResult = { step: "done"; user: Me } | { step: "code" };

function LoginForm({ next }: { next: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(0);
  const [step, setStep] = useState<"password" | "code">("password");

  const done = (r: LoginResult) => {
    if (r.step === "code") {
      setAttempt((n) => n + 1);
      setStep("code");
      return;
    }
    qc.setQueryData(meQuery.queryKey, r.user);
    void navigate(next, { replace: true });
  };

  const login = useMutation({
    mutationFn: (v: { email: string; password: string }) => unwrap(api.POST("/v1/auth/login", { body: v })) as Promise<LoginResult>,
    onSuccess: done,
  });

  // step 2: the password was right and the account uses two-step login
  if (step === "code") return <CodeStep key={attempt} onDone={done} onRestart={() => setStep("password")} />;

  return (
    <form
      className="a-form"
      onSubmit={(e) => {
        e.preventDefault();
        const v = formValues(e.currentTarget);
        login.mutate({ email: v.email ?? "", password: v.password ?? "" });
      }}
    >
      <label className="a-field">
        <span>Email</span>
        <input type="email" name="email" autoComplete="username" required autoFocus />
      </label>
      <label className="a-field">
        <span>Password</span>
        <input type="password" name="password" autoComplete="current-password" required />
      </label>
      {login.error && (
        <p className="a-note a-note--err" role="alert">
          {errorMessage(login.error)}
        </p>
      )}
      <button className="a-btn" type="submit" disabled={login.isPending}>
        {login.isPending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

function CodeStep({ onDone, onRestart }: { onDone: (r: LoginResult) => void; onRestart: () => void }) {
  const verify = useMutation({
    mutationFn: (code: string) => unwrap(api.POST("/v1/auth/login/code", { body: { code } })) as Promise<LoginResult>,
    onSuccess: onDone,
  });
  // the 5 minutes ran out, or the account changed meanwhile
  if (verify.error instanceof ApiError && verify.error.isUnauthorized) {
    return (
      <div className="a-form">
        <p className="a-note a-note--err" role="alert">
          {verify.error.message}
        </p>
        <button className="a-btn" type="button" onClick={onRestart}>
          Start again
        </button>
      </div>
    );
  }
  return (
    <form
      className="a-form"
      onSubmit={(e) => {
        e.preventDefault();
        verify.mutate(formValues(e.currentTarget).code ?? "");
      }}
    >
      <label className="a-field">
        <span>Code from your authenticator app</span>
        <input name="code" inputMode="numeric" autoComplete="one-time-code" required autoFocus maxLength={16} placeholder="123 456" />
        <small>Lost your phone? Enter one of your recovery codes instead.</small>
      </label>
      {verify.error && (
        <p className="a-note a-note--err" role="alert">
          {errorMessage(verify.error)}
        </p>
      )}
      <button className="a-btn" type="submit" disabled={verify.isPending}>
        {verify.isPending ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}
