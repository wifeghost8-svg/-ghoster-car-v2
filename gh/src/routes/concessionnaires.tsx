import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Store, BadgeCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/vehicle-rules";
import { catalogOptions } from "@/lib/catalog.functions";
export const Route = createFileRoute("/concessionnaires")({
  head: () =>
    pageHead(
      "Concessionnaires en RDC",
      "Découvrez les garages et vendeurs professionnels du catalogue Ghoster Car en RDC.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogOptions),
  component: Dealers,
});
function Dealers() {
  const { data } = useSuspenseQuery(catalogOptions);
  const dealers = [...new Set(data.filter((v) => v.verified).map((v) => v.seller))];
  return (
    <div className="site-container">
      <div className="page-title">
        <h1>Les professionnels de l’automobile</h1>
        <p>Découvrez les véhicules de nos concessionnaires à Lubumbashi, Goma, Beni, Butembo, Bukavu et Kinshasa.</p>
      </div>
      {dealers.length === 0 && (
        <div className="empty-state">
          <h3>Aucun professionnel vérifié pour le moment</h3>
          <Button asChild className="mt-5">
            <Link to="/vendre">Publier une annonce</Link>
          </Button>
        </div>
      )}
      <div className="dealer-grid">
        {dealers.map((name) => {
          const cars = data.filter((v) => v.seller === name);
          const first = cars[0];
          return (
            <article className="dealer" key={name}>
              <div className="seller-avatar">
                <Store size={27} />
              </div>
              <div>
                <h2>{name}</h2>
                <p>
                  {first?.city} · {cars.length} véhicules
                </p>
                <span className="text-success text-xs flex items-center gap-1">
                  <BadgeCheck size={13} />
                  Vendeur vérifié
                </span>
                {first && (
                  <Button variant="link" asChild className="mt-2 p-0 text-xs">
                    <Link to="/vehicules/$id" params={{ id: first.id }}>
                      Découvrir les véhicules
                      <ArrowRight />
                    </Link>
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
