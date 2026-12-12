"use client";
import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";

export function LoginForm({ next = "/" }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendMagicLink, { status: "idle" });
  if (state.status === "sent") {
    return <p className="rounded-lg bg-success-50 p-4 text-success-600">Un lien de connexion vient de vous être envoyé par email.</p>;
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="suite" value={next} />
      <label htmlFor="email" className="text-sm font-medium">Adresse email</label>
      <input id="email" name="email" type="email" required autoComplete="email"
        className="rounded-xl border border-brand-100 px-3.5 py-2.5 outline-none focus:border-brand-400" />
      <button type="submit" disabled={pending}
        className="rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
        {pending ? "Envoi…" : "Recevoir un lien de connexion"}
      </button>
      {state.status === "error" && <p className="text-sm text-red-700">{state.message}</p>}
    </form>
  );
}
