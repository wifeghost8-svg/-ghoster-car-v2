import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useMarketplace } from "@/components/marketplace-context";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/vehicle-rules";
import { LoaderCircle, LogOut, Plus, Heart } from "lucide-react";
import { toast } from "sonner";
export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead(
      "Connexion et inscription",
      "Connectez-vous à Ghoster Car pour publier vos annonces et conserver vos véhicules favoris.",
    ),
  component: Auth,
});
function Auth() {
  const { user } = useMarketplace();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function social(provider: "google") {
    setBusy(true);
    setError("");
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin },
      });
      if (oauthError)
        setError("La connexion Google n’est pas activée. Utilisez votre email et mot de passe.");
    } catch {
      setError("La connexion est momentanément indisponible.");
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result =
        mode === "signup"
          ? await supabase.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: window.location.origin },
            })
          : mode === "forgot"
            ? await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin + "/reset-password",
              })
            : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) {
        setError(
          mode === "login"
            ? "Email ou mot de passe incorrect, ou email non confirmé."
            : "Impossible de terminer la demande. Vérifiez votre email et votre mot de passe, puis réessayez.",
        );
        return;
      }
      if (mode === "signup")
        setNotice(
          "Vérifiez votre boîte mail et confirmez votre adresse pour activer votre compte.",
        );
      else if (mode === "forgot")
        setNotice(
          "Si cette adresse possède un compte, un lien de réinitialisation vous a été envoyé.",
        );
      else toast.success("Vous êtes connecté.");
    } catch {
      setError("La connexion est momentanément indisponible.");
    } finally {
      setBusy(false);
    }
  }
  if (user)
    return (
      <div className="auth-shell">
        <h1>Bienvenue chez vous</h1>
        <p>{user.email}</p>
        <div className="auth-providers">
          <Button asChild>
            <Link to="/vendre">
              <Plus />
              Publier une annonce
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/favoris">
              <Heart />
              Mes favoris
            </Link>
          </Button>
          <Button variant="ghost" onClick={() => void supabase.auth.signOut()}>
            <LogOut />
            Se déconnecter
          </Button>
        </div>
      </div>
    );
  return (
    <div className="auth-shell">
      <h1>
        {mode === "signup"
          ? "Prenez un nouveau départ"
          : mode === "forgot"
            ? "Mot de passe oublié ?"
            : "Heureux de vous retrouver"}
      </h1>
      <p>
        {mode === "signup"
          ? "Créez votre compte Ghoster Car."
          : mode === "forgot"
            ? "Recevez un lien pour choisir un nouveau mot de passe."
            : "Connectez-vous pour retrouver vos favoris et vos annonces."}
      </p>
      {mode !== "forgot" && (
        <>
          <div className="auth-providers">
            <Button variant="outline" disabled={busy} onClick={() => void social("google")}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continuer avec Google
            </Button>
          </div>
          <div className="auth-divider">OU AVEC VOTRE EMAIL</div>
        </>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <label className="form-field">
          <span>Adresse email</span>
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.com"
          />
        </label>
        {mode !== "forgot" && (
          <label className="form-field">
            <span>Mot de passe</span>
            <input
              required
              type="password"
              minLength={8}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8 caractères minimum"
            />
          </label>
        )}
        {mode === "login" && (
          <Button
            type="button"
            variant="link"
            className="self-end h-auto p-0 text-xs"
            onClick={() => {
              setMode("forgot");
              setError("");
              setNotice("");
            }}
          >
            Mot de passe oublié ?
          </Button>
        )}
        <Button disabled={busy} type="submit">
          {busy && <LoaderCircle className="animate-spin" />}
          {mode === "signup"
            ? "Créer mon compte"
            : mode === "forgot"
              ? "Envoyer le lien"
              : "Se connecter"}
        </Button>
      </form>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-success text-sm leading-6">
          {notice}
        </p>
      )}
      <div className="text-center mt-6 text-xs text-muted-foreground">
        {mode === "login"
          ? "Pas encore de compte ? "
          : mode === "signup"
            ? "Déjà un compte ? "
            : ""}
        <Button
          variant="link"
          className="p-0 h-auto text-xs"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError("");
            setNotice("");
          }}
        >
          {mode === "login" ? "S’inscrire" : "Se connecter"}
        </Button>
      </div>
    </div>
  );
}
