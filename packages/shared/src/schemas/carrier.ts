import { z } from 'zod'

// Perfil de flota del transportista (Feature 1.1).
export const carrierProfileSchema = z.object({
  fleetSize: z.number().int().min(0).max(10000),
  capacityKg: z.number().min(0).max(100000),
  baseRatePerKm: z.number().min(0).max(1000).nullable().optional(),
  vehicleTypes: z.array(z.string()).min(1, 'Selecciona al menos un tipo de vehículo'),
  serviceZones: z.array(z.string()).min(1, 'Selecciona al menos una zona de servicio'),
  active: z.boolean().default(true),
})

export type CarrierProfile = z.infer<typeof carrierProfileSchema>
