import { z } from 'zod';

export const createRoomSchema = z.object({
  name: z.string().min(3).max(64),
  description: z.string().max(240).optional().default(''),
});

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
