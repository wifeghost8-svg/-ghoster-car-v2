import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import {
  MapPin,
  CarFront,
  Search,
  Wallet,
  ChevronRight,
  Crown,
  ShieldCheck,
  MessageCircle,
  ArrowRight,
  Plus,
  LayoutGrid,
  List,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { VehicleCard } from "@/components/vehicle-card";
import { useMarketplace } from "@/components/marketplace-context";
import {
  cities,
  brands,
  categories,
  filterVehicles,
  pageHead,
  type Filters,
} from "@/lib/vehicle-rules";
import { catalogOptions } from "@/lib/catalog.functions";
import hero from "@/assets/hero.asset.json";
import { Link } from "@tanstack/react-router";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Acheter et vendre une voiture en RDC",
      "Découvrez des véhicules à Lubumbashi, Goma, Beni, Bukavu et partout en RDC. Comparez les annonces en dollars américains.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogOptions),
  component: Home,
});
function Home() {
  const { data: vehicles } = useSuspenseQuery(catalogOptions);
  const { city, setCity } = useMarketplace();
  const [draft, setDraft] = useState<Filters>({ city: "", brand: "", category: "", budget: "" });
  const [filters, setFilters] = useState<Filters>(draft);
  const [sort, setSort] = useState("recent");
  const [view, setView] = useState("grid");
  const [vipOnly, setVipOnly] = useState(false);
  const resultRef = useRef<HTMLElement>(null);
  useEffect(() => {
    setDraft((p) => ({ ...p, city }));
    setFilters((p) => ({ ...p, city }));
  }, [city]);
  const filtered = filterVehicles(vehicles, filters)
    .filter((v) => !vipOnly || v.vip)
    .sort((a, b) => (sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : 0));
  const featured = filterVehicles(vehicles, filters).filter((v) => v.vip);
  function search() {
    setFilters(draft);
    setCity(draft.city);
    setVipOnly(false);
    resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function quickBrand(brand: string) {
    const next = { ...draft, brand };
    setDraft(next);
    setFilters(next);
    resultRef.current?.scrollIntoView({ behavior: "smooth" });
  }
  return (
    <>
      <section className="hero">
        <img
          className="hero-image"
          src={hero.url}
          alt="Toyota Land Cruiser Prado au bord du lac Kivu en RDC"
          fetchPriority="high"
        />
        <div className="site-container hero-content">
          <div className="eyebrow">
            <span className="text-primary">●</span> VOTRE PROCHAIN VÉHICULE VOUS ATTEND
          </div>
          <h1>
            Trouvez votre véhicule.
            <br />
            <span>Prenez un nouveau départ.</span>
          </h1>
          <p className="hero-copy">
            Achetez ou vendez en toute confiance, partout en RDC.
            <br />
            Le bon véhicule, au bon prix, près de chez vous.
          </p>
          <div className="hero-trust">
            <span>
              <ShieldCheck />
              Vendeurs vérifiés
            </span>
            <span>
              <MessageCircle />
              Contact direct WhatsApp
            </span>
            <span>
              <MapPin />6 villes, une seule plateforme
            </span>
          </div>
        </div>
        <span className="hero-location">
          <MapPin size={12} /> Lac Kivu, République Démocratique du Congo
        </span>
      </section>
      <div className="site-container search-wrap">
        <form
          className="search-box"
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
        >
          <div className="search-field">
            <label htmlFor="search-city">
              <MapPin />
              VILLE
            </label>
            <select
              id="search-city"
              value={draft.city}
              onChange={(e) => setDraft({ ...draft, city: e.target.value })}
            >
              <option value="">Toutes les villes</option>
              {cities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="search-field">
            <label htmlFor="search-brand">
              <CarFront />
              MARQUE
            </label>
            <select
              id="search-brand"
              value={draft.brand}
              onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
            >
              <option value="">Toutes les marques</option>
              {brands.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </div>
          <div className="search-field">
            <label htmlFor="search-category">
              <SlidersHorizontal />
              TYPE DE VÉHICULE
            </label>
            <select
              id="search-category"
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
            >
              <option value="">Tous les véhicules</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="search-field">
            <label htmlFor="search-budget">
              <Wallet />
              BUDGET MAX. (USD)
            </label>
            <input
              id="search-budget"
              type="number"
              min="0"
              placeholder="Votre budget en $"
              value={draft.budget}
              onChange={(e) => setDraft({ ...draft, budget: e.target.value })}
            />
          </div>
          <Button type="submit">
            <Search />
            Rechercher
          </Button>
        </form>
        <div className="popular">
          <span className="popular-label">Recherches populaires :</span>
          {["Toyota", "Mercedes-Benz", "Nissan"].map((b, i) => (
            <span className="flex items-center gap-3" key={b}>
              {i > 0 && <span className="separator" />}
              <Button variant="link" onClick={() => quickBrand(b)}>
                {b}
                <ChevronRight size={10} />
              </Button>
            </span>
          ))}
          <span className="separator" />
          <Button
            variant="link"
            onClick={() => {
              const next = { ...draft, category: "4x4 / SUV" };
              setDraft(next);
              setFilters(next);
              resultRef.current?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            4x4 & SUV
            <ChevronRight size={10} />
          </Button>
        </div>
      </div>
      {featured.length > 0 && (
        <section className="site-container catalog-section">
          <div className="section-heading">
            <div>
              <h2>
                <Crown />
                La sélection VIP <span className="vip-badge">À LA UNE</span>
              </h2>
              <p>Des véhicules d’exception, des vendeurs de confiance.</p>
            </div>
            <Button
              variant="link"
              className="section-link"
              onClick={() => {
                setVipOnly(true);
                resultRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Voir la sélection
              <ArrowRight size={13} />
            </Button>
          </div>
          <div className="vehicle-grid vip-grid">
            {featured.slice(0, 3).map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        </section>
      )}
      <section className="site-container catalog-section" ref={resultRef}>
        <div className="section-heading">
          <div>
            <h2>{vipOnly ? "Annonces VIP" : "Votre prochain véhicule"}</h2>
            <p>
              {filtered.length} véhicule{filtered.length > 1 ? "s" : ""} disponible
              {filtered.length > 1 ? "s" : ""}
              {filters.city ? ` à ${filters.city}` : " partout en RDC"}
            </p>
          </div>
          <div className="catalog-toolbar">
            <select
              aria-label="Trier les véhicules"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="recent">Les plus récentes</option>
              <option value="low">Prix croissant</option>
              <option value="high">Prix décroissant</option>
            </select>
            <Button
              variant={view === "grid" ? "secondary" : "ghost"}
              size="icon"
              title="Vue grille"
              onClick={() => setView("grid")}
            >
              <LayoutGrid />
            </Button>
            <Button
              variant={view === "list" ? "secondary" : "ghost"}
              size="icon"
              title="Vue compacte"
              onClick={() => setView("list")}
            >
              <List />
            </Button>
          </div>
        </div>
        <div className="category-tabs">
          {["Tous les véhicules", ...categories].map((c) => (
            <Button
              key={c}
              variant={
                filters.category === (c === "Tous les véhicules" ? "" : c) ? "default" : "outline"
              }
              onClick={() => {
                const category = c === "Tous les véhicules" ? "" : c;
                setFilters({ ...filters, category });
                setDraft({ ...draft, category });
              }}
            >
              {c === "4x4 / SUV" && <CarFront />}
              {c}
            </Button>
          ))}
        </div>
        {filtered.length ? (
          <div className={`vehicle-grid ${view === "list" ? "compact-grid" : ""}`}>
            {filtered.map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>Aucun véhicule ne correspond</h3>
            <p>Essayez une autre ville ou un budget plus élevé.</p>
            <Button
              variant="outline"
              className="mt-5"
              onClick={() => {
                const empty = { city: "", brand: "", category: "", budget: "" };
                setFilters(empty);
                setDraft(empty);
                setCity("");
                setVipOnly(false);
              }}
            >
              Réinitialiser les filtres
            </Button>
          </div>
        )}
      </section>
      <section className="sell-band">
        <div className="site-container sell-band-inner">
          <div>
            <h2>Votre voiture mérite un nouveau propriétaire.</h2>
            <p>Publiez votre annonce et rencontrez des acheteurs près de chez vous.</p>
          </div>
          <Button asChild size="lg">
            <Link to="/vendre">
              <Plus />
              Publier mon annonce
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
