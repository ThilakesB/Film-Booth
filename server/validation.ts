import { z } from 'zod';

export const SESSION_ID_REGEX = /^[A-Za-z0-9_-]{8,24}$/;
export const DATA_URL_IMAGE_REGEX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
export const MAX_FRAME_BYTES = 350_000;

export function sanitizeCityName(raw: string): string {
  return raw
    .replace(/[<>"'`&\x00-\x1F\x7F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const PaperIdSchema = z.enum(['classic', 'roses', 'starry', 'postcard']);
export const FilterIdSchema = z.enum(['natural', 'bw-classic', 'bw-silver', 'bw-high', 'bw-soft']);
export const SongIdSchema = z.enum([
  'la-vie-en-rose',
  'clair-de-lune',
  'midnight-waltz',
  'silver-train',
]);

export const CitySchema = z
  .string()
  .transform(sanitizeCityName)
  .refine((val) => val.length >= 1 && val.length <= 40, {
    message: 'City name must be between 1 and 40 characters',
  });

export const FrameDataUrlSchema = z
  .string()
  .max(MAX_FRAME_BYTES, 'Frame image exceeds maximum allowed size')
  .regex(DATA_URL_IMAGE_REGEX, 'Frame must be a valid base64 JPEG, PNG, or WebP image');

export const CreateSessionSchema = z.object({
  cityA: CitySchema,
  songId: SongIdSchema,
  paper: PaperIdSchema,
  filterA: FilterIdSchema,
  framesA: z.array(FrameDataUrlSchema).length(4, 'Exactly 4 pose frames are required'),
});

export const CompleteSessionSchema = z.object({
  cityB: CitySchema,
  filterB: FilterIdSchema,
  framesB: z.array(FrameDataUrlSchema).length(4, 'Exactly 4 pose frames are required'),
});

export const UpdatePaperSchema = z.object({
  paper: PaperIdSchema,
});
