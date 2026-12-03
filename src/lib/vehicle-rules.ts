export const cities = ["Lubumbashi", "Beni", "Goma", "Bukavu", "Butembo", "Kinshasa"];
export const brands = [
  "Toyota",
  "Mercedes-Benz",
  "Nissan",
  "Hyundai",
  "Ford",
  "Mitsubishi",
  "Land Rover",
  "Suzuki",
];
export const categories = ["4x4 / SUV", "Berline", "Pick-up", "Minibus", "Camion"];
export const MAX_PHOTOS = 8;
export const MAX_INPUT_PHOTO_MB = 25;
/**
 * Nettoie un numéro saisi par le vendeur et le renvoie au format +243XXXXXXXXX (ou null s'il est invalide).
 * Accepte : "+243 81 234 5678", "00243812345678", "243-812-345-678", "0812345678", "812345678".
 */
export function normalizeCongoPhone(input: string): string | null {
  let digits = (input ?? "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("243")) digits = digits.slice(3);
  else if (digits.length === 10 && digits.startsWith("0")) digits = digits.slice(1);
  return /^\d{9}$/.test(digits) ? `+243${digits}` : null;
}
export function validPhone(phone: string) {
  return normalizeCongoPhone(phone) !== null;
}
/** Lien WhatsApp avec message pré-rempli (modèle, prix en USD, nom du site). Renvoie null si le numéro est invalide. */
export function whatsappUrl(v: Pick<VehicleData, "brand" | "model" | "year" | "price" | "phone">) {
  const phone = normalizeCongoPhone(v.phone);
  if (!phone) return null;
  const amount = new Intl.NumberFormat("fr-FR").format(v.price).replace(/[\u202f\u00a0]/g, " ");
  const text = `Bonjour, je suis intéressé(e) par votre ${v.brand} ${v.model} (${v.year}) à ${amount} $ USD, vu sur Ghoster Car. Est-il toujours disponible ?`;
  return `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(text)}`;
}
export function photoError(files: File[]) {
  return files.length > MAX_PHOTOS
    ? "Vous pouvez ajouter jusqu’à 8 photos."
    : files.some(
          (f) =>
            !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
            f.size > MAX_INPUT_PHOTO_MB * 1024 * 1024,
        )
      ? `Choisissez des photos JPG, PNG ou WebP de moins de ${MAX_INPUT_PHOTO_MB} Mo.`
      : "";
}
export type VehicleData = {
  brand: string;
  model: string;
  year: number;
  price: number;
  km: number;
  city: string;
  category: string;
  fuel: string;
  transmission: string;
  customs: string;
  condition: string;
  engine: string;
  color: string;
  seller: string;
  phone: string;
  photos: string[];
  neighborhood?: string;
};
export type Vehicle = VehicleData & { id: string; vip: boolean; verified: boolean };
export type Filters = { city: string; brand: string; category: string; budget: string };
export function filterVehicles(items: Vehicle[], f: Filters) {
  return items.filter(
    (v) =>
      (!f.city || v.city === f.city) &&
      (!f.brand || v.brand === f.brand) &&
      (!f.category || v.category === f.category) &&
      (!f.budget || v.price <= Number(f.budget)),
  );
}
export function price(value: number) {
  return new Intl.NumberFormat("fr-FR").format(value) + " $";
}
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: title + " | Ghoster Car" },
      { name: "description", content: description },
      { property: "og:title", content: title + " | Ghoster Car" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
