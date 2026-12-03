import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { queryOptions } from "@tanstack/react-query";
import type { Database } from "@/integrations/supabase/types";
import type { Vehicle } from "./vehicle-rules";
import { getSupabaseEnv } from "./supabase-env";

type VehicleRow = Database["public"]["Tables"]["vehicles"]["Row"] & {
  profiles: { full_name: string | null; is_verified: boolean } | null;
};

export function rowToVehicle(row: VehicleRow): Vehicle {
  return {
    id: row.id,
    brand: row.brand,
    model: row.model,
    year: row.year,
    price: Number(row.price_usd),
    km: row.mileage,
    city: row.city,
    category: row.category,
    fuel: row.fuel_type,
    transmission: row.transmission,
    customs: row.customs_status,
    condition: row.condition,
    engine: row.engine,
    color: row.color,
    seller: row.seller_name || row.profiles?.full_name || "Vendeur Ghoster Car",
    phone: row.phone_whatsapp,
    photos: row.images_urls ?? [],
    neighborhood: row.neighborhood ?? undefined,
    vip: row.is_vip,
    verified: row.profiles?.is_verified ?? false,
  };
}

/** Annonces actives, les plus récentes d'abord (les VIP sont mises en avant côté page d'accueil). */
export const getCatalog = createServerFn({ method: "GET" }).handler(async (): Promise<Vehicle[]> => {
  const { url, key } = getSupabaseEnv();
  if (!url || !key) throw new Error("Le catalogue est momentanément indisponible.");
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  const { data, error } = await client
    .from("vehicles")
    .select("*, profiles(full_name, is_verified)")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) {
    console.error("[catalogue]", error.message);
    throw new Error("Le catalogue est momentanément indisponible.");
  }
  return ((data ?? []) as unknown as VehicleRow[]).map(rowToVehicle);
});

export const catalogOptions = queryOptions({
  queryKey: ["vehicles"],
  queryFn: () => getCatalog(),
  staleTime: 60_000,
});
