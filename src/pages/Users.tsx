import { useQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { api, unwrap } from "@/api/client";
import { ConfirmButton, Loaded } from "@/components/ui";
import { formValues, useAction, useTitle } from "@/lib/hooks";
import { fmtDateTime } from "@/lib/format";
import { useMe } from "@/lib/session";
import { suggestPassword } from "@/lib/utils";

type User = { id: number; email: string; name: string; role: "admin" | "editor"; twoStep: boolean; lastLoginAt: string | null; createdAt: string };
const usersQuery = { queryKey: ["users"], queryFn: () => unwrap(api.GET("/v1/admin/users")) } as const;

function Result({ ok, error }: { ok?: string; error?: string }) {
  if (ok) return <span className="a-msg a-msg--ok">{ok}</span>;
  if (error) return <span className="a-msg a-msg--err">{error}</span>;
  return null;
}

export default function UsersPage() {
  useTitle("Users");
  const q = useQuery(usersQuery);
  return (
    <>
      <div className="a-head">
        <div>
          <h1>Users</h1>
          <p>People who can sign in to this admin. Editors manage enquiries, products and content; administrators also manage settings and users.</p>
        </div>
      </div>
      <div className="a-stack">
        <section className="a-card">
          <Loaded q={q}>
            {(users) => (
              <div className="a-table-wrap">
                <table className="a-table a-table--cards">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Role</th>
                      <th>Last sign-in</th>
                      <th className="a-right">Password</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <UserRow key={u.id} u={u} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Loaded>
        </section>
        <section className="a-card">
          <div className="a-card__head">
            <h2>Add a user</h2>
          </div>
          <NewUserForm />
        </section>
      </div>
    </>
  );
}

function UserRow({ u }: { u: User }) {
  const me = useMe();
  const self = u.id === me.id;
  const opts = { invalidate: [["users"]] };
  const role = useAction((r: "admin" | "editor") => unwrap(api.POST("/v1/admin/users/{id}/role", { params: { path: { id: u.id } }, body: { role: r } })), opts);
  const reset2 = useAction(() => unwrap(api.POST("/v1/admin/users/{id}/reset-two-step", { params: { path: { id: u.id } } })), opts);
  const del = useAction(() => unwrap(api.DELETE("/v1/admin/users/{id}", { params: { path: { id: u.id } } })), opts);
  const error = role.error || reset2.error || del.error;
  return (
    <tr>
      <td className="m-main">
        <span className="a-strong">
          {u.name || u.email}
          {self ? " (you)" : ""}
        </span>
        <span className="a-sub">
          {u.email}
          {u.twoStep ? " · two-step login on" : ""}
        </span>
        {error && <span className="a-err">{error}</span>}
      </td>
      <td className="m-sub">
        <span className="a-badge">{u.role === "admin" ? "Administrator" : "Editor"}</span>
        {!self && (
          <>
            {" "}
            <button type="button" className="a-linkbtn" disabled={role.pending} onClick={() => role.run(u.role === "admin" ? "editor" : "admin")}>
              {role.pending ? "…" : u.role === "admin" ? "Make editor" : "Make admin"}
            </button>
          </>
        )}
      </td>
      <td className="a-nowrap a-when m-foot">
        <span className="m-only">Last sign-in </span>
        {fmtDateTime(u.lastLoginAt)}
      </td>
      <td className="m-foot">{!self ? <ResetPasswordForm id={u.id} /> : <span className="a-sub a-right">Change under Account</span>}</td>
      <td className="a-right m-side">
        {!self && u.twoStep && (
          <ConfirmButton
            message={`Turn off two-step login for ${u.email}? Only do this if they lost their phone and recovery codes. They will be signed out.`}
            onConfirm={() => reset2.run(undefined)}
            pending={reset2.pending}
          >
            Reset two-step
          </ConfirmButton>
        )}{" "}
        {!self && (
          <ConfirmButton message={`Remove ${u.email}? They will no longer be able to sign in.`} onConfirm={() => del.run(undefined)} pending={del.pending}>
            Remove
          </ConfirmButton>
        )}
      </td>
    </tr>
  );
}

function NewUserForm() {
  const form = useRef<HTMLFormElement>(null);
  const pw = useRef<HTMLInputElement>(null);
  const add = useAction((v: { email: string; name: string; role: "admin" | "editor"; password: string }) => unwrap(api.POST("/v1/admin/users", { body: v })), {
    invalidate: [["users"]],
    onDone: () => form.current?.reset(),
  });
  const err = (k: string) => add.fields[k];
  return (
    <form
      ref={form}
      className="a-card__body a-form a-form--2"
      onSubmit={(e) => {
        e.preventDefault();
        const v = formValues(e.currentTarget);
        add.run({ email: v.email ?? "", name: v.name ?? "", role: v.role === "admin" ? "admin" : "editor", password: v.password ?? "" });
      }}
    >
      <label className={`a-field${err("email") ? " is-invalid" : ""}`}>
        <span>Email</span>
        <input type="email" name="email" required />
        {err("email") && <span className="a-err">{err("email")}</span>}
      </label>
      <label className={`a-field${err("name") ? " is-invalid" : ""}`}>
        <span>Name</span>
        <input type="text" name="name" />
        {err("name") && <span className="a-err">{err("name")}</span>}
      </label>
      <label className="a-field">
        <span>Role</span>
        <select name="role" defaultValue="editor">
          <option value="editor">Editor: enquiries, products, content</option>
          <option value="admin">Administrator: also settings and users</option>
        </select>
      </label>
      <label className={`a-field${err("password") ? " is-invalid" : ""}`}>
        <span>
          Temporary password{" "}
          <button type="button" className="a-linkbtn" onClick={() => pw.current && (pw.current.value = suggestPassword())}>
            Suggest
          </button>
        </span>
        <input ref={pw} type="text" name="password" required minLength={10} autoComplete="new-password" />
        {err("password") ? <span className="a-err">{err("password")}</span> : <small>At least 10 characters. They can change it under Account.</small>}
      </label>
      <div className="a-form__foot a-field--full">
        <button className="a-btn" type="submit" disabled={add.pending}>
          {add.pending ? "Adding…" : "Add user"}
        </button>
        <Result ok={add.ok} error={add.error} />
      </div>
    </form>
  );
}

function ResetPasswordForm({ id }: { id: number }) {
  const pw = useRef<HTMLInputElement>(null);
  const reset = useAction((password: string) => unwrap(api.POST("/v1/admin/users/{id}/password", { params: { path: { id } }, body: { password } })), {
    onDone: () => {
      if (pw.current) pw.current.value = "";
    },
  });
  return (
    <form
      style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}
      onSubmit={(e) => {
        e.preventDefault();
        reset.run(formValues(e.currentTarget).password ?? "");
      }}
    >
      <input ref={pw} className="a-input" type="text" name="password" placeholder="New password" minLength={10} required style={{ width: 160, padding: "5px 9px", fontSize: 12 }} aria-label="New password" />
      <button type="button" className="a-btn a-btn--line a-btn--sm" onClick={() => pw.current && (pw.current.value = suggestPassword())}>
        Suggest
      </button>
      <button className="a-btn a-btn--line a-btn--sm" type="submit" disabled={reset.pending}>
        Reset
      </button>
      <Result ok={reset.ok} error={reset.error} />
    </form>
  );
}
