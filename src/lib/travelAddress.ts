import { z } from "zod";
import { visitLocation as copy } from "@/content/siteContent";
import { travelPlaces } from "@/content/travelPlaces";

const number = z
  .string()
  .trim()
  .max(12, copy.invalidNumber)
  .regex(/^\d+ ?\p{L}?(?:[/-]\d+\p{L}?)?$/u, copy.invalidNumber);

const fields = z.object({
  municipality: z.string(),
  city: z.string(),
  street: z
    .string()
    .trim()
    .max(70, copy.tooLong)
    .regex(/^[\p{L}\d .,'’()/–-]+$/u, copy.invalidStreet)
    .regex(/\p{L}/u, copy.invalidStreet),
  house: number,
  apartment: number.or(z.literal("")).optional(),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{2}-?\d{3}$/, copy.invalidPostal)
    .transform((code) => code.replace(/^(\d{2})(\d{3})$/, "$1-$2")),
});

// The existing D1 travel_area also holds district-only entries from earlier bookings.
export function formatAddress(a: z.output<typeof fields>) {
  const unit = a.apartment ? " m. " + a.apartment : "";
  const district =
    a.municipality === a.city ? "" : " (gm. " + a.municipality + ")";
  return `${a.street} ${a.house}${unit}, ${a.postalCode} ${a.city}${district}`;
}

export const travelAddress = fields
  .refine(
    (a) =>
      travelPlaces.some(
        (p) => p.municipality === a.municipality && p.cities.includes(a.city),
      ),
    { path: ["city"], message: copy.invalidPlace },
  )
  .refine((a) => formatAddress(a).length <= 100, { message: copy.tooLong });
