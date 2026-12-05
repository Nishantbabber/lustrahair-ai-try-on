import type { TenantConfig } from "@/types/tenant";
import type { TransformationMode } from "@/types/tryon";

export type GenerationStatus =
  | "pending"
  | "processing"
  | "succeeded"
  | "failed"
  | "cancelled";

export interface Database {
  public: {
    Tables: {
      tenants: {
        Row: {
          id: string;
          config: TenantConfig;
          config_version: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          config: TenantConfig;
          config_version?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          config?: TenantConfig;
          config_version?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tenant_usage_monthly: {
        Row: {
          tenant_id: string;
          year_month: string;
          usage_count: number;
          updated_at: string;
        };
        Insert: {
          tenant_id: string;
          year_month: string;
          usage_count?: number;
          updated_at?: string;
        };
        Update: {
          tenant_id?: string;
          year_month?: string;
          usage_count?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tenant_usage_monthly_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      customer_sessions: {
        Row: {
          id: string;
          tenant_id: string | null;
          session_token_hash: string | null;
          client_ip_hash: string | null;
          successful_generations: number;
          expires_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id?: string | null;
          session_token_hash?: string | null;
          client_ip_hash?: string | null;
          successful_generations?: number;
          expires_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string | null;
          session_token_hash?: string | null;
          client_ip_hash?: string | null;
          successful_generations?: number;
          expires_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "customer_sessions_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      generation_records: {
        Row: {
          id: string;
          tenant_id: string | null;
          session_id: string | null;
          mode: TransformationMode | null;
          provider: string | null;
          processing_time_ms: number | null;
          status: GenerationStatus | null;
          error_code: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id?: string | null;
          session_id?: string | null;
          mode?: TransformationMode | null;
          provider?: string | null;
          processing_time_ms?: number | null;
          status?: GenerationStatus | null;
          error_code?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string | null;
          session_id?: string | null;
          mode?: TransformationMode | null;
          provider?: string | null;
          processing_time_ms?: number | null;
          status?: GenerationStatus | null;
          error_code?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "generation_records_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "generation_records_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "customer_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      consent_events: {
        Row: {
          id: string;
          tenant_id: string | null;
          session_id: string | null;
          consent_type: string;
          consent_given: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id?: string | null;
          session_id?: string | null;
          consent_type: string;
          consent_given: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string | null;
          session_id?: string | null;
          consent_type?: string;
          consent_given?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "consent_events_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "consent_events_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "customer_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
