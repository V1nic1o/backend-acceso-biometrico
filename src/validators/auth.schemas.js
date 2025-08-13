import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    displayName: z.string().min(1).optional(),
    // transforma '' -> undefined; si viene texto, exige mínimo 8
    password: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
      z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').optional()
    )
  })
});