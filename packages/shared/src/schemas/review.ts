import { z } from 'zod'

const ratingField = z.number().int().min(1).max(5)

export const createReviewSchema = z.object({
  shipmentId: z.string().uuid(),
  reviewedOrgId: z.string().uuid(),
  rating: ratingField,
  punctuality: ratingField,
  comment: z.string().max(500).optional(),
})

export type CreateReview = z.infer<typeof createReviewSchema>
