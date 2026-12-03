import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Upload, X, Crown, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMarketplace } from "@/components/marketplace-context";
import { supabase } from "@/integrations/supabase/client";
import {
  cities,
  brands,
  categories,
  pageHead,
  validPhone,
  photoError,
  normalizeCongoPhone,
  MAX_PHOTOS,
  type VehicleData,
} from "@/lib/vehicle-rules";
import { compressImage } from "@/lib/image-compress";
import { toast } from "sonner";
export const Route = createFileRoute("/vendre")({
  head: () =>
    pageHead(
      "Publier une annonce automobile",
      "Vendez votre voiture en RDC. Renseignez votre véhicule, vos coordonnées et ajoutez jusqu’à huit photos.",
    ),
  component: Publish,
});
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Publish() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<VehicleData>({
    brand: "",
    model: "",
    year: 2020,
    price: 0,
    km: 0,
    city: "",
    category: "",
    fuel: "Essence",
    transmission: "Automatique",
    customs: "Dédouané / Plaque RDC",
    condition: "Occasion de Dubaï",
    engine: "",
    color: "",
    seller: "",
    phone: "+243",
    photos: [],
    neighborhood: "",
  });
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [vip, setVip] = useState(false);
  const { user } = useMarketplace();
  const qc = useQueryClient();
  const navigate = useNavigate();
  useEffect(() => {
    const urls = photos.map((p) => URL.createObjectURL(p));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [photos]);
  function update<K extends keyof VehicleData>(key: K, value: VehicleData[K]) {
    setForm((p) => ({ ...p, [key]: value }));
  }
  function addPhotos(incoming: File[]) {
    const next = [...photos, ...incoming];
    const issue = photoError(next);
    if (issue) {
      setError(issue);
      return;
    }
    setError("");
    setPhotos(next);
  }
  function next() {
    setError("");
    if (
      step === 1 &&
      (!form.brand ||
        !form.model.trim() ||
        !form.category ||
        form.price <= 0 ||
        form.year < 1950 ||
        form.year > 2027)
    ) {
      setError(
        "Renseignez la marque, le modèle, la catégorie, une année valide et un prix supérieur à zéro.",
      );
      return;
    }
    if (step === 2 && form.km < 0) {
      setError("Le kilométrage doit être supérieur ou égal à zéro.");
      return;
    }
    if (
      step === 3 &&
      (!cities.includes(form.city) || !form.seller.trim() || !validPhone(form.phone))
    ) {
      setError(
        "Renseignez votre ville, votre nom et un numéro WhatsApp congolais valide (ex. +243 81 234 5678 ou 0812345678).",
      );
      return;
    }
    setStep(step + 1);
  }
  async function publish() {
    if (!user) {
      setError("Connectez-vous pour publier votre annonce.");
      return;
    }
    if (!photos.length || photos.length > MAX_PHOTOS) {
      setError("Ajoutez entre 1 et 8 photos du véhicule.");
      return;
    }
    const phone = normalizeCongoPhone(form.phone);
    if (!phone) {
      setError("Numéro WhatsApp invalide. Exemple : +243 81 234 5678.");
      return;
    }
    setBusy(true);
    setError("");
    const uploaded: string[] = [];
    try {
      // 1. Compression côté navigateur (max 250 Ko par photo, WebP ou JPEG)
      const compressed = [];
      for (let i = 0; i < photos.length; i++) {
        setProgress(`Optimisation des photos… ${i + 1}/${photos.length}`);
        compressed.push(await compressImage(photos[i]!));
      }
      // 2. Envoi vers le bucket public « vehicle-images », dossier = id de l'utilisateur
      setProgress("Envoi des photos…");
      const urls = await Promise.all(
        compressed.map(async ({ file, contentType, ext }) => {
          const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
          const { error: uploadError } = await supabase.storage
            .from("vehicle-images")
            .upload(path, file, { contentType, cacheControl: "31536000", upsert: false });
          if (uploadError) throw new Error("Une photo n’a pas pu être envoyée. Réessayez.");
          uploaded.push(path);
          return supabase.storage.from("vehicle-images").getPublicUrl(path).data.publicUrl;
        }),
      );
      // 3. Création de l'annonce
      setProgress("Publication…");
      const { data, error: insertError } = await supabase
        .from("vehicles")
        .insert({
          user_id: user.id,
          title: `${form.brand} ${form.model} ${form.year}`,
          brand: form.brand,
          model: form.model.trim(),
          year: form.year,
          price_usd: form.price,
          mileage: form.km,
          transmission: form.transmission,
          fuel_type: form.fuel,
          condition: form.condition,
          customs_status: form.customs,
          city: form.city,
          phone_whatsapp: phone,
          images_urls: urls,
          category: form.category,
          engine: form.engine.trim(),
          color: form.color.trim(),
          seller_name: form.seller.trim(),
          neighborhood: form.neighborhood?.trim() || null,
        })
        .select("id")
        .single();
      if (insertError || !data)
        throw new Error("Votre annonce n’a pas pu être publiée. Vérifiez vos informations.");
      await qc.invalidateQueries({ queryKey: ["vehicles"] });
      toast.success("Votre annonce est publiée !");
      await navigate({ to: "/vehicules/$id", params: { id: data.id } });
    } catch (e) {
      if (uploaded.length) void supabase.storage.from("vehicle-images").remove(uploaded);
      setError(e instanceof Error ? e.message : "La publication a échoué.");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }
  return (
    <div className="form-shell">
      <h1>Vendez votre véhicule</h1>
      <p>Les bonnes informations font les belles rencontres.</p>
      <div className="stepper">
        {[
          "Votre véhicule",
          "Détails techniques",
          "Localisation & contact",
          "Photos & publication",
        ].map((title, i) => (
          <div className="step-item" data-active={step >= i + 1} key={title}>
            <span>{step > i + 1 ? <Check size={15} /> : i + 1}</span>
            {title}
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 4) next();
          else void publish();
        }}
      >
        <section className="form-section">
          <h2>
            {
              [
                "",
                "Votre véhicule",
                "Détails techniques & état",
                "Localisation & contact",
                "Vos photos, votre annonce",
              ][step]
            }
          </h2>
          {step === 1 && (
            <div className="form-fields">
              <Field label="Marque">
                <select
                  required
                  value={form.brand}
                  onChange={(e) => update("brand", e.target.value)}
                >
                  <option value="">Choisir une marque</option>
                  {brands.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </Field>
              <Field label="Modèle">
                <input
                  required
                  placeholder="Ex. Land Cruiser Prado TXL"
                  value={form.model}
                  onChange={(e) => update("model", e.target.value)}
                />
              </Field>
              <Field label="Année">
                <input
                  required
                  type="number"
                  min="1950"
                  max="2027"
                  value={form.year}
                  onChange={(e) => update("year", Number(e.target.value))}
                />
              </Field>
              <Field label="Catégorie">
                <select
                  required
                  value={form.category}
                  onChange={(e) => update("category", e.target.value)}
                >
                  <option value="">Choisir une catégorie</option>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Prix en dollars américains ($ USD)">
                <input
                  required
                  type="number"
                  min="1"
                  placeholder="Ex. 25 000"
                  value={form.price || ""}
                  onChange={(e) => update("price", Number(e.target.value))}
                />
              </Field>
            </div>
          )}
          {step === 2 && (
            <div className="form-fields">
              <Field label="Kilométrage (km)">
                <input
                  required
                  type="number"
                  min="0"
                  value={form.km}
                  onChange={(e) => update("km", Number(e.target.value))}
                />
              </Field>
              <Field label="Carburant">
                <select value={form.fuel} onChange={(e) => update("fuel", e.target.value)}>
                  {["Essence", "Diesel", "Hybride", "Électrique"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Transmission">
                <select
                  value={form.transmission}
                  onChange={(e) => update("transmission", e.target.value)}
                >
                  {["Automatique", "Manuelle"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="État du véhicule">
                <select
                  value={form.condition}
                  onChange={(e) => update("condition", e.target.value)}
                >
                  {["Occasion d’Europe", "Occasion de Dubaï", "Déjà utilisé en RDC", "Neuf"].map(
                    (c) => (
                      <option key={c}>{c}</option>
                    ),
                  )}
                </select>
              </Field>
              <Field label="Statut douanier">
                <select value={form.customs} onChange={(e) => update("customs", e.target.value)}>
                  {["Dédouané / Plaque RDC", "En transit / Douane à payer"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Moteur">
                <input
                  placeholder="Ex. 2.8 L"
                  value={form.engine}
                  onChange={(e) => update("engine", e.target.value)}
                />
              </Field>
              <Field label="Couleur">
                <input
                  placeholder="Ex. Blanc nacré"
                  value={form.color}
                  onChange={(e) => update("color", e.target.value)}
                />
              </Field>
            </div>
          )}
          {step === 3 && (
            <div className="form-fields">
              <Field label="Ville">
                <select required value={form.city} onChange={(e) => update("city", e.target.value)}>
                  <option value="">Choisir une ville</option>
                  {cities.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Quartier">
                <input
                  placeholder="Ex. Golf, Gombe, Himbi…"
                  value={form.neighborhood ?? ""}
                  onChange={(e) => update("neighborhood", e.target.value)}
                />
              </Field>
              <Field label="Nom du vendeur ou du garage">
                <input
                  required
                  value={form.seller}
                  onChange={(e) => update("seller", e.target.value)}
                />
              </Field>
              <Field label="Numéro WhatsApp (+243)">
                <input
                  required
                  type="tel"
                  inputMode="tel"
                  placeholder="+243 81 234 5678"
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                />
              </Field>
            </div>
          )}
          {step === 4 && (
            <>
              <label
                className="dropzone"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  addPhotos(Array.from(e.dataTransfer.files));
                }}
              >
                <Upload size={31} />
                <strong>Ajoutez les photos de votre véhicule</strong>
                <small>
                  Glissez vos photos ici ou choisissez des fichiers
                  <br />
                  JPG, PNG ou WebP · 8 photos maximum · compressées automatiquement
                </small>
                <input
                  className="sr-only"
                  type="file"
                  aria-label="Ajouter les photos du véhicule"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    addPhotos(Array.from(e.target.files ?? []));
                    e.target.value = "";
                  }}
                />
              </label>
              <div className="photo-previews">
                {previews.map((p, i) => (
                  <div className="photo-preview" key={p}>
                    <img src={p} alt={`Photo du véhicule ${i + 1}`} />
                    <Button
                      variant="favorite"
                      type="button"
                      size="icon"
                      aria-label={`Retirer la photo ${i + 1}`}
                      onClick={() => setPhotos(photos.filter((_, j) => i !== j))}
                    >
                      <X />
                    </Button>
                  </div>
                ))}
              </div>
              <small className="text-muted-foreground">{photos.length} / 8 photos</small>
              <label className="vip-option">
                <input type="checkbox" checked={vip} onChange={(e) => setVip(e.target.checked)} />
                <div>
                  <strong className="flex items-center gap-2">
                    <Crown size={16} />
                    Booster en annonce VIP
                  </strong>
                  <p>M-Pesa · Airtel Money · Orange Money</p>
                  <p>
                    {vip
                      ? "Le paiement VIP n’est pas encore activé. Votre annonce sera publiée normalement, sans prélèvement."
                      : "Mise en avant VIP bientôt disponible. Aucun paiement n’est effectué actuellement."}
                  </p>
                </div>
              </label>
              {!user && (
                <div className="mt-6 text-sm">
                  Pour publier,{" "}
                  <Link to="/auth" className="text-primary underline">
                    connectez-vous
                  </Link>{" "}
                  à votre compte. Vos informations restent sur cette page tant que vous ne la
                  quittez pas.
                </div>
              )}
            </>
          )}
        </section>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <Button
            variant="outline"
            type="button"
            disabled={step === 1 || busy}
            onClick={() => {
              setStep(step - 1);
              setError("");
            }}
          >
            <ArrowLeft />
            Retour
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? <LoaderCircle className="animate-spin" /> : step === 4 ? <Check /> : null}
            {busy ? progress || "Publication…" : step === 4 ? "Publier mon annonce" : "Continuer"}
            {step < 4 && <ArrowRight />}
          </Button>
        </div>
      </form>
    </div>
  );
}
