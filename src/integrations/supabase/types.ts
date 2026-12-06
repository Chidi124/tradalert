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
      case_audit_submission_limits: {
        Row: {
          fingerprint_hash: string
          submission_count: number
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          fingerprint_hash: string
          submission_count?: number
          window_started_at: string
        }
        Update: {
          fingerprint_hash?: string
          submission_count?: number
          window_started_at?: string
        }
        Relationships: []
      }
      case_audit_submissions: {
        Row: {
          case_reference_code: string
          contribution_type: string
          created_at: string
          id: string
          message: string | null
          moderation_note: string | null
          review_status: string
          reviewed_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          case_reference_code: string
          contribution_type: string
          created_at?: string
          id?: string
          message?: string | null
          moderation_note?: string | null
          review_status?: string
          reviewed_at?: string | null
          updated_at?: string
        }
        Update: {
          case_reference_code?: string
          contribution_type?: string
          created_at?: string
          id?: string
          message?: string | null
          moderation_note?: string | null
          review_status?: string
          reviewed_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_audit_submissions_case_reference_code_fkey"
            columns: ["case_reference_code"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["reference_code"]
          },
        ]
      }
      report_submission_limits: {
        Row: {
          fingerprint_hash: string
          submission_count: number
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          fingerprint_hash: string
          submission_count?: number
          window_started_at: string
        }
        Update: {
          fingerprint_hash?: string
          submission_count?: number
          window_started_at?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          affected_people: string | null
          categories: string[]
          community_name: string
          community_scope: string
          country: string
          created_at: string
          description: string
          enforced_by: string | null
          frequency: string | null
          good_faith_consent: boolean
          id: string
          impact_explanation: string | null
          impacts: string[]
          lga_name: string
          moderation_note: string | null
          other_category: string | null
          practice_name: string | null
          practice_status: string
          privacy_consent: boolean
          public_community: string | null
          public_summary: string | null
          public_title: string | null
          publication_approved: boolean
          reference_code: string
          refusal_consequences: string | null
          reporter_mode: string
          reporter_pseudonym: string | null
          review_status: string
          specific_location: string | null
          state_name: string
          submitted_by: string | null
          updated_at: string
          voluntary_status: string | null
          what_happens: string | null
        }
        ComputedFields: never
        Insert: {
          affected_people?: string | null
          categories: string[]
          community_name: string
          community_scope: string
          country?: string
          created_at?: string
          description: string
          enforced_by?: string | null
          frequency?: string | null
          good_faith_consent?: boolean
          id?: string
          impact_explanation?: string | null
          impacts: string[]
          lga_name: string
          moderation_note?: string | null
          other_category?: string | null
          practice_name?: string | null
          practice_status: string
          privacy_consent?: boolean
          public_community?: string | null
          public_summary?: string | null
          public_title?: string | null
          publication_approved?: boolean
          reference_code?: string
          refusal_consequences?: string | null
          reporter_mode?: string
          reporter_pseudonym?: string | null
          review_status?: string
          specific_location?: string | null
          state_name: string
          submitted_by?: string | null
          updated_at?: string
          voluntary_status?: string | null
          what_happens?: string | null
        }
        Update: {
          affected_people?: string | null
          categories?: string[]
          community_name?: string
          community_scope?: string
          country?: string
          created_at?: string
          description?: string
          enforced_by?: string | null
          frequency?: string | null
          good_faith_consent?: boolean
          id?: string
          impact_explanation?: string | null
          impacts?: string[]
          lga_name?: string
          moderation_note?: string | null
          other_category?: string | null
          practice_name?: string | null
          practice_status?: string
          privacy_consent?: boolean
          public_community?: string | null
          public_summary?: string | null
          public_title?: string | null
          publication_approved?: boolean
          reference_code?: string
          refusal_consequences?: string | null
          reporter_mode?: string
          reporter_pseudonym?: string | null
          review_status?: string
          specific_location?: string | null
          state_name?: string
          submitted_by?: string | null
          updated_at?: string
          voluntary_status?: string | null
          what_happens?: string | null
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
      get_report_status: {
        Args: { p_reference_code: string }
        Returns: {
          created_at: string
          reference_code: string
          review_status: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_public_cases: {
        Args: Record<PropertyKey, never>
        Returns: {
          categories: string[]
          community_name: string
          created_at: string
          lga_name: string
          practice_status: string
          reference_code: string
          review_status: string
          state_name: string
          summary: string
          title: string
        }[]
      }
      submit_case_audit: {
        Args: {
          p_case_reference: string
          p_contribution_type: string
          p_fingerprint_hash: string
          p_message: string
        }
        Returns: Json
      }
      submit_community_report: {
        Args: { p_fingerprint_hash: string; p_report: Json }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
