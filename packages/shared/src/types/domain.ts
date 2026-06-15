export type OrganizationType = 'pyme' | 'carrier' | 'operator'
export type UserRole = 'admin' | 'ops' | 'viewer'

export type ShipmentStatus =
  | 'open'
  | 'matched'
  | 'pending'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'issue'

export type OfferStatus = 'pending' | 'accepted' | 'rejected' | 'expired'

export type DocumentType = 'order' | 'guide' | 'receipt' | 'evidence'

export type CargoType =
  | 'general'
  | 'fragile'
  | 'refrigerated'
  | 'hazardous'
  | 'oversized'
  | 'livestock'

export interface GeoPoint {
  lat: number
  lng: number
}

export interface Organization {
  id: string
  name: string
  type: OrganizationType
  ruc: string
  verified: boolean
  rating: number
  createdAt: string
}

export interface Profile {
  id: string
  organizationId: string
  role: UserRole
  fullName: string
  phone: string | null
  avatarUrl: string | null
  createdAt: string
}

export interface ShipmentRequest {
  id: string
  requesterOrgId: string
  originAddress: string
  origin: GeoPoint
  destinationAddress: string
  destination: GeoPoint
  weightKg: number
  cargoType: CargoType
  cargoDescription: string
  requiredDate: string
  status: ShipmentStatus
  totalCostEstimate: number | null
  createdAt: string
}

export interface ShipmentOffer {
  id: string
  requestId: string
  carrierOrgId: string
  offeredPrice: number
  estimatedHours: number
  notes: string | null
  status: OfferStatus
  expiresAt: string
  createdAt: string
}

export interface Shipment {
  id: string
  requestId: string
  offerId: string
  carrierOrgId: string
  status: ShipmentStatus
  trackingCode: string
  startedAt: string | null
  deliveredAt: string | null
}

export interface CostBreakdown {
  distanceKm: number
  baseCost: number
  tollEstimate: number
  fuelSurcharge: number
  handlingFee: number
  totalEstimate: number
}

export interface Review {
  id: string
  shipmentId: string
  reviewerOrgId: string
  reviewedOrgId: string
  rating: number
  punctuality: number
  comment: string | null
  createdAt: string
}
