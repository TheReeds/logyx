import { z } from 'zod'
import { cargoTypeSchema } from './shipment.ts'

export const costInputSchema = z.object({
  origin: z.object({ lat: z.number(), lng: z.number() }),
  destination: z.object({ lat: z.number(), lng: z.number() }),
  weightKg: z.number().positive(),
  cargoType: cargoTypeSchema,
})

export const costResultSchema = z.object({
  distanceKm: z.number(),
  baseCost: z.number(),
  tollEstimate: z.number(),
  fuelSurcharge: z.number(),
  handlingFee: z.number(),
  totalEstimate: z.number(),
})

export type CostInput = z.infer<typeof costInputSchema>
export type CostResult = z.infer<typeof costResultSchema>
