export const ROOM_TYPES = {
  single: "Single room",
  shared: "Shared room",
  flat: "Flat",
};

export const GENDER_LABELS = {
  male: "Boys only",
  female: "Girls only",
  any: "Any gender",
};

export function formatRent(rent) {
  return `Rs. ${Number(rent).toLocaleString("en-IN")} per month`;
}

// Cloudinary resizes and compresses on the fly when width and quality are in the URL.
export function imageUrl(url, width = 600) {
  if (!url || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/w_${width},q_auto,f_auto/`);
}