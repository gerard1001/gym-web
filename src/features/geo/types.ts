export type LatLng = { latitude: number; longitude: number };

/** A place from address search or reverse lookup. */
export type Place = LatLng & {
  id: string;
  /** "Kigali Heights" or "KG 7 Avenue 12" */
  name: string;
  /** "Gasabo District, Kigali, Rwanda" */
  detail: string;
  street: string | null;
  district: string | null;
  city: string | null;
  countryCode: string | null;
};
