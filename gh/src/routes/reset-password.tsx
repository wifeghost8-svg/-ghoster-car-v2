import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/vehicle-rules";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead(
      "Nouveau mot de passe",
      "Choisissez un nouveau mot de passe pour votre compte Ghoster Car.",
    ),
  component: Reset,
});
function Reset() {
  const [allowed, setAllowed] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setAllowed(true);
  }, []);
  async function save() {
    if (password !== confirm) {
      setError("Les mots de passe doivent être identiques.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError("Ce lien est expiré ou invalide. Demandez un nouveau lien.");
    else setDone(true);
  }
  return (
    <div className="auth-shell">
      <h1>Nouveau mot de passe</h1>
      {done ? (
        <>
          <p>Votre mot de passe a été mis à jour.</p>
          <Button asChild>
            <Link to="/auth">Revenir à mon compte</Link>
          </Button>
        </>
      ) : !allowed ? (
        <>
          <p>Ouvrez le lien de réinitialisation reçu par email.</p>
          <Button asChild>
            <Link to="/auth">Demander un nouveau lien</Link>
          </Button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <label className="form-field">
            <span>Nouveau mot de passe</span>
            <input
              required
              type="password"
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label className="form-field">
            <span>Confirmer le mot de passe</span>
            <input
              required
              type="password"
              minLength={8}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
          <Button disabled={busy}>
            {busy ? "Enregistrement…" : "Enregistrer le mot de passe"}
          </Button>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
