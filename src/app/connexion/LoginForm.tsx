"use client";
import { useActionState, useState } from "react";
import { PasswordInput } from "@/components/forms/PasswordInput";
import { login, type LoginState } from "./actions";

const inputClass = "rounded-xl border border-brand-100 px-3.5 py-2.5 outline-none focus:border-brand-400";
const primary = "rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-50";

/**
 * Connexion et création de compte au même endroit : l'adresse email suffit (lien reçu par email).
 * Le mot de passe reste possible pour ceux qui en ont créé un.
 */
export function LoginForm({ next = "/", email = "" }: { next?: string; email?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { status: "idle" });
  const [withPassword, setWithPassword] = useState(false);
  if (state.status === "sent") {
    return (
      <div className="rounded-xl bg-success-50 p-4 text-success-600">
        <p className="font-semibold">C’est envoyé ! Ouvrez votre boîte mail.</p>
        <p className="mt-1 text-sm">Cliquez sur le lien reçu (une seule fois), de préférence dans ce même navigateur.</p>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="suite" value={next} />
      <label htmlFor="email" className="text-sm font-medium">Adresse email</label>
      <input id="email" name="email" type="email" required autoComplete="email" defaultValue={email} className={inputClass} />
      {withPassword ? (
        <>
          <label htmlFor="password" className="text-sm font-medium">Mot de passe</label>
          <PasswordInput id="password" name="password" autoComplete="current-password" className={inputClass} />
          <button type="submit" name="mode" value="password" disabled={pending} className={primary}>
            {pending ? "Patientez…" : "Se connecter"}
          </button>
          <button type="button" onClick={() => setWithPassword(false)} className="text-sm font-semibold text-brand-700 underline">
            Recevoir plutôt un lien par email
          </button>
        </>
      ) : (
        <>
          <button type="submit" name="mode" value="link" disabled={pending} className={primary}>
            {pending ? "Envoi…" : "Continuer"}
          </button>
          <p className="text-center text-xs text-ink-500">Nouveau ou déjà inscrit : vous recevez un lien de connexion par email.</p>
          <button type="button" onClick={() => setWithPassword(true)} className="text-sm font-semibold text-brand-700 underline">
            J’ai un mot de passe
          </button>
        </>
      )}
      {state.status === "error" && <p className="text-sm text-red-700">{state.message}</p>}
    </form>
  );
}
