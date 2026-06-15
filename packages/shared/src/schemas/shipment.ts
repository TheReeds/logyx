import { z } from 'zod'

const geoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
})

export const cargoTypeSchema = z.enum([
  'general',
  'fragile',
  'refrigerated',
  'hazardous',
  'oversized',
  'livestock',
])

export const createShipmentRequestSchema = z.object({
  originAddress: z.string().min(5, 'Dirección de origen requerida'),
  origin: geoPointSchema,
  destinationAddress: z.string().min(5, 'Dirección de destino requerida'),
  destination: geoPointSchema,
  weightKg: z.number().positive('El peso debe ser mayor a 0').max(30000, 'Máximo 30 toneladas'),
  cargoType: cargoTypeSchema,
  cargoDescription: z.string().min(10, 'Describe brevemente la carga').max(500),
  requiredDate: z.string().datetime({ offset: true }),
})

export const createOfferSchema = z.object({
  requestId: z.string().uuid(),
  offeredPrice: z.number().positive('El precio ofrecido debe ser mayor a 0'),
  estimatedHours: z.number().positive().max(168, 'Máximo 7 días'),
  notes: z.string().max(300).optional(),
})

export type CreateShipmentRequest = z.infer<typeof createShipmentRequestSchema>
export type CreateOffer = z.infer<typeof createOfferSchema>
