"use client";
import { useActionState } from "react";
import { PasswordInput } from "@/components/forms/PasswordInput";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/password";
import { setPassword, type PasswordState } from "./actions";

const inputClass = "rounded-xl border border-brand-100 px-3.5 py-2.5 outline-none focus:border-brand-400";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(setPassword, { status: "idle" });
  if (state.status === "saved") {
    return (
      <p className="rounded-lg bg-success-50 p-4 text-success-600">
        Mot de passe enregistré. La prochaine fois, connectez-vous avec votre email et ce mot de passe.
      </p>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="password" className="text-sm font-medium">Nouveau mot de passe</label>
      <PasswordInput id="password" name="password" required minLength={PASSWORD_MIN_LENGTH}
        autoComplete="new-password" className={inputClass} />
      <label htmlFor="confirmation" className="text-sm font-medium">Confirmer le mot de passe</label>
      <PasswordInput id="confirmation" name="confirmation" required minLength={PASSWORD_MIN_LENGTH}
        autoComplete="new-password" className={inputClass} />
      <button type="submit" disabled={pending}
        className="rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
        {pending ? "Enregistrement…" : "Enregistrer le mot de passe"}
      </button>
      {state.status === "error" && <p className="text-sm text-red-700">{state.message}</p>}
    </form>
  );
}
