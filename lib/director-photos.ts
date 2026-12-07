import credits from "@/lib/data/director-photos.json";

export interface DirectorPhotoCredit {
  name: string;
  file: string;
  source: string;
  author: string;
  license: string;
  page: string;
}

/** Free-licensed director portraits from Wikimedia Commons (credited on /annexure/photo-credits). */
export const DIRECTOR_PHOTOS = credits as Record<string, DirectorPhotoCredit>;

export function directorPhoto(slug: string): string | null {
  return DIRECTOR_PHOTOS[slug]?.file ?? null;
}
