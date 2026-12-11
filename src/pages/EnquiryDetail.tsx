import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api, unwrap } from "@/api/client";
import { Icon } from "@/components/AdminNav";
import { ReplyForm } from "@/components/MailForms";
import { ConfirmButton, Loaded } from "@/components/ui";
import { formValues, useAction, useTitle } from "@/lib/hooks";
import { fmtDateTime, STATUS_LABEL, STATUSES, type EnquiryStatus } from "@/lib/format";
import { useBrand, useMe } from "@/lib/session";
import { telLink, waLink } from "@/lib/utils";

const enquiryQuery = (id: number) => ({ queryKey: ["enquiry", id], queryFn: () => unwrap(api.GET("/v1/admin/enquiries/{id}", { params: { path: { id } } })) }) as const;
const refresh = (id: number) => [["enquiry", id], ["enquiries"], ["dashboard"]];

export default function EnquiryPage() {
  const id = Number(useParams().id) || 0;
  const me = useMe();
  const brand = useBrand().brand;
  const navigate = useNavigate();
  const q = useQuery(enquiryQuery(id));
  useTitle("Enquiry");
  // the follow-up form starts again after "Mark in progress", so its status box shows the new status
  const [formKey, setFormKey] = useState(0);
  const mark = useAction((status: EnquiryStatus) => unwrap(api.POST("/v1/admin/enquiries/{id}/status", { params: { path: { id } }, body: { status } })), {
    invalidate: refresh(id),
    onDone: () => setFormKey((k) => k + 1),
  });
  const del = useAction(() => unwrap(api.DELETE("/v1/admin/enquiries/{id}", { params: { path: { id } } })), {
    invalidate: [["enquiries"], ["dashboard"]],
    onDone: () => void navigate("/enquiries", { replace: true, state: { deleted: true } }),
  });

  return (
    <Loaded q={q} title="Enquiry">
      {({ enquiry: e, messages, mailReady: canEmail }) => {
        const subject = `Re: ${e.product || e.intent} — ${brand}`;
        const signature = me.name ? `${me.name}\n${brand}` : brand;
        const greeting = `Dear ${e.name.split(" ")[0]},\n\nThank you for your enquiry about ${e.product || e.intent.toLowerCase()}.\n\n\n\nKind regards,\n${signature}`;
        const mailto = `mailto:${e.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(greeting)}`;
        const phoneDigits = e.phone.replace(/\D/g, "");
        return (
          <>
            <div className="a-head">
              <div>
                <Link className="a-crumb" to="/enquiries">
                  Enquiries
                </Link>
                <h1>{e.product || e.intent}</h1>
                <p>
                  From {e.name}
                  {e.company ? `, ${e.company}` : ""} · received {fmtDateTime(e.createdAt)} · <span className={`a-badge a-badge--${e.status}`}>{STATUS_LABEL[e.status]}</span>
                </p>
              </div>
              {/* on phones these become a row of icon tiles, like the actions on an iOS contact card */}
              <div className="a-head__actions a-head__actions--tiles">
                {canEmail ? (
                  <a className="a-btn a-btn--blue" href="#reply">
                    <Icon name="reply" size={18} />
                    Reply
                  </a>
                ) : (
                  <a className="a-btn a-btn--blue" href={mailto}>
                    <Icon name="mail" size={18} />
                    Reply by email
                  </a>
                )}
                {phoneDigits.length >= 7 && (
                  <>
                    <a className="a-btn a-btn--line" href={telLink(e.phone)}>
                      <Icon name="phone" size={18} />
                      Call
                    </a>
                    <a className="a-btn a-btn--line" href={waLink(phoneDigits)} target="_blank" rel="noopener">
                      <Icon name="chat" size={18} />
                      WhatsApp
                    </a>
                  </>
                )}
                {e.status === "new" && (
                  <button className="a-btn a-btn--line" type="button" disabled={mark.pending} onClick={() => mark.run("in_progress")}>
                    <Icon name="check" size={18} />
                    Mark in progress
                  </button>
                )}
              </div>
            </div>
            {(mark.error || del.error) && (
              <p className="a-note a-note--err" style={{ marginBottom: 16 }}>
                {mark.error || del.error}
              </p>
            )}

            <div className="a-grid2">
              <div className="a-stack">
                <section className="a-card">
                  <div className="a-card__head">
                    <h2>Request</h2>
                  </div>
                  <div className="a-card__body">
                    <dl className="a-dl">
                      <dt>Interest</dt>
                      <dd>{e.intent}</dd>
                      <dt>Product</dt>
                      <dd>{e.product || "—"}</dd>
                      <dt>Quantity</dt>
                      <dd>{e.quantity || "—"}</dd>
                      <dt>Country</dt>
                      <dd>{e.country || "—"}</dd>
                    </dl>
                    <p className="a-label" style={{ margin: "18px 0 8px" }}>
                      Message
                    </p>
                    <div className="a-message">{e.message || "No message."}</div>
                  </div>
                </section>
                <section className="a-card" id="reply">
                  <div className="a-card__head">
                    <h2>Emails</h2>
                    <p>{messages.length ? `${messages.length} sent` : "None sent yet"}</p>
                  </div>
                  {messages.length > 0 && (
                    <ol className="a-thread">
                      {messages.map((m) => (
                        <li key={m.id}>
                          <div className="a-thread__meta">
                            <strong>{m.subject}</strong>
                            <span>
                              {m.kind === "auto" ? "Automatic reply" : `Sent by ${m.sentBy}`} · {fmtDateTime(m.createdAt)}
                            </span>
                          </div>
                          <div className="a-message">{m.body}</div>
                        </li>
                      ))}
                    </ol>
                  )}
                  <div className="a-card__body">
                    {canEmail ? (
                      <ReplyForm id={e.id} subject={subject} body={greeting} enabled />
                    ) : (
                      <p className="a-note a-note--info">
                        To reply from here and keep a copy on this page, set up email in{" "}
                        <Link to="/email" style={{ textDecoration: "underline" }}>
                          Email
                        </Link>
                        {me.role === "admin" ? "" : " (ask an administrator)"}. Until then, &ldquo;Reply by email&rdquo; opens your own mail app.
                      </p>
                    )}
                  </div>
                </section>
                <section className="a-card">
                  <div className="a-card__head">
                    <h2>Contact</h2>
                  </div>
                  <div className="a-card__body">
                    <dl className="a-dl">
                      <dt>Name</dt>
                      <dd>{e.name}</dd>
                      <dt>Company</dt>
                      <dd>{e.company || "—"}</dd>
                      <dt>Email</dt>
                      <dd>
                        <a href={`mailto:${e.email}`} style={{ color: "var(--a-link)" }}>
                          {e.email}
                        </a>
                      </dd>
                      <dt>Phone</dt>
                      <dd>{e.phone || "—"}</dd>
                    </dl>
                  </div>
                </section>
              </div>
              <div className="a-stack">
                <section className="a-card">
                  <div className="a-card__head">
                    <h2>Follow-up</h2>
                  </div>
                  <div className="a-card__body">
                    <EnquiryForm key={formKey} id={e.id} status={e.status} notes={e.notes} />
                  </div>
                </section>
                <section className="a-card">
                  <div className="a-card__body" style={{ color: "var(--a-muted)", fontSize: 12 }}>
                    <p>Last updated {fmtDateTime(e.updatedAt)}</p>
                    <p style={{ marginTop: 4 }}>IP {e.ip || "—"}</p>
                    {me.role === "admin" && (
                      <div style={{ marginTop: 12 }}>
                        <ConfirmButton message="Delete this enquiry permanently?" onConfirm={() => del.run(undefined)} pending={del.pending}>
                          Delete enquiry
                        </ConfirmButton>
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </>
        );
      }}
    </Loaded>
  );
}

function EnquiryForm({ id, status, notes }: { id: number; status: EnquiryStatus; notes: string }) {
  const save = useAction((v: { status: EnquiryStatus; notes: string }) => unwrap(api.PATCH("/v1/admin/enquiries/{id}", { params: { path: { id } }, body: v })), { invalidate: refresh(id) });
  return (
    <form
      className="a-form"
      onSubmit={(e) => {
        e.preventDefault();
        const v = formValues(e.currentTarget);
        save.run({ status: v.status as EnquiryStatus, notes: v.notes ?? "" });
      }}
    >
      <label className="a-field">
        <span>Status</span>
        <select name="status" defaultValue={status}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </label>
      <label className={`a-field${save.fields.notes ? " is-invalid" : ""}`}>
        <span>Internal notes</span>
        <textarea name="notes" rows={6} defaultValue={notes} placeholder="Price offered, samples sent, follow-up date…" />
        {save.fields.notes ? <span className="a-err">{save.fields.notes}</span> : <small>Only visible to your team.</small>}
      </label>
      <div className="a-form__foot">
        <button className="a-btn" type="submit" disabled={save.pending}>
          {save.pending ? "Saving…" : "Save"}
        </button>
        {save.ok && <span className="a-msg a-msg--ok">{save.ok}</span>}
        {save.error && <span className="a-msg a-msg--err">{save.error}</span>}
      </div>
    </form>
  );
}
