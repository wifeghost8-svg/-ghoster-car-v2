import { describe, it, expect } from "vitest";
import {
  MAX_PHOTOS,
  cities,
  validPhone,
  normalizeCongoPhone,
  whatsappUrl,
  photoError,
  filterVehicles,
  type Vehicle,
} from "@/lib/vehicle-rules";
describe("Vehicle publication rules", () => {
  it("allows at most 8 photos", () => {
    expect(MAX_PHOTOS).toBe(8);
    const files = Array.from(
      { length: 8 },
      () => new File(["photo"], "car.jpg", { type: "image/jpeg" }),
    );
    expect(photoError(files)).toBe("");
    expect(photoError([...files, new File(["x"], "extra.jpg", { type: "image/jpeg" })])).not.toBe(
      "",
    );
  });
  it("accepts a Congo +243 number with nine local digits", () => {
    expect(validPhone("+243812345678")).toBe(true);
    expect(validPhone("+33123456789")).toBe(false);
    expect(validPhone("+24381234")).toBe(false);
  });
  it("cleans any common Congolese phone format to +243XXXXXXXXX", () => {
    for (const raw of ["+243 81 234 5678", "00243812345678", "243-812-345-678", "0812345678", "812345678"])
      expect(normalizeCongoPhone(raw)).toBe("+243812345678");
    expect(normalizeCongoPhone("+243")).toBeNull();
    expect(normalizeCongoPhone("12345")).toBeNull();
  });
  it("builds a WhatsApp link with model, USD price and Ghoster Car", () => {
    const url = whatsappUrl({ brand: "Toyota", model: "RAV4", year: 2021, price: 28900, phone: "0812345678" });
    expect(url).toMatch(/^https:\/\/wa\.me\/243812345678\?text=/);
    const text = decodeURIComponent(url!.split("text=")[1]!);
    expect(text).toContain("Toyota RAV4");
    expect(text).toContain("28 900 $");
    expect(text).toContain("Ghoster Car");
    expect(whatsappUrl({ brand: "A", model: "B", year: 2020, price: 1, phone: "abc" })).toBeNull();
  });
  it("offers the six requested cities", () => {
    expect(cities).toEqual(["Lubumbashi", "Beni", "Goma", "Bukavu", "Butembo", "Kinshasa"]);
  });
  it("filters by max USD budget and city together", () => {
    const base = {
      brand: "Toyota",
      model: "RAV4",
      year: 2021,
      km: 42000,
      category: "4x4 / SUV",
      fuel: "Essence",
      transmission: "Automatique",
      customs: "Dédouané / Plaque RDC",
      condition: "Occasion",
      engine: "2.5L",
      color: "Gris",
      seller: "Garage",
      phone: "",
      photos: [],
      vip: false,
      verified: false,
    };
    const items: Vehicle[] = [
      { ...base, id: "one", price: 28900, city: "Goma" },
      { ...base, id: "two", price: 42500, city: "Goma" },
      { ...base, id: "three", price: 20000, city: "Beni" },
    ];
    expect(
      filterVehicles(items, {
        city: "Goma",
        brand: "Toyota",
        category: "4x4 / SUV",
        budget: "30000",
      }).map((v) => v.id),
    ).toEqual(["one"]);
  });
});
