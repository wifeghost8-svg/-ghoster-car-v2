import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  CalendarDays,
  Gauge,
  Settings2,
  Fuel,
  CarFront,
  Palette,
  ShieldCheck,
  MapPin,
  Phone,
  MessageCircle,
  Maximize2,
  Store,
  BadgeCheck,
  Crown,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { catalogOptions } from "@/lib/catalog.functions";
import { pageHead, price } from "@/lib/vehicle-rules";
import { VehicleCard, whatsapp } from "@/components/vehicle-card";
export const Route = createFileRoute("/vehicules/$id")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogOptions),
  head: ({ loaderData, params }) => {
    const v = loaderData?.find((v) => v.id === params.id);
    return pageHead(
      v ? `${v.brand} ${v.model} ${v.year} à ${v.city}` : "Véhicule introuvable",
      v
        ? `${price(v.price)} USD · ${v.km} km · ${v.transmission} · ${v.city}. Découvrez ce véhicule sur Ghoster Car.`
        : "Retrouvez tous les véhicules du catalogue Ghoster Car.",
    );
  },
  component: Detail,
});
function Detail() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(catalogOptions);
  const v = data.find((v) => v.id === id);
  const [selected, setSelected] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  if (!v)
    return (
      <div className="site-container empty-state">
        <h3>Ce véhicule n’est plus disponible</h3>
        <Button asChild>
          <Link to="/">Retour au catalogue</Link>
        </Button>
      </div>
    );
  const photos = v.photos;
  const wa = whatsapp(v);
  const specs = [
    { icon: CalendarDays, label: "Année", value: v.year },
    {
      icon: Gauge,
      label: "Kilométrage",
      value: new Intl.NumberFormat("fr-FR").format(v.km) + " km",
    },
    { icon: Settings2, label: "Boîte de vitesse", value: v.transmission },
    { icon: Fuel, label: "Carburant", value: v.fuel },
    { icon: CarFront, label: "Moteur", value: v.engine || "Non renseigné" },
    { icon: Palette, label: "Couleur", value: v.color || "Non renseignée" },
    { icon: ShieldCheck, label: "État", value: v.condition },
    { icon: MapPin, label: "Ville", value: v.city },
  ];
  return (
    <div className="site-container">
      <div className="breadcrumb">
        <Link to="/">Acheter</Link>
        <ChevronRight size={12} />
        {v.brand}
        <ChevronRight size={12} />
        <span>{v.model}</span>
      </div>
      <div className="detail-layout">
        <div>
          <div className="gallery-main">
            <img
              className="detail-photo"
              src={photos[selected] ?? photos[0]}
              alt={`${v.brand} ${v.model} — photo ${selected + 1}`}
            />
            <Button
              variant="favorite"
              size="icon"
              className="gallery-zoom"
              title="Agrandir la photo"
              onClick={() => setZoom(true)}
            >
              <Maximize2 />
            </Button>
            <div className="photo-badges">
              {v.vip && (
                <span className="vip-badge">
                  <Crown size={12} />
                  VIP
                </span>
              )}
            </div>
          </div>
          <div className="thumbnails">
            {photos.map((p, i) => (
              <Button
                key={p}
                variant="outline"
                data-active={selected === i}
                aria-label={`Photo ${i + 1}`}
                onClick={() => setSelected(i)}
              >
                <img src={p} alt={`Miniature ${i + 1}`} />
              </Button>
            ))}
          </div>
          <h1 className="detail-title">
            {v.brand} {v.model}
          </h1>
          <div className="detail-subtitle">
            <span className="flex items-center gap-1">
              <MapPin size={13} />
              {v.city}
              {v.neighborhood ? `, ${v.neighborhood}` : ""}
            </span>
            <span>{v.customs}</span>
          </div>
          <div className="spec-grid">
            {specs.map((s) => (
              <div className="spec-cell" key={s.label}>
                <s.icon />
                <div>
                  <small>{s.label}</small>
                  <strong>{s.value}</strong>
                </div>
              </div>
            ))}
          </div>
          <section className="description-section">
            <h2>À propos de ce véhicule</h2>
            <p>
              {v.brand} {v.model}, année {v.year}, {v.condition.toLowerCase()}. Motorisation{" "}
              {v.fuel.toLowerCase()}, boîte {v.transmission.toLowerCase()} et{" "}
              {new Intl.NumberFormat("fr-FR").format(v.km)} km au compteur. Disponible à {v.city}.
              Statut : {v.customs.toLowerCase()}.
            </p>
          </section>
        </div>
        <aside className="seller-panel">
          <div className="seller-price">{price(v.price)}</div>
          <small>Prix en dollars américains (USD)</small>
          <div className="seller-info">
            <div className="seller-avatar">
              <Store />
            </div>
            <div>
              <h3>{v.seller}</h3>
              <p>{v.city}</p>
              {v.verified && (
                <span className="text-success flex items-center gap-1 text-[10px]">
                  <BadgeCheck size={13} />
                  Identité vérifiée
                </span>
              )}
            </div>
          </div>
          {wa && (
            <Button asChild variant="whatsapp" size="lg">
              <a href={wa} target="_blank" rel="noreferrer">
                <MessageCircle />
                Contacter sur WhatsApp
              </a>
            </Button>
          )}
          <Button variant="outline" onClick={() => setShowPhone(!showPhone)}>
            <Phone />
            {showPhone ? v.phone : "Afficher le numéro (+243)"}
          </Button>
          <div className="safety-note">
            <ShieldCheck size={26} />
            <span>
              Inspectez le véhicule et ses documents avant tout paiement. Ne versez jamais d’avance
              sans avoir rencontré le vendeur.
            </span>
          </div>
        </aside>
      </div>
      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="max-w-5xl">
          <DialogTitle>
            {v.brand} {v.model}
          </DialogTitle>
          <img
            className="w-full max-h-[70vh] object-contain"
            src={photos[selected]}
            alt={`${v.brand} ${v.model} agrandi`}
          />
          <div className="flex justify-between">
            <Button
              variant="outline"
              disabled={selected === 0}
              onClick={() => setSelected(selected - 1)}
            >
              Précédente
            </Button>
            <span>
              {selected + 1} / {photos.length}
            </span>
            <Button
              variant="outline"
              disabled={selected === photos.length - 1}
              onClick={() => setSelected(selected + 1)}
            >
              Suivante
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <section className="catalog-section">
        <div className="section-heading">
          <div>
            <h2>À découvrir aussi à {v.city}</h2>
            <p>Des véhicules près de chez vous.</p>
          </div>
        </div>
        <div className="vehicle-grid">
          {data
            .filter((s) => s.city === v.city && s.id !== v.id)
            .map((s) => (
              <VehicleCard key={s.id} vehicle={s} />
            ))}
        </div>
      </section>
    </div>
  );
}
