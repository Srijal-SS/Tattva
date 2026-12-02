export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      analytics_events: {
        Row: {
          at: string;
          choice_id: string | null;
          id: string;
          lesson_id: string | null;
          type: string;
          user_id: string;
        };
        Insert: {
          at?: string;
          choice_id?: string | null;
          id?: string;
          lesson_id?: string | null;
          type: string;
          user_id: string;
        };
        Update: {
          at?: string;
          choice_id?: string | null;
          id?: string;
          lesson_id?: string | null;
          type?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      authored_lessons: {
        Row: {
          created_at: string;
          id: string;
          lesson: NonNullable<Json>;
          published: boolean;
          scenario: NonNullable<Json>;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id: string;
          lesson: NonNullable<Json>;
          published?: boolean;
          scenario: NonNullable<Json>;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          lesson?: NonNullable<Json>;
          published?: boolean;
          scenario?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      challenge_progress: {
        Row: {
          completed: boolean;
          completed_at: string;
          id: string;
          lesson_id: string;
          user_id: string;
        };
        Insert: {
          completed?: boolean;
          completed_at?: string;
          id?: string;
          lesson_id: string;
          user_id: string;
        };
        Update: {
          completed?: boolean;
          completed_at?: string;
          id?: string;
          lesson_id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      lesson_progress: {
        Row: {
          completed: boolean;
          completed_at: string;
          id: string;
          lesson_id: string;
          score: number;
          user_id: string;
        };
        Insert: {
          completed?: boolean;
          completed_at?: string;
          id?: string;
          lesson_id: string;
          score?: number;
          user_id: string;
        };
        Update: {
          completed?: boolean;
          completed_at?: string;
          id?: string;
          lesson_id?: string;
          score?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          age: number;
          avatar: string;
          created_at: string;
          id: string;
          interests: string[];
          last_active_date: string | null;
          name: string;
          onboarding_complete: boolean;
          points: number;
          streak: number;
          updated_at: string;
        };
        Insert: {
          age?: number;
          avatar?: string;
          created_at?: string;
          id: string;
          interests?: string[];
          last_active_date?: string | null;
          name?: string;
          onboarding_complete?: boolean;
          points?: number;
          streak?: number;
          updated_at?: string;
        };
        Update: {
          age?: number;
          avatar?: string;
          created_at?: string;
          id?: string;
          interests?: string[];
          last_active_date?: string | null;
          name?: string;
          onboarding_complete?: boolean;
          points?: number;
          streak?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_badges: {
        Row: {
          badge_id: string;
          earned_at: string;
          id: string;
          user_id: string;
        };
        Insert: {
          badge_id: string;
          earned_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          badge_id?: string;
          earned_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
