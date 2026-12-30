export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          description_ar: string
          description_en: string
          id: string
          image_url: string | null
          is_visible: boolean
          name_ar: string
          name_en: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          image_url?: string | null
          is_visible?: boolean
          name_ar?: string
          name_en: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          image_url?: string | null
          is_visible?: boolean
          name_ar?: string
          name_en?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      customer_reviews: {
        Row: {
          body_ar: string
          body_en: string
          created_at: string
          customer_name: string
          id: string
          is_published: boolean
          rating: number | null
        }
        ComputedFields: never
        Insert: {
          body_ar?: string
          body_en?: string
          created_at?: string
          customer_name: string
          id?: string
          is_published?: boolean
          rating?: number | null
        }
        Update: {
          body_ar?: string
          body_en?: string
          created_at?: string
          customer_name?: string
          id?: string
          is_published?: boolean
          rating?: number | null
        }
        Relationships: []
      }
      delivery_areas: {
        Row: {
          city_id: string
          created_at: string
          fee: number
          id: string
          is_enabled: boolean
          name_ar: string
          name_en: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          city_id: string
          created_at?: string
          fee?: number
          id?: string
          is_enabled?: boolean
          name_ar?: string
          name_en: string
          sort_order?: number
        }
        Update: {
          city_id?: string
          created_at?: string
          fee?: number
          id?: string
          is_enabled?: boolean
          name_ar?: string
          name_en?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "delivery_areas_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "delivery_cities"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_cities: {
        Row: {
          country_id: string
          created_at: string
          id: string
          is_enabled: boolean
          name_ar: string
          name_en: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          country_id: string
          created_at?: string
          id?: string
          is_enabled?: boolean
          name_ar?: string
          name_en: string
          sort_order?: number
        }
        Update: {
          country_id?: string
          created_at?: string
          id?: string
          is_enabled?: boolean
          name_ar?: string
          name_en?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "delivery_cities_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "delivery_countries"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_countries: {
        Row: {
          created_at: string
          id: string
          is_enabled: boolean
          name_ar: string
          name_en: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_enabled?: boolean
          name_ar?: string
          name_en: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_enabled?: boolean
          name_ar?: string
          name_en?: string
          sort_order?: number
        }
        Relationships: []
      }
      order_items: {
        Row: {
          id: string
          image_url: string | null
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          unit_price: number
          variant_name: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          image_url?: string | null
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          unit_price: number
          variant_name?: string | null
        }
        Update: {
          id?: string
          image_url?: string | null
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          unit_price?: number
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          access_token: string
          address: string
          archived_at: string | null
          area: string
          checkout_key: string | null
          country: string | null
          created_at: string
          customer_name: string
          delivery_fee: number
          delivery_notes: string | null
          email: string | null
          emirate: string
          id: string
          internal_notes: string | null
          inventory_reserved: boolean
          is_seen: boolean
          lang: string
          order_number: string
          paid_at: string | null
          payment_amount: number | null
          payment_attempt_id: string | null
          payment_attempt_started_at: string | null
          payment_method: string
          payment_provider_status: string | null
          payment_reference: string | null
          payment_status: string
          payment_status_updated_at: string | null
          payment_status_updated_by: string | null
          phone: string
          phone_normalized: string
          status: string
          status_updated_at: string | null
          subtotal: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          address: string
          archived_at?: string | null
          area: string
          checkout_key?: string | null
          country?: string | null
          created_at?: string
          customer_name: string
          delivery_fee: number
          delivery_notes?: string | null
          email?: string | null
          emirate: string
          id?: string
          internal_notes?: string | null
          inventory_reserved?: boolean
          is_seen?: boolean
          lang?: string
          order_number?: string
          paid_at?: string | null
          payment_amount?: number | null
          payment_attempt_id?: string | null
          payment_attempt_started_at?: string | null
          payment_method: string
          payment_provider_status?: string | null
          payment_reference?: string | null
          payment_status?: string
          payment_status_updated_at?: string | null
          payment_status_updated_by?: string | null
          phone: string
          phone_normalized: string
          status?: string
          status_updated_at?: string | null
          subtotal: number
          total: number
          updated_at?: string
        }
        Update: {
          access_token?: string
          address?: string
          archived_at?: string | null
          area?: string
          checkout_key?: string | null
          country?: string | null
          created_at?: string
          customer_name?: string
          delivery_fee?: number
          delivery_notes?: string | null
          email?: string | null
          emirate?: string
          id?: string
          internal_notes?: string | null
          inventory_reserved?: boolean
          is_seen?: boolean
          lang?: string
          order_number?: string
          paid_at?: string | null
          payment_amount?: number | null
          payment_attempt_id?: string | null
          payment_attempt_started_at?: string | null
          payment_method?: string
          payment_provider_status?: string | null
          payment_reference?: string | null
          payment_status?: string
          payment_status_updated_at?: string | null
          payment_status_updated_by?: string | null
          phone?: string
          phone_normalized?: string
          status?: string
          status_updated_at?: string | null
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: []
      }
      product_categories: {
        Row: {
          category_id: string
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          category_id: string
          product_id: string
          sort_order?: number
        }
        Update: {
          category_id?: string
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_categories_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          id: string
          kind: string
          product_id: string
          sort_order: number
          url: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind?: string
          product_id: string
          sort_order?: number
          url: string
        }
        Update: {
          id?: string
          kind?: string
          product_id?: string
          sort_order?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          id: string
          in_stock: boolean
          name_ar: string
          name_en: string
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          in_stock?: boolean
          name_ar?: string
          name_en: string
          product_id: string
          sort_order?: number
        }
        Update: {
          id?: string
          in_stock?: boolean
          name_ar?: string
          name_en?: string
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string
          description_ar: string
          description_en: string
          id: string
          in_stock: boolean
          is_featured: boolean
          is_published: boolean
          name_ar: string
          name_en: string
          price_override: number | null
          sale_price: number | null
          slug: string
          sort_order: number
          stock_quantity: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          in_stock?: boolean
          is_featured?: boolean
          is_published?: boolean
          name_ar?: string
          name_en: string
          price_override?: number | null
          sale_price?: number | null
          slug: string
          sort_order?: number
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          in_stock?: boolean
          is_featured?: boolean
          is_published?: boolean
          name_ar?: string
          name_en?: string
          price_override?: number | null
          sale_price?: number | null
          slug?: string
          sort_order?: number
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          announcement_ar: string
          announcement_en: string
          cod_enabled: boolean
          contact_email: string
          contact_phone: string
          delivery_fees: NonNullable<Json>
          id: number
          instagram_url: string
          online_enabled: boolean
          pages: NonNullable<Json>
          store_name: string
          unit_price: number
          updated_at: string
          whatsapp_number: string
          ziina_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          announcement_ar?: string
          announcement_en?: string
          cod_enabled?: boolean
          contact_email?: string
          contact_phone?: string
          delivery_fees?: NonNullable<Json>
          id?: number
          instagram_url?: string
          online_enabled?: boolean
          pages?: NonNullable<Json>
          store_name?: string
          unit_price?: number
          updated_at?: string
          whatsapp_number?: string
          ziina_enabled?: boolean
        }
        Update: {
          announcement_ar?: string
          announcement_en?: string
          cod_enabled?: boolean
          contact_email?: string
          contact_phone?: string
          delivery_fees?: NonNullable<Json>
          id?: number
          instagram_url?: string
          online_enabled?: boolean
          pages?: NonNullable<Json>
          store_name?: string
          unit_price?: number
          updated_at?: string
          whatsapp_number?: string
          ziina_enabled?: boolean
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      claim_ziina_payment: {
        Args: { p_order_id: string }
        Returns: {
          attempt_id: string
          current_status: string
          intent_id: string
          may_create: boolean
        }[]
      }
      create_order_with_stock: {
        Args: { p_items: Json; p_order: Json }
        Returns: {
          access_token: string
          order_number: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
