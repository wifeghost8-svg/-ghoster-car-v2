import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/vehicle-rules";
export const Route = createFileRoute("/a-propos")({
  head: () =>
    pageHead(
      "À propos de Ghoster Car",
      "Ghoster Car rapproche les acheteurs et vendeurs de véhicules en République Démocratique du Congo.",
    ),
  component: About,
});
function About() {
  return (
    <div className="site-container prose-page">
      <div className="page-title">
        <h1>Ghoster Car</h1>
        <p>Le rendez-vous automobile en République Démocratique du Congo.</p>
      </div>
      <h2>Un nouveau départ, près de chez vous</h2>
      <p>
        Un premier véhicule, un 4x4 pour de nouvelles aventures ou un pick-up pour votre activité :
        Ghoster Car rapproche les acheteurs et les vendeurs de Lubumbashi, Beni, Goma, Bukavu,
        Butembo et Kinshasa.
      </p>
      <h2>Des informations claires. Un contact direct.</h2>
      <p>
        Prix en dollars américains, kilométrage, état et statut douanier : les informations
        essentielles sont réunies pour comparer sereinement. La discussion se poursuit directement
        avec le vendeur sur WhatsApp.
      </p>
      <h2>Votre confiance passe avant tout</h2>
      <p>
        Rencontrez toujours le vendeur, inspectez le véhicule et vérifiez les documents de propriété
        et de dédouanement avant de payer. Ghoster Car ne se substitue pas à une inspection
        mécanique indépendante.
      </p>
      <Button asChild className="mt-7">
        <Link to="/">Trouver mon véhicule</Link>
      </Button>
    </div>
  );
}
