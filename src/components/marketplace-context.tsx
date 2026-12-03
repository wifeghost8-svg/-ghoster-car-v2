import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
const Context = createContext<{
  user: User | null;
  favorites: string[];
  toggleFavorite: (id: string) => Promise<void>;
  city: string;
  setCity: (v: string) => void;
}>({ user: null, favorites: [], toggleFavorite: async () => {}, city: "", setCity: () => {} });
export function MarketplaceProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [city, setCity] = useState("");
  const queryClient = useQueryClient();
  const router = useRouter();
  useEffect(() => {
    let active = true;
    const load = async (u: User | null) => {
      if (!active) return;
      setUser(u);
      if (!u) {
        setFavorites([]);
        return;
      }
      const { data } = await supabase.from("favorites").select("vehicle_id").eq("user_id", u.id);
      if (active) setFavorites((data ?? []).map((r) => r.vehicle_id));
    };
    void supabase.auth.getUser().then(({ data }) => load(data.user));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      setTimeout(() => {
        void load(session?.user ?? null);
        void router.invalidate();
        if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
      }, 0);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queryClient, router]);
  async function toggleFavorite(id: string) {
    if (!user) {
      toast("Connectez-vous pour enregistrer vos favoris.");
      return;
    }
    const exists = favorites.includes(id);
    const result = exists
      ? await supabase.from("favorites").delete().eq("user_id", user.id).eq("vehicle_id", id)
      : await supabase.from("favorites").insert({ user_id: user.id, vehicle_id: id });
    if (result.error) {
      toast.error("Le favori n’a pas pu être enregistré.");
      return;
    }
    setFavorites((prev) => (exists ? prev.filter((v) => v !== id) : [...prev, id]));
    toast.success(exists ? "Véhicule retiré des favoris." : "Véhicule ajouté aux favoris.");
  }
  return (
    <Context.Provider value={{ user, favorites, toggleFavorite, city, setCity }}>
      {children}
    </Context.Provider>
  );
}
export function useMarketplace() {
  return useContext(Context);
}
