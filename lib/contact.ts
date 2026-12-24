import { z } from "zod";
/** `website` is a honeypot: real visitors never see or fill it, bots usually do. */
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  phone: z.string().trim().min(10).max(20).regex(/^[+0-9()\\s-]+$/, "Enter a valid phone number"),
  restaurant: z.string().trim().max(80).optional(),
  message: z.string().trim().min(5).max(1000),
  website: z.string().max(0).optional().or(z.literal("")),
});
