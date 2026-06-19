// Auto-generado por: supabase gen types typescript --db-url $SUPABASE_DB_URL
// No editar manualmente — regenerar después de cada migración

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      consolidation_groups: {
        Row: {
          consolidated_price: number | null
          created_at: string
          expires_at: string
          id: string
          lead_request_id: string
          member_request_ids: string[]
          route_match_score: number
          savings_per_member: Json
          status: string
          accepted_by: string[]
          carrier_org_id: string | null
        }
        Insert: {
          consolidated_price?: number | null
          created_at?: string
          expires_at?: string
          id?: string
          lead_request_id: string
          member_request_ids?: string[]
          route_match_score: number
          savings_per_member?: Json
          status?: string
          accepted_by?: string[]
          carrier_org_id?: string | null
        }
        Update: {
          consolidated_price?: number | null
          created_at?: string
          expires_at?: string
          id?: string
          lead_request_id?: string
          member_request_ids?: string[]
          route_match_score?: number
          savings_per_member?: Json
          status?: string
          accepted_by?: string[]
          carrier_org_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consolidation_groups_lead_request_id_fkey"
            columns: ["lead_request_id"]
            isOneToOne: false
            referencedRelation: "shipment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      carriers: {
        Row: {
          organization_id: string
          fleet_size: number
          capacity_kg: number
          base_rate_per_km: number | null
          vehicle_types: string[]
          service_zones: string[]
          active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          organization_id: string
          fleet_size?: number
          capacity_kg?: number
          base_rate_per_km?: number | null
          vehicle_types?: string[]
          service_zones?: string[]
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          organization_id?: string
          fleet_size?: number
          capacity_kg?: number
          base_rate_per_km?: number | null
          vehicle_types?: string[]
          service_zones?: string[]
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "carriers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      cost_calculations: {
        Row: {
          base_cost: number
          calculated_at: string
          distance_km: number
          fuel_surcharge: number
          handling_fee: number
          id: string
          request_id: string | null
          toll_estimate: number
          total_estimate: number
        }
        Insert: {
          base_cost: number
          calculated_at?: string
          distance_km: number
          fuel_surcharge: number
          handling_fee: number
          id?: string
          request_id?: string | null
          toll_estimate: number
          total_estimate: number
        }
        Update: {
          base_cost?: number
          calculated_at?: string
          distance_km?: number
          fuel_surcharge?: number
          handling_fee?: number
          id?: string
          request_id?: string | null
          toll_estimate?: number
          total_estimate?: number
        }
        Relationships: [
          {
            foreignKeyName: "cost_calculations_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "shipment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          file_url: string
          id: string
          shipment_id: string
          type: Database["public"]["Enums"]["document_type"]
          uploaded_by: string
        }
        Insert: {
          created_at?: string
          file_url: string
          id?: string
          shipment_id: string
          type: Database["public"]["Enums"]["document_type"]
          uploaded_by: string
        }
        Update: {
          created_at?: string
          file_url?: string
          id?: string
          shipment_id?: string
          type?: Database["public"]["Enums"]["document_type"]
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      incidents: {
        Row: {
          id: string
          shipment_id: string
          reported_by_org_id: string
          category: string
          description: string
          status: string
          resolution: string | null
          created_at: string
          resolved_at: string | null
        }
        Insert: {
          id?: string
          shipment_id: string
          reported_by_org_id: string
          category: string
          description: string
          status?: string
          resolution?: string | null
          created_at?: string
          resolved_at?: string | null
        }
        Update: {
          id?: string
          shipment_id?: string
          reported_by_org_id?: string
          category?: string
          description?: string
          status?: string
          resolution?: string | null
          created_at?: string
          resolved_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "incidents_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      incident_comments: {
        Row: {
          id: string
          incident_id: string
          author_org_id: string
          body: string
          created_at: string
        }
        Insert: {
          id?: string
          incident_id: string
          author_org_id: string
          body: string
          created_at?: string
        }
        Update: {
          id?: string
          incident_id?: string
          author_org_id?: string
          body?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "incident_comments_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          id: string
          request_id: string
          carrier_org_id: string
          sender_org_id: string
          body: string | null
          proposed_price: number | null
          accepted: boolean
          read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          request_id: string
          carrier_org_id: string
          sender_org_id: string
          body?: string | null
          proposed_price?: number | null
          accepted?: boolean
          read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          request_id?: string
          carrier_org_id?: string
          sender_org_id?: string
          body?: string | null
          proposed_price?: number | null
          accepted?: boolean
          read?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "shipment_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_carrier_org_id_fkey"
            columns: ["carrier_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_org_id_fkey"
            columns: ["sender_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          id: string
          organization_id: string
          type: string
          title: string
          body: string | null
          link: string | null
          read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          type: string
          title: string
          body?: string | null
          link?: string | null
          read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          type?: string
          title?: string
          body?: string | null
          link?: string | null
          read?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          rating: number
          ruc: string
          type: Database["public"]["Enums"]["organization_type"]
          verified: boolean
          verified_at: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          rating?: number
          ruc: string
          type: Database["public"]["Enums"]["organization_type"]
          verified?: boolean
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          rating?: number
          ruc?: string
          type?: Database["public"]["Enums"]["organization_type"]
          verified?: boolean
          verified_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          organization_id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name: string
          id: string
          organization_id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          organization_id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          punctuality: number
          rating: number
          reviewed_org_id: string
          reviewer_org_id: string
          shipment_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          punctuality: number
          rating: number
          reviewed_org_id: string
          reviewer_org_id: string
          shipment_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          punctuality?: number
          rating?: number
          reviewed_org_id?: string
          reviewer_org_id?: string
          shipment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_reviewed_org_id_fkey"
            columns: ["reviewed_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_reviewer_org_id_fkey"
            columns: ["reviewer_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_offers: {
        Row: {
          carrier_org_id: string
          created_at: string
          estimated_hours: number
          expires_at: string
          id: string
          notes: string | null
          offered_price: number
          request_id: string
          status: Database["public"]["Enums"]["offer_status"]
        }
        Insert: {
          carrier_org_id: string
          created_at?: string
          estimated_hours: number
          expires_at?: string
          id?: string
          notes?: string | null
          offered_price: number
          request_id: string
          status?: Database["public"]["Enums"]["offer_status"]
        }
        Update: {
          carrier_org_id?: string
          created_at?: string
          estimated_hours?: number
          expires_at?: string
          id?: string
          notes?: string | null
          offered_price?: number
          request_id?: string
          status?: Database["public"]["Enums"]["offer_status"]
        }
        Relationships: [
          {
            foreignKeyName: "shipment_offers_carrier_org_id_fkey"
            columns: ["carrier_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipment_offers_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "shipment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_requests: {
        Row: {
          cargo_description: string
          cargo_type: string
          created_at: string
          destination_address: string
          destination_lat: number
          destination_lng: number
          id: string
          origin_address: string
          origin_lat: number
          origin_lng: number
          requester_org_id: string
          required_date: string
          status: Database["public"]["Enums"]["shipment_status"]
          total_cost_estimate: number | null
          weight_kg: number
        }
        Insert: {
          cargo_description: string
          cargo_type: string
          created_at?: string
          destination_address: string
          destination_lat: number
          destination_lng: number
          id?: string
          origin_address: string
          origin_lat: number
          origin_lng: number
          requester_org_id: string
          required_date: string
          status?: Database["public"]["Enums"]["shipment_status"]
          total_cost_estimate?: number | null
          weight_kg: number
        }
        Update: {
          cargo_description?: string
          cargo_type?: string
          created_at?: string
          destination_address?: string
          destination_lat?: number
          destination_lng?: number
          id?: string
          origin_address?: string
          origin_lat?: number
          origin_lng?: number
          requester_org_id?: string
          required_date?: string
          status?: Database["public"]["Enums"]["shipment_status"]
          total_cost_estimate?: number | null
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "shipment_requests_requester_org_id_fkey"
            columns: ["requester_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      shipments: {
        Row: {
          carrier_org_id: string
          delivered_at: string | null
          id: string
          offer_id: string
          request_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["shipment_status"]
          tracking_code: string
        }
        Insert: {
          carrier_org_id: string
          delivered_at?: string | null
          id?: string
          offer_id: string
          request_id: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["shipment_status"]
          tracking_code: string
        }
        Update: {
          carrier_org_id?: string
          delivered_at?: string | null
          id?: string
          offer_id?: string
          request_id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["shipment_status"]
          tracking_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipments_carrier_org_id_fkey"
            columns: ["carrier_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "shipment_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "shipment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_counter: { Args: { message_uuid: string }; Returns: undefined }
      accept_offer: {
        Args: { offer_uuid: string }
        Returns: {
          carrier_org_id: string
          delivered_at: string | null
          id: string
          offer_id: string
          request_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["shipment_status"]
          tracking_code: string
        }
        SetofOptions: {
          from: "*"
          to: "shipments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      advance_shipment: {
        Args: {
          shipment_uuid: string
          next_status: Database["public"]["Enums"]["shipment_status"]
        }
        Returns: {
          carrier_org_id: string
          delivered_at: string | null
          id: string
          offer_id: string
          request_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["shipment_status"]
          tracking_code: string
        }
        SetofOptions: {
          from: "*"
          to: "shipments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auth_org_id: { Args: never; Returns: string }
      can_access_incident: { Args: { inc: string }; Returns: boolean }
      propose_consolidation: {
        Args: {
          lead_request: string
          members: string[]
          price: number
          savings: Json
          score: number
        }
        Returns: {
          consolidated_price: number | null
          created_at: string
          expires_at: string
          id: string
          lead_request_id: string
          member_request_ids: string[]
          route_match_score: number
          savings_per_member: Json
          status: string
          accepted_by: string[]
          carrier_org_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "consolidation_groups"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      respond_consolidation: {
        Args: { group_id: string; accept: boolean }
        Returns: {
          consolidated_price: number | null
          created_at: string
          expires_at: string
          id: string
          lead_request_id: string
          member_request_ids: string[]
          route_match_score: number
          savings_per_member: Json
          status: string
          accepted_by: string[]
          carrier_org_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "consolidation_groups"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      report_incident: {
        Args: {
          shipment_uuid: string
          category_value: string
          description_value: string
        }
        Returns: {
          id: string
          shipment_id: string
          reported_by_org_id: string
          category: string
          description: string
          status: string
          resolution: string | null
          created_at: string
          resolved_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "incidents"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      resolve_incident: {
        Args: {
          incident_uuid: string
          resolution_value: string
          shipment_next?: Database["public"]["Enums"]["shipment_status"] | null
        }
        Returns: {
          id: string
          shipment_id: string
          reported_by_org_id: string
          category: string
          description: string
          status: string
          resolution: string | null
          created_at: string
          resolved_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "incidents"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auth_org_type: {
        Args: never
        Returns: Database["public"]["Enums"]["organization_type"]
      }
      expire_old_offers: { Args: never; Returns: undefined }
      generate_tracking_code: { Args: never; Returns: string }
      is_operator: { Args: never; Returns: boolean }
      operator_assign: {
        Args: {
          request_uuid: string
          carrier_uuid: string
          price: number
          hours: number
          notes_text?: string | null
        }
        Returns: {
          carrier_org_id: string
          delivered_at: string | null
          id: string
          offer_id: string
          request_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["shipment_status"]
          tracking_code: string
        }
        SetofOptions: {
          from: "*"
          to: "shipments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      org_has_offer_on_request: {
        Args: { org: string; req: string }
        Returns: boolean
      }
      org_owns_request: { Args: { org: string; req: string }; Returns: boolean }
      reject_offer: { Args: { offer_uuid: string }; Returns: undefined }
      ruc_checksum_ok: { Args: { ruc: string }; Returns: boolean }
      verify_ruc: {
        Args: never
        Returns: {
          created_at: string
          id: string
          name: string
          rating: number
          ruc: string
          type: Database["public"]["Enums"]["organization_type"]
          verified: boolean
          verified_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "organizations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      submit_review: {
        Args: {
          shipment_uuid: string
          rating_value: number
          punctuality_value: number
          comment_value?: string | null
        }
        Returns: {
          comment: string | null
          created_at: string
          id: string
          punctuality: number
          rating: number
          reviewed_org_id: string
          reviewer_org_id: string
          shipment_id: string
        }
        SetofOptions: {
          from: "*"
          to: "reviews"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      document_type: "order" | "guide" | "receipt" | "evidence"
      offer_status: "pending" | "accepted" | "rejected" | "expired"
      organization_type: "pyme" | "carrier" | "operator"
      shipment_status:
        | "open"
        | "matched"
        | "pending"
        | "picked_up"
        | "in_transit"
        | "delivered"
        | "cancelled"
        | "issue"
      user_role: "admin" | "ops" | "viewer"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      document_type: ["order", "guide", "receipt", "evidence"],
      offer_status: ["pending", "accepted", "rejected", "expired"],
      organization_type: ["pyme", "carrier", "operator"],
      shipment_status: [
        "open",
        "matched",
        "pending",
        "picked_up",
        "in_transit",
        "delivered",
        "cancelled",
        "issue",
      ],
      user_role: ["admin", "ops", "viewer"],
    },
  },
} as const

