import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMarketplace } from "@/components/marketplace-context";
import { VehicleCard } from "@/components/vehicle-card";
import { Button } from "@/components/ui/button";
import { catalogOptions } from "@/lib/catalog.functions";
import { pageHead } from "@/lib/vehicle-rules";
export const Route = createFileRoute("/favoris")({
  head: () =>
    pageHead("Mes favoris", "Retrouvez les véhicules que vous avez enregistrés sur Ghoster Car."),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogOptions),
  component: Favorites,
});
function Favorites() {
  const { favorites, user } = useMarketplace();
  const { data } = useSuspenseQuery(catalogOptions);
  return (
    <div className="site-container">
      <div className="page-title">
        <h1>Mes favoris</h1>
        <p>Vos coups de cœur, réunis au même endroit.</p>
      </div>
      {!user ? (
        <div className="empty-state">
          <h3>Gardez vos véhicules préférés à portée de main</h3>
          <Button asChild className="mt-5">
            <Link to="/auth">Se connecter</Link>
          </Button>
        </div>
      ) : favorites.length ? (
        <div className="vehicle-grid">
          {data
            .filter((v) => favorites.includes(v.id))
            .map((v) => (
              <VehicleCard vehicle={v} key={v.id} />
            ))}
        </div>
      ) : (
        <div className="empty-state">
          <h3>Pas encore de coup de cœur</h3>
          <Button asChild variant="outline" className="mt-5">
            <Link to="/">Découvrir les véhicules</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
