import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { api, unwrap } from "@/api/client";
import { MailSettingsForm, TestMailForm } from "@/components/MailForms";
import { Loaded } from "@/components/ui";
import { formValues, useAction, useTitle } from "@/lib/hooks";
import { useMe } from "@/lib/session";

const settingsQuery = { queryKey: ["settings"], queryFn: () => unwrap(api.GET("/v1/admin/settings")) } as const;
const mailQuery = { queryKey: ["mail"], queryFn: () => unwrap(api.GET("/v1/admin/mail")) } as const;

type SettingField = { key: string; label: string; hint?: string; type?: string; full?: boolean };
const FIELDS: SettingField[] = [
  { key: "email", label: "Public email", type: "email", hint: "Shown on the contact section." },
  { key: "notifyEmail", label: "Send enquiry alerts to", type: "email", hint: "Needs email set up under Email. Leave empty to use the public email." },
  { key: "phone", label: "Phone numbers", type: "tel", hint: "As they should appear. Several numbers: separate them with commas, e.g. +251 98 999 9328, +251 91 003 3485" },
  { key: "whatsapp", label: "WhatsApp number", type: "tel", hint: "International format, e.g. 251911234567" },
  { key: "address", label: "Office", full: true },
  { key: "hours", label: "Opening hours", full: true },
  { key: "linkedin", label: "LinkedIn page", type: "url", hint: "Leave empty to hide the icon." },
  { key: "facebook", label: "Facebook page", type: "url" },
  { key: "telegram", label: "Telegram channel", type: "url" },
];
// shown as two groups; one form, one Save
const CONTACT = ["email", "notifyEmail", "phone", "whatsapp", "address", "hours"];
const GROUPS = [
  { title: "Contact details", hint: "How buyers reach you", keys: CONTACT },
  // everything else (so a field added to FIELDS later is never left out)
  { title: "Social links", hint: "Icons on the website", keys: FIELDS.map((f) => f.key).filter((k) => !CONTACT.includes(k)) },
];

export function SettingsPage() {
  useTitle("Settings");
  // the form keeps what is typed, so the values load once per visit
  const q = useQuery({ ...settingsQuery, staleTime: Infinity, refetchOnWindowFocus: false });
  return (
    <>
      <div className="a-head">
        <div>
          <h1>Settings</h1>
          <p>Contact details and links used across the website.</p>
        </div>
      </div>
      <Loaded q={q}>
        {({ values, mailReady }) => (
          <>
            <p className={`a-note ${mailReady ? "a-note--ok" : "a-note--info"}`} style={{ marginBottom: 16 }}>
              {mailReady ? "Email alerts are on: each new enquiry is emailed to your team." : "Email alerts are off. Enquiries are still saved here in the admin. "}
              {!mailReady && (
                <Link to="/email" style={{ textDecoration: "underline" }}>
                  Set up email
                </Link>
              )}
            </p>
            <SettingsForm settings={values} />
          </>
        )}
      </Loaded>
    </>
  );
}

function SettingsForm({ settings }: { settings: Record<string, string> }) {
  const save = useAction((body: Record<string, string>) => unwrap(api.PUT("/v1/admin/settings", { body })), { invalidate: [["mail"]] });
  return (
    <form
      className="a-stack"
      onSubmit={(e) => {
        e.preventDefault();
        save.run(formValues(e.currentTarget));
      }}
    >
      {GROUPS.map((g) => (
        <section className="a-card" key={g.title}>
          <div className="a-card__head">
            <h2>{g.title}</h2>
            <p>{g.hint}</p>
          </div>
          <div className="a-card__body a-form a-form--2">
            {FIELDS.filter((f) => g.keys.includes(f.key)).map((f) => {
              const err = save.fields[f.key];
              return (
                <label key={f.key} className={`a-field${f.full ? " a-field--full" : ""}${err ? " is-invalid" : ""}`}>
                  <span>{f.label}</span>
                  <input type={f.type ?? "text"} name={f.key} defaultValue={settings[f.key] ?? ""} />
                  {err ? <span className="a-err">{err}</span> : f.hint && <small>{f.hint}</small>}
                </label>
              );
            })}
          </div>
        </section>
      ))}
      <div className="a-sticky-save a-sticky-save--float">
        <button className="a-btn" type="submit" disabled={save.pending}>
          {save.pending ? "Saving…" : "Save settings"}
        </button>
        {save.ok && <span className="a-msg a-msg--ok">{save.ok}</span>}
        {save.error && <span className="a-msg a-msg--err">{save.error}</span>}
      </div>
    </form>
  );
}

export function EmailPage() {
  useTitle("Email");
  const me = useMe();
  const q = useQuery({ ...mailQuery, refetchOnWindowFocus: false });
  return (
    <Loaded q={q} title="Email">
      {(cfg) => {
        const admin = cfg.source === "admin";
        const status =
          cfg.source === "admin"
            ? { cls: "a-note--ok", text: `Email is on, through ${cfg.host}. New enquiries are emailed to your team${cfg.autoReply ? " and buyers get an automatic confirmation" : ""}.` }
            : cfg.source === "server"
              ? { cls: "a-note--ok", text: `Email is on, using the server settings (${cfg.host}). Fill in the form below to manage it from here instead.` }
              : {
                  cls: "a-note--info",
                  text: "Email is off. Enquiries are still saved in the admin. Add your mail server below to receive alerts, reply to buyers from the admin and send automatic confirmations.",
                };
        return (
          <>
            <div className="a-head">
              <div>
                <h1>Email</h1>
                <p>
                  Enquiry alerts go to the address in{" "}
                  <Link to="/settings" style={{ color: "var(--a-link)" }}>
                    Settings
                  </Link>
                  {cfg.notifyEmail ? ` (${cfg.notifyEmail})` : ""}. Replies to buyers are sent from the enquiry page.
                </p>
              </div>
            </div>
            <p className={`a-note ${status.cls}`} style={{ marginBottom: 16 }}>
              {status.text}
            </p>
            <div className="a-grid2">
              <MailSettingsForm
                key={q.dataUpdatedAt}
                serverFallback={cfg.source === "server"}
                config={{
                  host: admin ? cfg.host : "",
                  port: admin ? cfg.port : 587,
                  user: admin ? cfg.user : "",
                  from: admin ? cfg.from : "",
                  hasPass: admin && cfg.hasPassword,
                  autoReply: cfg.autoReply,
                  autoSubject: cfg.autoSubject,
                  autoBody: cfg.autoBody,
                }}
              />
              <section className="a-card">
                <div className="a-card__head">
                  <h2>Check it works</h2>
                </div>
                <div className="a-card__body">
                  <TestMailForm defaultTo={me.email} enabled={cfg.source !== "none"} />
                </div>
              </section>
            </div>
          </>
        );
      }}
    </Loaded>
  );
}
