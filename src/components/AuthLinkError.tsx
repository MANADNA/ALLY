"use client";
import { useEffect } from "react";

/**
 * Un lien de connexion expiré ou déjà utilisé revient sur l'accueil avec l'erreur
 * dans l'adresse (#error_code=...). On l'envoie vers la connexion, qui l'explique.
 */
export function AuthLinkError() {
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.has("error_code") || hash.has("error")) window.location.replace("/connexion?erreur=lien");
  }, []);
  return null;
}
