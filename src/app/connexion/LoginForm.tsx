"use client";
import { useActionState } from "react";
import { PasswordInput } from "@/components/forms/PasswordInput";
import { login, type LoginState } from "./actions";

const inputClass = "rounded-xl border border-brand-100 px-3.5 py-2.5 outline-none focus:border-brand-400";

export function LoginForm({ next = "/" }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { status: "idle" });
  if (state.status === "sent") {
    return (
      <p className="rounded-lg bg-success-50 p-4 text-success-600">
        Un lien de connexion vient de vous être envoyé par email. Ouvrez-le de préférence dans ce même navigateur et
        cliquez dessus une seule fois.
      </p>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="suite" value={next} />
      <label htmlFor="email" className="text-sm font-medium">Adresse email</label>
      <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
      <label htmlFor="password" className="text-sm font-medium">
        Mot de passe <span className="font-normal text-ink-500">(si vous en avez créé un)</span>
      </label>
      <PasswordInput id="password" name="password" autoComplete="current-password" className={inputClass} />
      <button type="submit" name="mode" value="password" disabled={pending}
        className="rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
        {pending ? "Patientez…" : "Se connecter"}
      </button>
      <div className="flex items-center gap-3 text-xs text-ink-500">
        <span className="h-px flex-1 bg-brand-100" />ou sans mot de passe<span className="h-px flex-1 bg-brand-100" />
      </div>
      <button type="submit" name="mode" value="link" disabled={pending} formNoValidate
        className="rounded-xl border border-brand-200 bg-white px-4 py-2.5 font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50">
        Recevoir un lien de connexion par email
      </button>
      {state.status === "error" && <p className="text-sm text-red-700">{state.message}</p>}
    </form>
  );
}
