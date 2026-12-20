"use client";
import { useState, type ComponentProps } from "react";

/** Champ mot de passe avec un bouton pour afficher ou masquer ce qui est tapé. */
export function PasswordInput({ className = "", ...props }: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className={`w-full pr-24 ${className}`} />
      <button type="button" onClick={() => setVisible((v) => !v)} aria-pressed={visible}
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        className="absolute inset-y-0 right-0 px-3.5 text-sm font-medium text-brand-700 hover:text-brand-800">
        {visible ? "Masquer" : "Afficher"}
      </button>
    </div>
  );
}
