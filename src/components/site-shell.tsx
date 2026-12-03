import { Link, useLocation } from "@tanstack/react-router";
import { CarFront, MapPin, Plus, UserRound, Heart, Menu, X, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cities } from "@/lib/vehicle-rules";
import { useMarketplace } from "./marketplace-context";
export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Ghoster Car, accueil">
      <CarFront strokeWidth={1.8} />
      <span>
        Ghoster <em>Car</em>
      </span>
    </Link>
  );
}
export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { city, setCity, user, favorites } = useMarketplace();
  const nav = [
    { to: "/" as const, label: "Acheter" },
    { to: "/vendre" as const, label: "Vendre" },
    { to: "/concessionnaires" as const, label: "Concessionnaires" },
    { to: "/a-propos" as const, label: "À propos" },
  ];
  return (
    <header className="site-header">
      <div className="site-container header-inner">
        <Brand />
        <nav className="desktop-nav" aria-label="Navigation principale">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} data-active={pathname === n.to}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <label className="header-city">
            <MapPin size={14} />
            <select
              aria-label="Ville rapide"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              <option value="">Toute la RDC</option>
              {cities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <Button asChild variant="nav" size="icon" className="header-icon" title="Mes favoris">
            <Link to="/favoris">
              <Heart size={19} />
              {favorites.length > 0 && <i>{favorites.length}</i>}
            </Link>
          </Button>
          <Button asChild className="publish-desktop" size="default">
            <Link to="/vendre">
              <Plus />
              Publier une annonce
            </Link>
          </Button>
          <Button
            asChild
            variant="nav"
            size="icon"
            className="account-desktop"
            title={user ? "Mon compte" : "Se connecter"}
          >
            <Link to="/auth">
              <UserRound size={20} />
            </Link>
          </Button>
          <Button
            variant="nav"
            size="icon"
            className="mobile-menu-button"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <nav className="mobile-menu" aria-label="Navigation mobile">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} onClick={() => setOpen(false)}>
              {n.label}
            </Link>
          ))}
          <Link to="/auth" onClick={() => setOpen(false)}>
            {" "}
            {user ? "Mon compte" : "Se connecter"}
          </Link>
          <Button asChild>
            <Link to="/vendre" onClick={() => setOpen(false)}>
              <Plus />
              Publier une annonce
            </Link>
          </Button>
        </nav>
      )}
    </header>
  );
}
export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="site-container">
        <div className="footer-top">
          <div>
            <Brand />
            <p>Votre prochain véhicule. Tout simplement.</p>
          </div>
          <nav className="footer-links">
            <Link to="/">Acheter</Link>
            <Link to="/vendre">Vendre</Link>
            <Link to="/concessionnaires">Concessionnaires</Link>
            <Link to="/a-propos">
              À propos <ArrowUpRight size={11} className="inline" />
            </Link>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Ghoster Car. Tous droits réservés.</span>
          <span>
            Lubumbashi · Goma · Beni · Butembo · Bukavu · Kinshasa · République Démocratique du Congo
          </span>
        </div>
      </div>
    </footer>
  );
}
