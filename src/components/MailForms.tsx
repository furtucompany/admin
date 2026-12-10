import { useState } from "react";
import { api, unwrap } from "@/api/client";
import { formValues, useAction } from "@/lib/hooks";

export type MailConfig = { host: string; port: number; user: string; from: string; hasPass: boolean; autoReply: boolean; autoSubject: string; autoBody: string };

const PRESETS = [
  { label: "Gmail / Google Workspace", host: "smtp.gmail.com", port: 587, hint: "Use an app password (Google account → Security → App passwords)." },
  { label: "Microsoft 365 / Outlook", host: "smtp.office365.com", port: 587, hint: "SMTP sending must be allowed for the mailbox." },
  { label: "Zoho Mail", host: "smtp.zoho.com", port: 465, hint: "" },
];

export function MailSettingsForm({ config, serverFallback }: { config: MailConfig; serverFallback: boolean }) {
  const save = useAction((body: Parameters<typeof saveBody>[0]) => unwrap(api.PUT("/v1/admin/mail", { body: saveBody(body) })), { invalidate: [["mail"], ["settings"]] });
  const [host, setHost] = useState(config.host);
  const [port, setPort] = useState(String(config.port));
  const [hint, setHint] = useState("");
  const err = (k: string) => save.fields[k];
  const cls = (k: string, extra = "") => `a-field${extra}${err(k) ? " is-invalid" : ""}`;

  return (
    <form
      className="a-stack"
      onSubmit={(e) => {
        e.preventDefault();
        save.run({ ...formValues(e.currentTarget), host, port });
      }}
    >
      <section className="a-card">
        <div className="a-card__head">
          <h2>Mail server (SMTP)</h2>
          <p>From your email provider</p>
        </div>
        <div className="a-card__body a-form a-form--2">
          <div className="a-field a-field--full">
            <span>Quick setup</span>
            <div className="a-row-actions" style={{ justifyContent: "flex-start" }}>
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="a-btn a-btn--line a-btn--sm"
                  onClick={() => {
                    setHost(p.host);
                    setPort(String(p.port));
                    setHint(p.hint);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {hint && <small>{hint}</small>}
          </div>
          <label className={cls("host")}>
            <span>Server</span>
            <input type="text" name="host" value={host} onChange={(e) => setHost(e.target.value)} placeholder="smtp.example.com" autoComplete="off" />
            {err("host") ? <span className="a-err">{err("host")}</span> : <small>{serverFallback ? "Leave empty to use the server settings (SMTP_HOST)." : "Leave empty to turn email off."}</small>}
          </label>
          <label className={cls("port")}>
            <span>Port</span>
            <input type="number" name="port" value={port} onChange={(e) => setPort(e.target.value)} min={1} max={65535} />
            {err("port") ? <span className="a-err">{err("port")}</span> : <small>587 (STARTTLS) or 465 (SSL).</small>}
          </label>
          <label className={cls("user")}>
            <span>Username</span>
            <input type="text" name="user" defaultValue={config.user} autoComplete="off" placeholder="Usually your full email address" />
          </label>
          <label className="a-field">
            <span>Password</span>
            <input type="password" name="pass" autoComplete="new-password" placeholder={config.hasPass ? "•••••••• saved" : ""} />
            <small>{config.hasPass ? "Leave empty to keep the saved password. It is stored encrypted and never shown." : "Stored encrypted and never shown again."}</small>
          </label>
          {config.hasPass && (
            <label className="a-check a-field--full" style={{ fontSize: 13 }}>
              <input type="checkbox" name="clearPass" /> Remove the saved password
            </label>
          )}
          <label className={cls("from", " a-field--full")}>
            <span>Send as</span>
            <input type="text" name="from" defaultValue={config.from} placeholder="Furtu Trading <trade@yourcompany.com>" />
            {err("from") ? <span className="a-err">{err("from")}</span> : <small>Most providers require this to be the same address as the username.</small>}
          </label>
        </div>
      </section>

      <section className="a-card">
        <div className="a-card__head">
          <h2>Automatic reply to buyers</h2>
          <p>Sent right after someone sends the quote form</p>
        </div>
        <div className="a-card__body a-form">
          <label className="a-check">
            <input type="checkbox" name="autoReply" defaultChecked={config.autoReply} /> Send an automatic confirmation
          </label>
          <label className={cls("autoSubject")}>
            <span>Subject</span>
            <input type="text" name="autoSubject" defaultValue={config.autoSubject} maxLength={200} />
            {err("autoSubject") && <span className="a-err">{err("autoSubject")}</span>}
          </label>
          <label className={cls("autoBody")}>
            <span>Message</span>
            <textarea name="autoBody" rows={9} defaultValue={config.autoBody} maxLength={5000} />
            {err("autoBody") ? (
              <span className="a-err">{err("autoBody")}</span>
            ) : (
              <small>
                These words are filled in for you: {"{name}"} (buyer&rsquo;s first name), {"{product}"}, {"{company}"}, {"{brand}"}, {"{phone}"}, {"{email}"} (your contact details from Settings).
              </small>
            )}
          </label>
        </div>
        <div className="a-sticky-save">
          <button className="a-btn" type="submit" disabled={save.pending}>
            {save.pending ? "Saving…" : "Save email settings"}
          </button>
          {save.ok && <span className="a-msg a-msg--ok">{save.ok}</span>}
          {save.error && <span className="a-msg a-msg--err">{save.error}</span>}
        </div>
      </section>
    </form>
  );
}

function saveBody(v: Record<string, string>) {
  return {
    host: (v.host ?? "").trim(),
    port: Number(v.port) || 0,
    user: v.user ?? "",
    ...(v.pass ? { pass: v.pass } : {}),
    clearPass: v.clearPass === "on",
    from: v.from ?? "",
    autoReply: v.autoReply === "on",
    autoSubject: v.autoSubject ?? "",
    autoBody: v.autoBody ?? "",
  };
}

export function TestMailForm({ defaultTo, enabled }: { defaultTo: string; enabled: boolean }) {
  const send = useAction((to: string) => unwrap(api.POST("/v1/admin/mail/test", { body: { to } })));
  return (
    <form
      className="a-form"
      onSubmit={(e) => {
        e.preventDefault();
        send.run(formValues(e.currentTarget).to ?? "");
      }}
    >
      <label className="a-field">
        <span>Send a test email to</span>
        <input type="email" name="to" defaultValue={defaultTo} required />
      </label>
      <div className="a-form__foot">
        <button className="a-btn a-btn--line" type="submit" disabled={send.pending || !enabled}>
          {send.pending ? "Sending…" : "Send test"}
        </button>
        {!enabled && (
          <span className="a-msg" style={{ color: "var(--a-muted)" }}>
            Save a mail server first.
          </span>
        )}
        {send.ok && <span className="a-msg a-msg--ok">{send.ok}</span>}
        {send.error && <span className="a-msg a-msg--err">{send.error}</span>}
      </div>
    </form>
  );
}

export function ReplyForm({ id, subject, body, enabled }: { id: number; subject: string; body: string; enabled: boolean }) {
  const [text, setText] = useState(body);
  const send = useAction((v: { subject: string; body: string }) => unwrap(api.POST("/v1/admin/enquiries/{id}/reply", { params: { path: { id } }, body: v })), {
    invalidate: [["enquiry", id], ["enquiries"], ["dashboard"]],
    // clear the message box once it has been sent
    onDone: () => setText(""),
  });
  return (
    <form
      className="a-form"
      onSubmit={(e) => {
        e.preventDefault();
        send.run({ subject: formValues(e.currentTarget).subject ?? "", body: text });
      }}
    >
      <label className={`a-field${send.fields.subject ? " is-invalid" : ""}`}>
        <span>Subject</span>
        <input type="text" name="subject" defaultValue={subject} maxLength={200} />
        {send.fields.subject && <span className="a-err">{send.fields.subject}</span>}
      </label>
      <label className={`a-field${send.fields.body ? " is-invalid" : ""}`}>
        <span>Message</span>
        <textarea name="body" rows={9} value={text} onChange={(e) => setText(e.target.value)} maxLength={10000} />
        {send.fields.body ? <span className="a-err">{send.fields.body}</span> : <small>The buyer can reply straight to your public email address.</small>}
      </label>
      <div className="a-form__foot">
        <button className="a-btn a-btn--blue" type="submit" disabled={send.pending || !enabled}>
          {send.pending ? "Sending…" : "Send reply"}
        </button>
        {send.ok && <span className="a-msg a-msg--ok">{send.ok}</span>}
        {send.error && <span className="a-msg a-msg--err">{send.error}</span>}
      </div>
    </form>
  );
}
