export const inputClass =
  "w-full rounded-xl border border-brand-100 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-400";

export function Field({ label, name, error, hint, children }: {
  label: string; name: string; error?: string; hint?: string; children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-semibold text-ink-900">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-ink-500">{hint}</p>}
      {error && <p className="text-xs font-medium text-danger-700">{error}</p>}
    </div>
  );
}

export function FormMessage({ state }: { state: { status: string; message?: string } }) {
  if (state.status !== "error" && state.status !== "done") return null;
  return (
    <p role="status" className={`rounded-xl px-4 py-3 text-sm font-medium ${
      state.status === "error" ? "bg-danger-50 text-danger-700" : "bg-success-50 text-success-600"}`}>
      {state.message}
    </p>
  );
}

/** Erreurs zod → { champ: premier message }. */
export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}
