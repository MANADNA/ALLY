"use client";
import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendMagicLink, { status: "idle" });
  if (state.status === "sent") {
    return <p className="rounded-lg bg-emerald-50 p-4 text-emerald-800">Un lien de connexion vient de vous être envoyé par email.</p>;
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="email" className="text-sm font-medium">Adresse email</label>
      <input id="email" name="email" type="email" required autoComplete="email"
        className="rounded-lg border border-zinc-300 px-3 py-2" />
      <button type="submit" disabled={pending}
        className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white disabled:opacity-50">
        {pending ? "Envoi…" : "Recevoir un lien de connexion"}
      </button>
      {state.status === "error" && <p className="text-sm text-red-700">{state.message}</p>}
    </form>
  );
}
