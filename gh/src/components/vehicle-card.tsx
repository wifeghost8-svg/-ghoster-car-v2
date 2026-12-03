import { Link } from "@tanstack/react-router";
import {
  Heart,
  Crown,
  BadgeCheck,
  MapPin,
  CalendarDays,
  Gauge,
  Settings2,
  ShieldCheck,
  MessageCircle,
} from "lucide-react";
import { Button } from "./ui/button";
import type { Vehicle } from "@/lib/vehicle-rules";
import { price, whatsappUrl } from "@/lib/vehicle-rules";
import { useMarketplace } from "./marketplace-context";
export function whatsapp(v: Vehicle) {
  return whatsappUrl(v);
}
export function VehicleCard({ vehicle: v }: { vehicle: Vehicle }) {
  const { favorites, toggleFavorite } = useMarketplace();
  const image = v.photos[0];
  const wa = whatsapp(v);
  return (
    <article className="vehicle-card">
      <div className="vehicle-photo">
        <Link to="/vehicules/$id" params={{ id: v.id }} aria-label={`Voir ${v.brand} ${v.model}`}>
          <img src={image} alt={`${v.brand} ${v.model}`} loading="lazy" decoding="async" />
        </Link>
        <div className="photo-badges">
          {v.vip && (
            <span className="vip-badge">
              <Crown size={11} /> VIP
            </span>
          )}
          {v.verified && (
            <span className="verified-badge">
              <BadgeCheck size={11} /> Vendeur vérifié
            </span>
          )}
        </div>
        <Button
          className="favorite-btn"
          variant={favorites.includes(v.id) ? "favoriteActive" : "favorite"}
          size="icon"
          aria-label={`${favorites.includes(v.id) ? "Retirer des" : "Ajouter aux"} favoris : ${v.brand} ${v.model}`}
          title="Enregistrer ce véhicule"
          onClick={() => void toggleFavorite(v.id)}
        >
          <Heart size={16} fill={favorites.includes(v.id) ? "currentColor" : "none"} />
        </Button>
      </div>
      <div className="vehicle-body">
        <div className="vehicle-place">
          <span>
            <MapPin size={11} />
            {v.city}
          </span>
          <span>{v.vip ? "À la une" : "Occasion"}</span>
        </div>
        <Link to="/vehicules/$id" params={{ id: v.id }}>
          <h3>
            {v.brand} {v.model}
          </h3>
        </Link>
        <div className="vehicle-price">
          {price(v.price)}
          <span>USD</span>
        </div>
        <div className="vehicle-specs">
          <span>
            <CalendarDays />
            {v.year}
          </span>
          <span>
            <Gauge />
            {new Intl.NumberFormat("fr-FR").format(v.km)} km
          </span>
          <span>
            <Settings2 />
            {v.transmission}
          </span>
        </div>
        <div className={`customs ${v.customs.startsWith("En transit") ? "transit" : ""}`}>
          <ShieldCheck size={12} />
          {v.customs}
        </div>
        <div className="vehicle-bottom">
          <span>
            {v.fuel} · {v.category}
          </span>
          {wa && (
            <Button asChild variant="whatsapp" size="sm">
              <a href={wa} target="_blank" rel="noreferrer">
                <MessageCircle />
                Contacter sur WhatsApp
              </a>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
