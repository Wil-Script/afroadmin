export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  api: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_accept_teacher_application: {
        Args: { p_id: string }
        Returns: Json
      }
      admin_activate_language: {
        Args: { p_language_id: string }
        Returns: Json
      }
      admin_attach_language_requests: {
        Args: { p_language_id: string; p_name: string }
        Returns: Json
      }
      admin_bulk_content: {
        Args: {
          p_action: string
          p_filter?: Json
          p_ids?: string[]
          p_kind: string
        }
        Returns: Json
      }
      admin_challenge_missing: {
        Args: { p_challenge_id: string }
        Returns: Json
      }
      admin_check_access: {
        Args: { p_mfa?: boolean; p_min_role?: string }
        Returns: Json
      }
      admin_confirm_payment: {
        Args: { p_transaction_id: string }
        Returns: Json
      }
      admin_content_missing: {
        Args: { p_id: string; p_kind: string }
        Returns: Json
      }
      admin_content_usage: {
        Args: { p_id: string; p_kind: string }
        Returns: Json
      }
      admin_find_profile: { Args: { p_public_code: string }; Returns: Json }
      admin_generate_word_exercises: {
        Args: { p_word_id: string }
        Returns: Json
      }
      admin_get_exercise: { Args: { p_exercise_id: string }; Returns: Json }
      admin_get_lesson: { Args: { p_lesson_id: string }; Returns: Json }
      admin_get_stats: { Args: never; Returns: Json }
      admin_get_stats_week: { Args: { p_week_start?: string }; Returns: Json }
      admin_get_tale: { Args: { p_tale_id: string }; Returns: Json }
      admin_get_user: { Args: { p_profile_id: string }; Returns: Json }
      admin_get_word: { Args: { p_word_id: string }; Returns: Json }
      admin_grant_subscription: {
        Args: { p_product_code: string; p_profile_id: string }
        Returns: Json
      }
      admin_invite_staff: {
        Args: { p_auth_user_id: string; p_full_name: string; p_role: string }
        Returns: Json
      }
      admin_language_request_list: {
        Args: {
          p_language_id?: string
          p_limit?: number
          p_name?: string
          p_offset?: number
        }
        Returns: Json
      }
      admin_language_requests_summary: { Args: never; Returns: Json }
      admin_lesson_missing: { Args: { p_lesson_id: string }; Returns: Json }
      admin_list_activity: {
        Args: {
          p_actor_staff_id?: string
          p_category?: string
          p_limit?: number
          p_offset?: number
        }
        Returns: Json
      }
      admin_list_content: {
        Args: {
          p_kind: string
          p_language_id?: string
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_sort?: string
          p_status?: string
        }
        Returns: Json
      }
      admin_list_payments: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_provider?: string
          p_status?: string
        }
        Returns: Json
      }
      admin_list_staff: {
        Args: { p_limit?: number; p_offset?: number; p_status?: string }
        Returns: Json
      }
      admin_list_subscriptions: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_profile_id?: string
          p_status?: string
        }
        Returns: Json
      }
      admin_list_teacher_applications: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_status?: Database["public"]["Enums"]["teacher_application_status"]
        }
        Returns: Json
      }
      admin_list_webhook_events: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_provider?: string
          p_state?: string
        }
        Returns: Json
      }
      admin_mark_language_requests_notified: {
        Args: { p_language_id: string }
        Returns: Json
      }
      admin_publish_word: { Args: { p_word_id: string }; Returns: Json }
      admin_refuse_teacher_application: {
        Args: { p_id: string; p_note: string }
        Returns: Json
      }
      admin_register_media: {
        Args: {
          p_access_level: string
          p_alt_text?: Json
          p_duration_ms?: number
          p_height?: number
          p_media_type: string
          p_mime_type: string
          p_size_bytes: number
          p_storage_key: string
          p_width?: number
        }
        Returns: Json
      }
      admin_replace_tale_paragraphs: {
        Args: { p_paragraphs: Json; p_tale_id: string }
        Returns: Json
      }
      admin_reset_staff_mfa: { Args: { p_staff_id: string }; Returns: Json }
      admin_review_teacher_application: {
        Args: { p_id: string }
        Returns: Json
      }
      admin_revoke_subscription: {
        Args: { p_subscription_id: string }
        Returns: Json
      }
      admin_search_users: {
        Args: { p_limit?: number; p_offset?: number; p_query: string }
        Returns: Json
      }
      admin_set_content_status: {
        Args: { p_id: string; p_kind: string; p_status: string }
        Returns: Json
      }
      admin_set_staff_role: {
        Args: { p_role: string; p_staff_id: string }
        Returns: Json
      }
      admin_set_staff_status: {
        Args: { p_staff_id: string; p_status: string }
        Returns: Json
      }
      admin_teacher_application_proof: { Args: { p_id: string }; Returns: Json }
      admin_teacher_contact_log: {
        Args: { p_limit?: number; p_offset?: number; p_teacher_id?: string }
        Returns: Json
      }
      admin_teacher_contacts_summary: { Args: never; Returns: Json }
      admin_word_phrases: { Args: { p_word_id: string }; Returns: Json }
      choose_mascot: {
        Args: { p_language_id: string; p_mascot_id: string }
        Returns: Json
      }
      complete_lesson: {
        Args: {
          p_attempt_id: string
          p_mistakes?: number
          p_passed_exercise_ids?: string[]
        }
        Returns: Json
      }
      complete_onboarding: {
        Args: {
          p_age_range_id?: number
          p_language_id: string
          p_mascot_id?: string
          p_motivations?: string[]
        }
        Returns: Json
      }
      enroll_language: { Args: { p_language_id: string }; Returns: Json }
      get_exercises: { Args: { p_attempt_id: string }; Returns: Json }
      get_language_stats: { Args: { p_language_id: string }; Returns: Json }
      get_leaderboard: {
        Args: { p_board?: string; p_language_id: string; p_limit?: number }
        Returns: Json
      }
      get_learner_status: { Args: never; Returns: Json }
      get_onboarding_content: { Args: never; Returns: Json }
      get_word_page: {
        Args: { p_lesson_id: string; p_word_id: string }
        Returns: Json
      }
      mascot_line: {
        Args: {
          p_event: Database["public"]["Enums"]["mascot_event"]
          p_mascot_id?: string
        }
        Returns: Json
      }
      media_access: {
        Args: { p_id: string; p_kind: string; p_media_ids?: string[] }
        Returns: Json
      }
      open_dictionary_word: { Args: { p_word_id: string }; Returns: Json }
      register_device: {
        Args: {
          p_app_version?: string
          p_platform: string
          p_push_token: string
        }
        Returns: Json
      }
      request_language: {
        Args: {
          p_contact?: string
          p_language_id?: string
          p_language_name?: string
          p_notify?: boolean
        }
        Returns: Json
      }
      search_dictionary: {
        Args: { p_language_id: string; p_limit?: number; p_query: string }
        Returns: Json
      }
      search_languages: {
        Args: { p_limit?: number; p_query?: string }
        Returns: Json
      }
      set_current_language: { Args: { p_language_id: string }; Returns: Json }
      set_motivations: { Args: { p_codes: string[] }; Returns: Json }
      staff_accept_invite: { Args: never; Returns: Json }
      start_challenge: { Args: { p_challenge_id: string }; Returns: Json }
      start_lesson: { Args: { p_lesson_id: string }; Returns: Json }
      submit_challenge: {
        Args: { p_attempt_id: string; p_passed_exercise_ids?: string[] }
        Returns: Json
      }
      suggest_requested_languages: {
        Args: { p_limit?: number; p_query: string }
        Returns: Json
      }
      teacher_contact: {
        Args: {
          p_channel: Database["public"]["Enums"]["teacher_contact_channel"]
          p_teacher_id: string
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
      age_ranges: {
        Row: {
          code: string
          id: number
          is_active: boolean
          label: Json
          max_age: number | null
          min_age: number
          position: number
        }
        Insert: {
          code: string
          id?: number
          is_active?: boolean
          label: Json
          max_age?: number | null
          min_age: number
          position: number
        }
        Update: {
          code?: string
          id?: number
          is_active?: boolean
          label?: Json
          max_age?: number | null
          min_age?: number
          position?: number
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "app_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      badges: {
        Row: {
          category: Database["public"]["Enums"]["badge_category"]
          code: string
          criteria_type: Database["public"]["Enums"]["badge_criteria"]
          description: Json
          id: string
          is_active: boolean
          is_language_scoped: boolean
          media_id: string
          name: Json
          threshold: number
        }
        Insert: {
          category: Database["public"]["Enums"]["badge_category"]
          code: string
          criteria_type: Database["public"]["Enums"]["badge_criteria"]
          description?: Json
          id?: string
          is_active?: boolean
          is_language_scoped?: boolean
          media_id: string
          name: Json
          threshold: number
        }
        Update: {
          category?: Database["public"]["Enums"]["badge_category"]
          code?: string
          criteria_type?: Database["public"]["Enums"]["badge_criteria"]
          description?: Json
          id?: string
          is_active?: boolean
          is_language_scoped?: boolean
          media_id?: string
          name?: Json
          threshold?: number
        }
        Relationships: [
          {
            foreignKeyName: "badges_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_attempts: {
        Row: {
          challenge_id: string
          exercise_ids: string[]
          expires_at: string
          id: string
          language_id: string
          profile_id: string
          score: number | null
          started_at: string
          submitted_at: string | null
        }
        Insert: {
          challenge_id: string
          exercise_ids: string[]
          expires_at: string
          id?: string
          language_id: string
          profile_id: string
          score?: number | null
          started_at?: string
          submitted_at?: string | null
        }
        Update: {
          challenge_id?: string
          exercise_ids?: string[]
          expires_at?: string
          id?: string
          language_id?: string
          profile_id?: string
          score?: number | null
          started_at?: string
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "challenge_attempts_challenge_fkey"
            columns: ["challenge_id", "language_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id", "language_id"]
          },
          {
            foreignKeyName: "challenge_attempts_enrolment_fkey"
            columns: ["profile_id", "language_id"]
            isOneToOne: false
            referencedRelation: "user_languages"
            referencedColumns: ["profile_id", "language_id"]
          },
        ]
      }
      challenges: {
        Row: {
          created_at: string
          difficulty_level_id: number | null
          id: string
          introduction: Json
          is_premium: boolean
          language_id: string
          position: number
          published_at: string | null
          question_count: number
          status: Database["public"]["Enums"]["content_status"]
          title: Json
          updated_at: string
          xp_total: number
        }
        Insert: {
          created_at?: string
          difficulty_level_id?: number | null
          id?: string
          introduction?: Json
          is_premium?: boolean
          language_id: string
          position: number
          published_at?: string | null
          question_count?: number
          status?: Database["public"]["Enums"]["content_status"]
          title?: Json
          updated_at?: string
          xp_total?: number
        }
        Update: {
          created_at?: string
          difficulty_level_id?: number | null
          id?: string
          introduction?: Json
          is_premium?: boolean
          language_id?: string
          position?: number
          published_at?: string | null
          question_count?: number
          status?: Database["public"]["Enums"]["content_status"]
          title?: Json
          updated_at?: string
          xp_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "challenges_difficulty_level_id_fkey"
            columns: ["difficulty_level_id"]
            isOneToOne: false
            referencedRelation: "difficulty_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenges_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
        ]
      }
      chapters: {
        Row: {
          created_at: string
          description: Json
          difficulty_level_id: number | null
          id: string
          language_id: string
          position: number
          published_at: string | null
          status: Database["public"]["Enums"]["content_status"]
          title: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: Json
          difficulty_level_id?: number | null
          id?: string
          language_id: string
          position: number
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: Json
          difficulty_level_id?: number | null
          id?: string
          language_id?: string
          position?: number
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapters_difficulty_level_id_fkey"
            columns: ["difficulty_level_id"]
            isOneToOne: false
            referencedRelation: "difficulty_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapters_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
        ]
      }
      countries: {
        Row: {
          code: string
          default_currency_code: string
          is_active: boolean
          name: Json
        }
        Insert: {
          code: string
          default_currency_code: string
          is_active?: boolean
          name: Json
        }
        Update: {
          code?: string
          default_currency_code?: string
          is_active?: boolean
          name?: Json
        }
        Relationships: [
          {
            foreignKeyName: "countries_default_currency_code_fkey"
            columns: ["default_currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
        ]
      }
      currencies: {
        Row: {
          code: string
          decimals: number
          name: Json
          symbol: string
        }
        Insert: {
          code: string
          decimals: number
          name: Json
          symbol: string
        }
        Update: {
          code?: string
          decimals?: number
          name?: Json
          symbol?: string
        }
        Relationships: []
      }
      dictionary_word_views: {
        Row: {
          created_at: string
          profile_id: string
          viewed_on: string
          word_id: string
        }
        Insert: {
          created_at?: string
          profile_id: string
          viewed_on: string
          word_id: string
        }
        Update: {
          created_at?: string
          profile_id?: string
          viewed_on?: string
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dictionary_word_views_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dictionary_word_views_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      difficulty_levels: {
        Row: {
          code: string
          id: number
          name: Json
          rank: number
        }
        Insert: {
          code: string
          id?: number
          name: Json
          rank: number
        }
        Update: {
          code?: string
          id?: number
          name?: Json
          rank?: number
        }
        Relationships: []
      }
      exercise_options: {
        Row: {
          exercise_id: string
          id: string
          is_correct: boolean
          label: Json | null
          position: number
          word_id: string | null
        }
        Insert: {
          exercise_id: string
          id?: string
          is_correct?: boolean
          label?: Json | null
          position: number
          word_id?: string | null
        }
        Update: {
          exercise_id?: string
          id?: string
          is_correct?: boolean
          label?: Json | null
          position?: number
          word_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercise_options_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_options_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_type_xp: {
        Row: {
          default_prompt: Json
          exercise_type: Database["public"]["Enums"]["exercise_type"]
          updated_at: string
          updated_by: string | null
          xp: number
        }
        Insert: {
          default_prompt: Json
          exercise_type: Database["public"]["Enums"]["exercise_type"]
          updated_at?: string
          updated_by?: string | null
          xp: number
        }
        Update: {
          default_prompt?: Json
          exercise_type?: Database["public"]["Enums"]["exercise_type"]
          updated_at?: string
          updated_by?: string | null
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "exercise_type_xp_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_words: {
        Row: {
          exercise_id: string
          position: number
          word_id: string
        }
        Insert: {
          exercise_id: string
          position: number
          word_id: string
        }
        Update: {
          exercise_id?: string
          position?: number
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_words_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_words_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          challenge_id: string | null
          created_at: string
          exercise_type: Database["public"]["Enums"]["exercise_type"]
          expected_answer: boolean | null
          explanation: Json
          id: string
          lesson_id: string | null
          mcq_direction: Database["public"]["Enums"]["mcq_direction"] | null
          position: number
          prompt: Json
          story: Json
          updated_at: string
          word_id: string | null
        }
        Insert: {
          challenge_id?: string | null
          created_at?: string
          exercise_type: Database["public"]["Enums"]["exercise_type"]
          expected_answer?: boolean | null
          explanation?: Json
          id?: string
          lesson_id?: string | null
          mcq_direction?: Database["public"]["Enums"]["mcq_direction"] | null
          position: number
          prompt?: Json
          story?: Json
          updated_at?: string
          word_id?: string | null
        }
        Update: {
          challenge_id?: string | null
          created_at?: string
          exercise_type?: Database["public"]["Enums"]["exercise_type"]
          expected_answer?: boolean | null
          explanation?: Json
          id?: string
          lesson_id?: string | null
          mcq_direction?: Database["public"]["Enums"]["mcq_direction"] | null
          position?: number
          prompt?: Json
          story?: Json
          updated_at?: string
          word_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercises_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercises_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercises_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      faq_items: {
        Row: {
          answer: Json
          category: Database["public"]["Enums"]["faq_category"]
          created_at: string
          id: string
          position: number
          question: Json
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
        }
        Insert: {
          answer?: Json
          category: Database["public"]["Enums"]["faq_category"]
          created_at?: string
          id?: string
          position: number
          question?: Json
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
        }
        Update: {
          answer?: Json
          category?: Database["public"]["Enums"]["faq_category"]
          created_at?: string
          id?: string
          position?: number
          question?: Json
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
        }
        Relationships: []
      }
      language_countries: {
        Row: {
          country_code: string
          language_id: string
          position: number
        }
        Insert: {
          country_code: string
          language_id: string
          position: number
        }
        Update: {
          country_code?: string
          language_id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "language_countries_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "language_countries_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
        ]
      }
      language_facts: {
        Row: {
          body: Json
          created_at: string
          id: string
          image_media_id: string | null
          language_id: string
          position: number
          status: Database["public"]["Enums"]["content_status"]
        }
        Insert: {
          body?: Json
          created_at?: string
          id?: string
          image_media_id?: string | null
          language_id: string
          position: number
          status?: Database["public"]["Enums"]["content_status"]
        }
        Update: {
          body?: Json
          created_at?: string
          id?: string
          image_media_id?: string | null
          language_id?: string
          position?: number
          status?: Database["public"]["Enums"]["content_status"]
        }
        Relationships: [
          {
            foreignKeyName: "language_facts_image_media_id_fkey"
            columns: ["image_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "language_facts_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
        ]
      }
      language_history_sections: {
        Row: {
          body: Json
          created_at: string
          id: string
          image_media_id: string | null
          language_id: string
          position: number
          status: Database["public"]["Enums"]["content_status"]
          title: Json
          updated_at: string
        }
        Insert: {
          body?: Json
          created_at?: string
          id?: string
          image_media_id?: string | null
          language_id: string
          position: number
          status?: Database["public"]["Enums"]["content_status"]
          title?: Json
          updated_at?: string
        }
        Update: {
          body?: Json
          created_at?: string
          id?: string
          image_media_id?: string | null
          language_id?: string
          position?: number
          status?: Database["public"]["Enums"]["content_status"]
          title?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "language_history_sections_image_media_id_fkey"
            columns: ["image_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "language_history_sections_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
        ]
      }
      language_requests: {
        Row: {
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          id: string
          language_id: string | null
          language_name: string | null
          notified_at: string | null
          notify: boolean
          profile_id: string | null
          source: string
        }
        Insert: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          language_id?: string | null
          language_name?: string | null
          notified_at?: string | null
          notify?: boolean
          profile_id?: string | null
          source?: string
        }
        Update: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          language_id?: string | null
          language_name?: string | null
          notified_at?: string | null
          notify?: boolean
          profile_id?: string | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "language_requests_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "language_requests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      language_showcase_words: {
        Row: {
          language_id: string
          position: number
          word_id: string
        }
        Insert: {
          language_id: string
          position: number
          word_id: string
        }
        Update: {
          language_id?: string
          position?: number
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "language_showcase_words_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "language_showcase_words_word_fkey"
            columns: ["word_id", "language_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id", "language_id"]
          },
        ]
      }
      languages: {
        Row: {
          created_at: string
          discovery_audio_media_id: string | null
          id: string
          is_imminent: boolean
          iso_639_3: string | null
          local_name: string
          name: Json
          speakers_max: number | null
          speakers_min: number | null
          status: Database["public"]["Enums"]["language_status"]
          summary: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          discovery_audio_media_id?: string | null
          id?: string
          is_imminent?: boolean
          iso_639_3?: string | null
          local_name: string
          name?: Json
          speakers_max?: number | null
          speakers_min?: number | null
          status?: Database["public"]["Enums"]["language_status"]
          summary?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          discovery_audio_media_id?: string | null
          id?: string
          is_imminent?: boolean
          iso_639_3?: string | null
          local_name?: string
          name?: Json
          speakers_max?: number | null
          speakers_min?: number | null
          status?: Database["public"]["Enums"]["language_status"]
          summary?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "languages_discovery_audio_media_id_fkey"
            columns: ["discovery_audio_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_attempts: {
        Row: {
          completed_at: string | null
          expires_at: string
          id: string
          lesson_id: string
          mistakes_count: number
          profile_id: string
          started_at: string
          validated_exercise_ids: string[]
          xp_earned: number
        }
        Insert: {
          completed_at?: string | null
          expires_at: string
          id?: string
          lesson_id: string
          mistakes_count?: number
          profile_id: string
          started_at?: string
          validated_exercise_ids?: string[]
          xp_earned?: number
        }
        Update: {
          completed_at?: string | null
          expires_at?: string
          id?: string
          lesson_id?: string
          mistakes_count?: number
          profile_id?: string
          started_at?: string
          validated_exercise_ids?: string[]
          xp_earned?: number
        }
        Relationships: [
          {
            foreignKeyName: "lesson_attempts_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_attempts_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_words: {
        Row: {
          id: string
          lesson_id: string
          position: number
          word_id: string
        }
        Insert: {
          id?: string
          lesson_id: string
          position: number
          word_id: string
        }
        Update: {
          id?: string
          lesson_id?: string
          position?: number
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_words_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_words_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          chapter_id: string
          created_at: string
          id: string
          introduction: Json
          position: number
          published_at: string | null
          status: Database["public"]["Enums"]["content_status"]
          title: Json
          updated_at: string
        }
        Insert: {
          chapter_id: string
          created_at?: string
          id?: string
          introduction?: Json
          position: number
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title?: Json
          updated_at?: string
        }
        Update: {
          chapter_id?: string
          created_at?: string
          id?: string
          introduction?: Json
          position?: number
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lessons_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      locales: {
        Row: {
          code: string
          is_active: boolean
          name: Json
        }
        Insert: {
          code: string
          is_active?: boolean
          name: Json
        }
        Update: {
          code?: string
          is_active?: boolean
          name?: Json
        }
        Relationships: []
      }
      mascot_emotional_states: {
        Row: {
          id: string
          mascot_id: string
          media_id: string
          state: Database["public"]["Enums"]["mascot_state"]
        }
        Insert: {
          id?: string
          mascot_id: string
          media_id: string
          state: Database["public"]["Enums"]["mascot_state"]
        }
        Update: {
          id?: string
          mascot_id?: string
          media_id?: string
          state?: Database["public"]["Enums"]["mascot_state"]
        }
        Relationships: [
          {
            foreignKeyName: "mascot_emotional_states_mascot_id_fkey"
            columns: ["mascot_id"]
            isOneToOne: false
            referencedRelation: "mascots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mascot_emotional_states_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      mascot_messages: {
        Row: {
          event: Database["public"]["Enums"]["mascot_event"]
          id: string
          is_active: boolean
          mascot_id: string | null
          pose: Database["public"]["Enums"]["mascot_pose"]
          text: Json
        }
        Insert: {
          event: Database["public"]["Enums"]["mascot_event"]
          id?: string
          is_active?: boolean
          mascot_id?: string | null
          pose: Database["public"]["Enums"]["mascot_pose"]
          text: Json
        }
        Update: {
          event?: Database["public"]["Enums"]["mascot_event"]
          id?: string
          is_active?: boolean
          mascot_id?: string | null
          pose?: Database["public"]["Enums"]["mascot_pose"]
          text?: Json
        }
        Relationships: [
          {
            foreignKeyName: "mascot_messages_mascot_id_fkey"
            columns: ["mascot_id"]
            isOneToOne: false
            referencedRelation: "mascots"
            referencedColumns: ["id"]
          },
        ]
      }
      mascots: {
        Row: {
          created_at: string
          default_media_id: string
          description: Json
          id: string
          is_active: boolean
          is_default: boolean
          name: Json
          pattern_media_id: string | null
          personality: Json
          position: number
          species: Json
          theme_color: string
          title: Json
          unlock_type: Database["public"]["Enums"]["mascot_unlock_type"]
          updated_at: string
          xp_cost: number | null
        }
        Insert: {
          created_at?: string
          default_media_id: string
          description?: Json
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: Json
          pattern_media_id?: string | null
          personality?: Json
          position: number
          species?: Json
          theme_color?: string
          title?: Json
          unlock_type?: Database["public"]["Enums"]["mascot_unlock_type"]
          updated_at?: string
          xp_cost?: number | null
        }
        Update: {
          created_at?: string
          default_media_id?: string
          description?: Json
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: Json
          pattern_media_id?: string | null
          personality?: Json
          position?: number
          species?: Json
          theme_color?: string
          title?: Json
          unlock_type?: Database["public"]["Enums"]["mascot_unlock_type"]
          updated_at?: string
          xp_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mascots_default_media_id_fkey"
            columns: ["default_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mascots_pattern_media_id_fkey"
            columns: ["pattern_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          access_level: Database["public"]["Enums"]["access_level"]
          alt_text: Json | null
          created_at: string
          duration_ms: number | null
          height: number | null
          id: string
          media_type: Database["public"]["Enums"]["media_type"]
          mime_type: string
          size_bytes: number
          storage_key: string
          uploaded_by: string | null
          width: number | null
        }
        Insert: {
          access_level: Database["public"]["Enums"]["access_level"]
          alt_text?: Json | null
          created_at?: string
          duration_ms?: number | null
          height?: number | null
          id?: string
          media_type: Database["public"]["Enums"]["media_type"]
          mime_type: string
          size_bytes: number
          storage_key: string
          uploaded_by?: string | null
          width?: number | null
        }
        Update: {
          access_level?: Database["public"]["Enums"]["access_level"]
          alt_text?: Json | null
          created_at?: string
          duration_ms?: number | null
          height?: number | null
          id?: string
          media_type?: Database["public"]["Enums"]["media_type"]
          mime_type?: string
          size_bytes?: number
          storage_key?: string
          uploaded_by?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      motivations: {
        Row: {
          code: string
          description: Json
          id: number
          is_active: boolean
          label: Json
          position: number
        }
        Insert: {
          code: string
          description: Json
          id?: never
          is_active?: boolean
          label: Json
          position: number
        }
        Update: {
          code?: string
          description?: Json
          id?: never
          is_active?: boolean
          label?: Json
          position?: number
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: Json
          created_at: string
          data: Json
          id: string
          kind: Database["public"]["Enums"]["notification_kind"]
          profile_id: string
          read_at: string | null
          title: Json
        }
        Insert: {
          body: Json
          created_at?: string
          data?: Json
          id?: string
          kind: Database["public"]["Enums"]["notification_kind"]
          profile_id: string
          read_at?: string | null
          title: Json
        }
        Update: {
          body?: Json
          created_at?: string
          data?: Json
          id?: string
          kind?: Database["public"]["Enums"]["notification_kind"]
          profile_id?: string
          read_at?: string | null
          title?: Json
        }
        Relationships: [
          {
            foreignKeyName: "notifications_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_method_countries: {
        Row: {
          country_code: string
          method_id: string
        }
        Insert: {
          country_code: string
          method_id: string
        }
        Update: {
          country_code?: string
          method_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_method_countries_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "payment_method_countries_method_id_fkey"
            columns: ["method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          code: string
          id: string
          is_active: boolean
          kind: Database["public"]["Enums"]["payment_method_kind"]
          logo_media_id: string | null
          name: Json
        }
        Insert: {
          code: string
          id?: string
          is_active?: boolean
          kind: Database["public"]["Enums"]["payment_method_kind"]
          logo_media_id?: string | null
          name: Json
        }
        Update: {
          code?: string
          id?: string
          is_active?: boolean
          kind?: Database["public"]["Enums"]["payment_method_kind"]
          logo_media_id?: string | null
          name?: Json
        }
        Relationships: [
          {
            foreignKeyName: "payment_methods_logo_media_id_fkey"
            columns: ["logo_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transactions: {
        Row: {
          amount_minor: number
          channel: Database["public"]["Enums"]["price_channel"]
          confirmed_by: string | null
          created_at: string
          currency_code: string
          external_ref: string | null
          failure_reason: string | null
          id: string
          paid_at: string | null
          payer_msisdn: string | null
          payment_method_id: string | null
          product_id: string
          profile_id: string
          provider: Database["public"]["Enums"]["payment_provider"]
          status: Database["public"]["Enums"]["payment_status"]
          subscription_id: string | null
          updated_at: string
        }
        Insert: {
          amount_minor: number
          channel: Database["public"]["Enums"]["price_channel"]
          confirmed_by?: string | null
          created_at?: string
          currency_code: string
          external_ref?: string | null
          failure_reason?: string | null
          id?: string
          paid_at?: string | null
          payer_msisdn?: string | null
          payment_method_id?: string | null
          product_id: string
          profile_id: string
          provider: Database["public"]["Enums"]["payment_provider"]
          status?: Database["public"]["Enums"]["payment_status"]
          subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_minor?: number
          channel?: Database["public"]["Enums"]["price_channel"]
          confirmed_by?: string | null
          created_at?: string
          currency_code?: string
          external_ref?: string | null
          failure_reason?: string | null
          id?: string
          paid_at?: string | null
          payer_msisdn?: string | null
          payment_method_id?: string | null
          product_id?: string
          profile_id?: string
          provider?: Database["public"]["Enums"]["payment_provider"]
          status?: Database["public"]["Enums"]["payment_status"]
          subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_confirmed_by_fkey"
            columns: ["confirmed_by"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_currency_code_fkey"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "payment_transactions_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      phrase_themes: {
        Row: {
          phrase_id: string
          theme_id: string
        }
        Insert: {
          phrase_id: string
          theme_id: string
        }
        Update: {
          phrase_id?: string
          theme_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "phrase_themes_phrase_id_fkey"
            columns: ["phrase_id"]
            isOneToOne: false
            referencedRelation: "phrases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phrase_themes_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "themes"
            referencedColumns: ["id"]
          },
        ]
      }
      phrase_translations: {
        Row: {
          id: string
          locale_code: string
          phrase_id: string
          translation: string
        }
        Insert: {
          id?: string
          locale_code: string
          phrase_id: string
          translation: string
        }
        Update: {
          id?: string
          locale_code?: string
          phrase_id?: string
          translation?: string
        }
        Relationships: [
          {
            foreignKeyName: "phrase_translations_locale_code_fkey"
            columns: ["locale_code"]
            isOneToOne: false
            referencedRelation: "locales"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "phrase_translations_phrase_id_fkey"
            columns: ["phrase_id"]
            isOneToOne: false
            referencedRelation: "phrases"
            referencedColumns: ["id"]
          },
        ]
      }
      phrase_words: {
        Row: {
          phrase_id: string
          surface_form: string
          word_id: string
        }
        Insert: {
          phrase_id: string
          surface_form: string
          word_id: string
        }
        Update: {
          phrase_id?: string
          surface_form?: string
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "phrase_words_phrase_id_fkey"
            columns: ["phrase_id"]
            isOneToOne: false
            referencedRelation: "phrases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phrase_words_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      phrases: {
        Row: {
          audio_media_id: string | null
          created_at: string
          id: string
          language_id: string
          normalized_text: string | null
          pitch_curve: Json | null
          status: Database["public"]["Enums"]["content_status"]
          text: string
          transcription: string | null
          updated_at: string
        }
        Insert: {
          audio_media_id?: string | null
          created_at?: string
          id?: string
          language_id: string
          normalized_text?: string | null
          pitch_curve?: Json | null
          status?: Database["public"]["Enums"]["content_status"]
          text: string
          transcription?: string | null
          updated_at?: string
        }
        Update: {
          audio_media_id?: string | null
          created_at?: string
          id?: string
          language_id?: string
          normalized_text?: string | null
          pitch_curve?: Json | null
          status?: Database["public"]["Enums"]["content_status"]
          text?: string
          transcription?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "phrases_audio_media_id_fkey"
            columns: ["audio_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phrases_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
        ]
      }
      product_prices: {
        Row: {
          amount_minor: number
          channel: Database["public"]["Enums"]["price_channel"]
          currency_code: string
          id: string
          is_active: boolean
          list_amount_minor: number | null
          product_id: string
          store_product_id: string | null
        }
        Insert: {
          amount_minor: number
          channel: Database["public"]["Enums"]["price_channel"]
          currency_code: string
          id?: string
          is_active?: boolean
          list_amount_minor?: number | null
          product_id: string
          store_product_id?: string | null
        }
        Update: {
          amount_minor?: number
          channel?: Database["public"]["Enums"]["price_channel"]
          currency_code?: string
          id?: string
          is_active?: boolean
          list_amount_minor?: number | null
          product_id?: string
          store_product_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_prices_currency_code_fkey"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "product_prices_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          code: string
          created_at: string
          description: Json
          duration_months: number | null
          id: string
          is_active: boolean
          kind: string
          mascot_id: string | null
          name: Json
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: Json
          duration_months?: number | null
          id?: string
          is_active?: boolean
          kind?: string
          mascot_id?: string | null
          name: Json
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: Json
          duration_months?: number | null
          id?: string
          is_active?: boolean
          kind?: string
          mascot_id?: string | null
          name?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_mascot_id_fkey"
            columns: ["mascot_id"]
            isOneToOne: false
            referencedRelation: "mascots"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_motivations: {
        Row: {
          created_at: string
          motivation_id: number
          profile_id: string
        }
        Insert: {
          created_at?: string
          motivation_id: number
          profile_id: string
        }
        Update: {
          created_at?: string
          motivation_id?: number
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_motivations_motivation_id_fkey"
            columns: ["motivation_id"]
            isOneToOne: false
            referencedRelation: "motivations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_motivations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age_range_id: number | null
          anonymized_at: string | null
          auth_user_id: string | null
          country_code: string | null
          created_at: string
          current_streak: number
          display_name: string | null
          energy: number
          energy_reset_at: string | null
          first_name: string | null
          id: string
          last_activity_date: string | null
          last_name: string | null
          locale_code: string
          longest_streak: number
          marketing_email_opt_in: boolean
          phone: string | null
          public_code: string
          timezone: string
          updated_at: string
        }
        Insert: {
          age_range_id?: number | null
          anonymized_at?: string | null
          auth_user_id?: string | null
          country_code?: string | null
          created_at?: string
          current_streak?: number
          display_name?: string | null
          energy?: number
          energy_reset_at?: string | null
          first_name?: string | null
          id?: string
          last_activity_date?: string | null
          last_name?: string | null
          locale_code?: string
          longest_streak?: number
          marketing_email_opt_in?: boolean
          phone?: string | null
          public_code: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          age_range_id?: number | null
          anonymized_at?: string | null
          auth_user_id?: string | null
          country_code?: string | null
          created_at?: string
          current_streak?: number
          display_name?: string | null
          energy?: number
          energy_reset_at?: string | null
          first_name?: string | null
          id?: string
          last_activity_date?: string | null
          last_name?: string | null
          locale_code?: string
          longest_streak?: number
          marketing_email_opt_in?: boolean
          phone?: string | null
          public_code?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_age_range_id_fkey"
            columns: ["age_range_id"]
            isOneToOne: false
            referencedRelation: "age_ranges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "profiles_locale_code_fkey"
            columns: ["locale_code"]
            isOneToOne: false
            referencedRelation: "locales"
            referencedColumns: ["code"]
          },
        ]
      }
      proverbs: {
        Row: {
          audio_media_id: string | null
          created_at: string
          id: string
          interpretation: Json
          is_premium: boolean
          language_id: string
          published_at: string | null
          status: Database["public"]["Enums"]["content_status"]
          text: string
          translation: Json
          updated_at: string
        }
        Insert: {
          audio_media_id?: string | null
          created_at?: string
          id?: string
          interpretation?: Json
          is_premium?: boolean
          language_id: string
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          text: string
          translation?: Json
          updated_at?: string
        }
        Update: {
          audio_media_id?: string | null
          created_at?: string
          id?: string
          interpretation?: Json
          is_premium?: boolean
          language_id?: string
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          text?: string
          translation?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proverbs_audio_media_id_fkey"
            columns: ["audio_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proverbs_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_members: {
        Row: {
          auth_user_id: string
          created_at: string
          deactivated_at: string | null
          full_name: string
          id: string
          invited_at: string
          invited_by: string | null
          role: Database["public"]["Enums"]["staff_role"]
          status: Database["public"]["Enums"]["staff_status"]
          updated_at: string
        }
        Insert: {
          auth_user_id: string
          created_at?: string
          deactivated_at?: string | null
          full_name: string
          id?: string
          invited_at?: string
          invited_by?: string | null
          role: Database["public"]["Enums"]["staff_role"]
          status?: Database["public"]["Enums"]["staff_status"]
          updated_at?: string
        }
        Update: {
          auth_user_id?: string
          created_at?: string
          deactivated_at?: string | null
          full_name?: string
          id?: string
          invited_at?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["staff_role"]
          status?: Database["public"]["Enums"]["staff_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_members_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          auto_renew: boolean
          cancelled_at: string | null
          created_at: string
          current_period_end: string
          current_period_start: string
          external_subscription_id: string | null
          granted_by: string | null
          id: string
          product_id: string
          profile_id: string
          provider: Database["public"]["Enums"]["payment_provider"]
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
        }
        Insert: {
          auto_renew?: boolean
          cancelled_at?: string | null
          created_at?: string
          current_period_end: string
          current_period_start: string
          external_subscription_id?: string | null
          granted_by?: string | null
          id?: string
          product_id: string
          profile_id: string
          provider: Database["public"]["Enums"]["payment_provider"]
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Update: {
          auto_renew?: boolean
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string
          current_period_start?: string
          external_subscription_id?: string | null
          granted_by?: string | null
          id?: string
          product_id?: string
          profile_id?: string
          provider?: Database["public"]["Enums"]["payment_provider"]
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tale_categories: {
        Row: {
          id: string
          name: Json
        }
        Insert: {
          id?: string
          name: Json
        }
        Update: {
          id?: string
          name?: Json
        }
        Relationships: []
      }
      tale_paragraphs: {
        Row: {
          id: string
          position: number
          tale_id: string
          text: string
          translation: Json
        }
        Insert: {
          id?: string
          position: number
          tale_id: string
          text: string
          translation?: Json
        }
        Update: {
          id?: string
          position?: number
          tale_id?: string
          text?: string
          translation?: Json
        }
        Relationships: [
          {
            foreignKeyName: "tale_paragraphs_tale_id_fkey"
            columns: ["tale_id"]
            isOneToOne: false
            referencedRelation: "tales"
            referencedColumns: ["id"]
          },
        ]
      }
      tales: {
        Row: {
          audio_media_id: string | null
          category_id: string | null
          cover_media_id: string | null
          created_at: string
          id: string
          is_premium: boolean
          language_id: string
          published_at: string | null
          status: Database["public"]["Enums"]["content_status"]
          summary: Json
          title: string
          title_translation: Json
          updated_at: string
        }
        Insert: {
          audio_media_id?: string | null
          category_id?: string | null
          cover_media_id?: string | null
          created_at?: string
          id?: string
          is_premium?: boolean
          language_id: string
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          summary?: Json
          title: string
          title_translation?: Json
          updated_at?: string
        }
        Update: {
          audio_media_id?: string | null
          category_id?: string | null
          cover_media_id?: string | null
          created_at?: string
          id?: string
          is_premium?: boolean
          language_id?: string
          published_at?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          summary?: Json
          title?: string
          title_translation?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tales_audio_media_id_fkey"
            columns: ["audio_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tales_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "tale_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tales_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tales_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_applications: {
        Row: {
          bio: Json
          city: string | null
          consent_display_contacts: boolean
          country_code: string | null
          created_at: string
          credentials: Json
          diploma_institution: string | null
          diploma_title: string | null
          diploma_year: number | null
          email: string
          full_name: string
          handled_at: string | null
          handled_by: string | null
          id: string
          instruction_locales: Json
          languages: Json
          lesson_mode: Json
          profile_type: Database["public"]["Enums"]["teacher_profile_type"]
          proof_mime_type: string | null
          proof_size_bytes: number | null
          proof_storage_key: string | null
          rates: Json
          refusal_note: string | null
          status: Database["public"]["Enums"]["teacher_application_status"]
          teacher_id: string | null
          teaching_mode: Database["public"]["Enums"]["teaching_mode"]
          teaching_topics: Json
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          bio?: Json
          city?: string | null
          consent_display_contacts: boolean
          country_code?: string | null
          created_at?: string
          credentials?: Json
          diploma_institution?: string | null
          diploma_title?: string | null
          diploma_year?: number | null
          email: string
          full_name: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          instruction_locales?: Json
          languages?: Json
          lesson_mode?: Json
          profile_type: Database["public"]["Enums"]["teacher_profile_type"]
          proof_mime_type?: string | null
          proof_size_bytes?: number | null
          proof_storage_key?: string | null
          rates?: Json
          refusal_note?: string | null
          status?: Database["public"]["Enums"]["teacher_application_status"]
          teacher_id?: string | null
          teaching_mode?: Database["public"]["Enums"]["teaching_mode"]
          teaching_topics?: Json
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          bio?: Json
          city?: string | null
          consent_display_contacts?: boolean
          country_code?: string | null
          created_at?: string
          credentials?: Json
          diploma_institution?: string | null
          diploma_title?: string | null
          diploma_year?: number | null
          email?: string
          full_name?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          instruction_locales?: Json
          languages?: Json
          lesson_mode?: Json
          profile_type?: Database["public"]["Enums"]["teacher_profile_type"]
          proof_mime_type?: string | null
          proof_size_bytes?: number | null
          proof_storage_key?: string | null
          rates?: Json
          refusal_note?: string | null
          status?: Database["public"]["Enums"]["teacher_application_status"]
          teacher_id?: string | null
          teaching_mode?: Database["public"]["Enums"]["teaching_mode"]
          teaching_topics?: Json
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teacher_applications_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "teacher_applications_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_applications_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_contacts: {
        Row: {
          email: string | null
          phone: string | null
          teacher_id: string
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          email?: string | null
          phone?: string | null
          teacher_id: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          email?: string | null
          phone?: string | null
          teacher_id?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teacher_contacts_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: true
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_instruction_locales: {
        Row: {
          locale_code: string
          proficiency: Database["public"]["Enums"]["language_proficiency"]
          teacher_id: string
        }
        Insert: {
          locale_code: string
          proficiency: Database["public"]["Enums"]["language_proficiency"]
          teacher_id: string
        }
        Update: {
          locale_code?: string
          proficiency?: Database["public"]["Enums"]["language_proficiency"]
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_instruction_locales_locale_code_fkey"
            columns: ["locale_code"]
            isOneToOne: false
            referencedRelation: "locales"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "teacher_instruction_locales_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_languages: {
        Row: {
          language_id: string
          proficiency: Database["public"]["Enums"]["language_proficiency"]
          teacher_id: string
        }
        Insert: {
          language_id: string
          proficiency?: Database["public"]["Enums"]["language_proficiency"]
          teacher_id: string
        }
        Update: {
          language_id?: string
          proficiency?: Database["public"]["Enums"]["language_proficiency"]
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_languages_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_languages_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_rates: {
        Row: {
          currency_code: string
          hours_per_week: number
          id: string
          monthly_price_minor: number
          teacher_id: string
        }
        Insert: {
          currency_code: string
          hours_per_week: number
          id?: string
          monthly_price_minor: number
          teacher_id: string
        }
        Update: {
          currency_code?: string
          hours_per_week?: number
          id?: string
          monthly_price_minor?: number
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_rates_currency_code_fkey"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "teacher_rates_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_referrals: {
        Row: {
          channel: Database["public"]["Enums"]["teacher_contact_channel"]
          created_at: string
          id: string
          profile_id: string
          teacher_id: string
        }
        Insert: {
          channel: Database["public"]["Enums"]["teacher_contact_channel"]
          created_at?: string
          id?: string
          profile_id: string
          teacher_id: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["teacher_contact_channel"]
          created_at?: string
          id?: string
          profile_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_referrals_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_referrals_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teachers: {
        Row: {
          auth_user_id: string | null
          bio: Json
          city: string | null
          country_code: string | null
          created_at: string
          credentials: Json
          full_name: string
          id: string
          lesson_mode: Json
          photo_media_id: string | null
          profile_type: Database["public"]["Enums"]["teacher_profile_type"]
          status: Database["public"]["Enums"]["teacher_status"]
          teaching_mode: Database["public"]["Enums"]["teaching_mode"]
          teaching_topics: Json
          updated_at: string
        }
        Insert: {
          auth_user_id?: string | null
          bio?: Json
          city?: string | null
          country_code?: string | null
          created_at?: string
          credentials?: Json
          full_name: string
          id?: string
          lesson_mode?: Json
          photo_media_id?: string | null
          profile_type: Database["public"]["Enums"]["teacher_profile_type"]
          status?: Database["public"]["Enums"]["teacher_status"]
          teaching_mode?: Database["public"]["Enums"]["teaching_mode"]
          teaching_topics?: Json
          updated_at?: string
        }
        Update: {
          auth_user_id?: string | null
          bio?: Json
          city?: string | null
          country_code?: string | null
          created_at?: string
          credentials?: Json
          full_name?: string
          id?: string
          lesson_mode?: Json
          photo_media_id?: string | null
          profile_type?: Database["public"]["Enums"]["teacher_profile_type"]
          status?: Database["public"]["Enums"]["teacher_status"]
          teaching_mode?: Database["public"]["Enums"]["teaching_mode"]
          teaching_topics?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teachers_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "teachers_photo_media_id_fkey"
            columns: ["photo_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      themes: {
        Row: {
          created_at: string
          description: Json
          id: string
          is_premium: boolean
          name: Json
        }
        Insert: {
          created_at?: string
          description?: Json
          id?: string
          is_premium?: boolean
          name: Json
        }
        Update: {
          created_at?: string
          description?: Json
          id?: string
          is_premium?: boolean
          name?: Json
        }
        Relationships: []
      }
      user_activity_days: {
        Row: {
          activity_date: string
          lessons_completed: number
          profile_id: string
          xp_earned: number
        }
        Insert: {
          activity_date: string
          lessons_completed?: number
          profile_id: string
          xp_earned?: number
        }
        Update: {
          activity_date?: string
          lessons_completed?: number
          profile_id?: string
          xp_earned?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_activity_days_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_badges: {
        Row: {
          awarded_at: string
          badge_id: string
          id: string
          language_id: string | null
          profile_id: string
        }
        Insert: {
          awarded_at?: string
          badge_id: string
          id?: string
          language_id?: string | null
          profile_id: string
        }
        Update: {
          awarded_at?: string
          badge_id?: string
          id?: string
          language_id?: string | null
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_badges_enrolment_fkey"
            columns: ["profile_id", "language_id"]
            isOneToOne: false
            referencedRelation: "user_languages"
            referencedColumns: ["profile_id", "language_id"]
          },
          {
            foreignKeyName: "user_badges_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_challenge_progress: {
        Row: {
          best_score: number
          challenge_id: string
          language_id: string
          last_played_at: string
          profile_id: string
        }
        Insert: {
          best_score: number
          challenge_id: string
          language_id: string
          last_played_at?: string
          profile_id: string
        }
        Update: {
          best_score?: number
          challenge_id?: string
          language_id?: string
          last_played_at?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_challenge_progress_challenge_fkey"
            columns: ["challenge_id", "language_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id", "language_id"]
          },
          {
            foreignKeyName: "user_challenge_progress_enrolment_fkey"
            columns: ["profile_id", "language_id"]
            isOneToOne: false
            referencedRelation: "user_languages"
            referencedColumns: ["profile_id", "language_id"]
          },
        ]
      }
      user_devices: {
        Row: {
          app_version: string | null
          created_at: string
          id: string
          last_seen_at: string
          platform: Database["public"]["Enums"]["device_platform"]
          profile_id: string
          push_token: string | null
        }
        Insert: {
          app_version?: string | null
          created_at?: string
          id?: string
          last_seen_at?: string
          platform: Database["public"]["Enums"]["device_platform"]
          profile_id: string
          push_token?: string | null
        }
        Update: {
          app_version?: string | null
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: Database["public"]["Enums"]["device_platform"]
          profile_id?: string
          push_token?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_devices_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_languages: {
        Row: {
          is_current: boolean
          language_id: string
          last_activity_at: string | null
          mascot_id: string | null
          profile_id: string
          started_at: string
          total_xp: number
        }
        Insert: {
          is_current?: boolean
          language_id: string
          last_activity_at?: string | null
          mascot_id?: string | null
          profile_id: string
          started_at?: string
          total_xp?: number
        }
        Update: {
          is_current?: boolean
          language_id?: string
          last_activity_at?: string | null
          mascot_id?: string | null
          profile_id?: string
          started_at?: string
          total_xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_languages_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_languages_mascot_fkey"
            columns: ["profile_id", "mascot_id"]
            isOneToOne: false
            referencedRelation: "user_mascots"
            referencedColumns: ["profile_id", "mascot_id"]
          },
          {
            foreignKeyName: "user_languages_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_lesson_progress: {
        Row: {
          best_score: number | null
          completed_at: string | null
          language_id: string
          lesson_id: string
          profile_id: string
          status: Database["public"]["Enums"]["progress_status"]
          unlocked_at: string
          words_completed: number
        }
        Insert: {
          best_score?: number | null
          completed_at?: string | null
          language_id: string
          lesson_id: string
          profile_id: string
          status?: Database["public"]["Enums"]["progress_status"]
          unlocked_at?: string
          words_completed?: number
        }
        Update: {
          best_score?: number | null
          completed_at?: string | null
          language_id?: string
          lesson_id?: string
          profile_id?: string
          status?: Database["public"]["Enums"]["progress_status"]
          unlocked_at?: string
          words_completed?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_lesson_progress_enrolment_fkey"
            columns: ["profile_id", "language_id"]
            isOneToOne: false
            referencedRelation: "user_languages"
            referencedColumns: ["profile_id", "language_id"]
          },
          {
            foreignKeyName: "user_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      user_mascots: {
        Row: {
          acquired_at: string
          acquired_via: Database["public"]["Enums"]["mascot_acquired_via"]
          mascot_id: string
          profile_id: string
        }
        Insert: {
          acquired_at?: string
          acquired_via: Database["public"]["Enums"]["mascot_acquired_via"]
          mascot_id: string
          profile_id: string
        }
        Update: {
          acquired_at?: string
          acquired_via?: Database["public"]["Enums"]["mascot_acquired_via"]
          mascot_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_mascots_mascot_id_fkey"
            columns: ["mascot_id"]
            isOneToOne: false
            referencedRelation: "mascots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_mascots_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_settings: {
        Row: {
          daily_reminder_enabled: boolean
          daily_reminder_time: string
          email_enabled: boolean
          profile_id: string
          push_enabled: boolean
          sound_effects_enabled: boolean
          vibration_enabled: boolean
        }
        Insert: {
          daily_reminder_enabled?: boolean
          daily_reminder_time?: string
          email_enabled?: boolean
          profile_id: string
          push_enabled?: boolean
          sound_effects_enabled?: boolean
          vibration_enabled?: boolean
        }
        Update: {
          daily_reminder_enabled?: boolean
          daily_reminder_time?: string
          email_enabled?: boolean
          profile_id?: string
          push_enabled?: boolean
          sound_effects_enabled?: boolean
          vibration_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "user_settings_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_words: {
        Row: {
          language_id: string
          learned_at: string
          profile_id: string
          word_id: string
        }
        Insert: {
          language_id: string
          learned_at?: string
          profile_id: string
          word_id: string
        }
        Update: {
          language_id?: string
          learned_at?: string
          profile_id?: string
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_words_enrolment_fkey"
            columns: ["profile_id", "language_id"]
            isOneToOne: false
            referencedRelation: "user_languages"
            referencedColumns: ["profile_id", "language_id"]
          },
          {
            foreignKeyName: "user_words_word_fkey"
            columns: ["word_id", "language_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id", "language_id"]
          },
        ]
      }
      word_synonyms: {
        Row: {
          synonym_word_id: string
          word_id: string
        }
        Insert: {
          synonym_word_id: string
          word_id: string
        }
        Update: {
          synonym_word_id?: string
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "word_synonyms_synonym_word_id_fkey"
            columns: ["synonym_word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "word_synonyms_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      word_themes: {
        Row: {
          theme_id: string
          word_id: string
        }
        Insert: {
          theme_id: string
          word_id: string
        }
        Update: {
          theme_id?: string
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "word_themes_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "word_themes_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      word_translations: {
        Row: {
          id: string
          locale_code: string
          normalized_translation: string | null
          position: number
          translation: string
          word_id: string
        }
        Insert: {
          id?: string
          locale_code: string
          normalized_translation?: string | null
          position: number
          translation: string
          word_id: string
        }
        Update: {
          id?: string
          locale_code?: string
          normalized_translation?: string | null
          position?: number
          translation?: string
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "word_translations_locale_code_fkey"
            columns: ["locale_code"]
            isOneToOne: false
            referencedRelation: "locales"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "word_translations_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      words: {
        Row: {
          about: Json
          audio_media_id: string | null
          created_at: string
          id: string
          language_id: string
          normalized_writing: string | null
          part_of_speech: Database["public"]["Enums"]["part_of_speech"] | null
          pitch_curve: Json | null
          status: Database["public"]["Enums"]["content_status"]
          transcription: string | null
          updated_at: string
          writing: string
        }
        Insert: {
          about?: Json
          audio_media_id?: string | null
          created_at?: string
          id?: string
          language_id: string
          normalized_writing?: string | null
          part_of_speech?: Database["public"]["Enums"]["part_of_speech"] | null
          pitch_curve?: Json | null
          status?: Database["public"]["Enums"]["content_status"]
          transcription?: string | null
          updated_at?: string
          writing: string
        }
        Update: {
          about?: Json
          audio_media_id?: string | null
          created_at?: string
          id?: string
          language_id?: string
          normalized_writing?: string | null
          part_of_speech?: Database["public"]["Enums"]["part_of_speech"] | null
          pitch_curve?: Json | null
          status?: Database["public"]["Enums"]["content_status"]
          transcription?: string | null
          updated_at?: string
          writing?: string
        }
        Relationships: [
          {
            foreignKeyName: "words_audio_media_id_fkey"
            columns: ["audio_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "words_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
        ]
      }
      xp_transactions: {
        Row: {
          amount: number
          created_at: string
          id: number
          language_id: string
          profile_id: string
          source_id: string | null
          source_type: Database["public"]["Enums"]["xp_source"]
        }
        Insert: {
          amount: number
          created_at?: string
          id?: never
          language_id: string
          profile_id: string
          source_id?: string | null
          source_type: Database["public"]["Enums"]["xp_source"]
        }
        Update: {
          amount?: number
          created_at?: string
          id?: never
          language_id?: string
          profile_id?: string
          source_id?: string | null
          source_type?: Database["public"]["Enums"]["xp_source"]
        }
        Relationships: [
          {
            foreignKeyName: "xp_transactions_enrolment_fkey"
            columns: ["profile_id", "language_id"]
            isOneToOne: false
            referencedRelation: "user_languages"
            referencedColumns: ["profile_id", "language_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      access_level: "public" | "premium"
      badge_category: "collection" | "challenge" | "oral" | "regularity"
      badge_criteria:
        | "xp_total"
        | "streak_days"
        | "lessons_completed"
        | "chapters_completed"
        | "words_learned"
        | "practice_days"
        | "first_pronunciation"
      content_status:
        | "draft"
        | "in_review"
        | "approved"
        | "published"
        | "archived"
      device_platform: "ios" | "android"
      exercise_type:
        | "true_false"
        | "mcq"
        | "audio_choice"
        | "pronounce"
        | "match_pairs"
        | "speak_translation"
        | "spelling"
        | "pronounce_multi"
      faq_category: "general" | "pricing" | "teachers" | "app"
      language_proficiency: "native" | "a1" | "a2" | "b1" | "b2" | "c1" | "c2"
      language_status: "in_preparation" | "active" | "archived"
      mascot_acquired_via: "free" | "xp" | "premium" | "purchase"
      mascot_event:
        | "onboarding_motivation"
        | "onboarding_first_word"
        | "mic_permission"
        | "onboarding_first_word_success"
        | "mascot_chosen"
        | "language_history_intro"
        | "home_lesson_ready"
        | "word_listen"
        | "word_pronounce_start"
        | "word_pronounce_success"
        | "word_pronounce_retry"
        | "word_meaning"
        | "word_usage"
        | "word_exercises_start"
        | "lesson_exercises_start"
        | "exercises_done"
        | "challenge_done"
        | "streak_milestone"
        | "streak_lost"
      mascot_pose:
        | "welcome"
        | "found"
        | "missed"
        | "emotions"
        | "other"
        | "angry"
      mascot_state:
        | "neutral"
        | "happy"
        | "proud"
        | "sad"
        | "encouraging"
        | "surprised"
        | "angry"
      mascot_unlock_type: "free" | "xp"
      mcq_direction: "to_language" | "from_language"
      media_type: "audio" | "image" | "lottie" | "animation"
      notification_kind: "system"
      part_of_speech:
        | "noun"
        | "verb"
        | "adjective"
        | "adverb"
        | "pronoun"
        | "determiner"
        | "preposition"
        | "conjunction"
        | "interjection"
        | "numeral"
        | "expression"
      payment_method_kind: "mobile_money" | "card" | "store"
      payment_provider: "revenuecat" | "mobile_money" | "manual"
      payment_status:
        | "pending"
        | "succeeded"
        | "failed"
        | "refunded"
        | "cancelled"
      price_channel: "store" | "web"
      progress_status: "unlocked" | "completed"
      staff_role: "super_admin" | "content_admin" | "reviewer"
      staff_status: "invited" | "active" | "deactivated"
      subscription_status:
        | "active"
        | "in_grace_period"
        | "cancelled"
        | "expired"
        | "revoked"
      teacher_application_status:
        | "new"
        | "under_review"
        | "accepted"
        | "refused"
      teacher_contact_channel: "email" | "whatsapp"
      teacher_profile_type:
        | "agreed_teacher"
        | "certified_trainer"
        | "native_tutor"
      teacher_status: "draft" | "published" | "hidden"
      teaching_mode: "online" | "in_person" | "both"
      xp_source: "lesson" | "challenge" | "streak_bonus" | "badge" | "exercise"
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
  api: {
    Enums: {},
  },
  public: {
    Enums: {
      access_level: ["public", "premium"],
      badge_category: ["collection", "challenge", "oral", "regularity"],
      badge_criteria: [
        "xp_total",
        "streak_days",
        "lessons_completed",
        "chapters_completed",
        "words_learned",
        "practice_days",
        "first_pronunciation",
      ],
      content_status: [
        "draft",
        "in_review",
        "approved",
        "published",
        "archived",
      ],
      device_platform: ["ios", "android"],
      exercise_type: [
        "true_false",
        "mcq",
        "audio_choice",
        "pronounce",
        "match_pairs",
        "speak_translation",
        "spelling",
        "pronounce_multi",
      ],
      faq_category: ["general", "pricing", "teachers", "app"],
      language_proficiency: ["native", "a1", "a2", "b1", "b2", "c1", "c2"],
      language_status: ["in_preparation", "active", "archived"],
      mascot_acquired_via: ["free", "xp", "premium", "purchase"],
      mascot_event: [
        "onboarding_motivation",
        "onboarding_first_word",
        "mic_permission",
        "onboarding_first_word_success",
        "mascot_chosen",
        "language_history_intro",
        "home_lesson_ready",
        "word_listen",
        "word_pronounce_start",
        "word_pronounce_success",
        "word_pronounce_retry",
        "word_meaning",
        "word_usage",
        "word_exercises_start",
        "lesson_exercises_start",
        "exercises_done",
        "challenge_done",
        "streak_milestone",
        "streak_lost",
      ],
      mascot_pose: ["welcome", "found", "missed", "emotions", "other", "angry"],
      mascot_state: [
        "neutral",
        "happy",
        "proud",
        "sad",
        "encouraging",
        "surprised",
        "angry",
      ],
      mascot_unlock_type: ["free", "xp"],
      mcq_direction: ["to_language", "from_language"],
      media_type: ["audio", "image", "lottie", "animation"],
      notification_kind: ["system"],
      part_of_speech: [
        "noun",
        "verb",
        "adjective",
        "adverb",
        "pronoun",
        "determiner",
        "preposition",
        "conjunction",
        "interjection",
        "numeral",
        "expression",
      ],
      payment_method_kind: ["mobile_money", "card", "store"],
      payment_provider: ["revenuecat", "mobile_money", "manual"],
      payment_status: [
        "pending",
        "succeeded",
        "failed",
        "refunded",
        "cancelled",
      ],
      price_channel: ["store", "web"],
      progress_status: ["unlocked", "completed"],
      staff_role: ["super_admin", "content_admin", "reviewer"],
      staff_status: ["invited", "active", "deactivated"],
      subscription_status: [
        "active",
        "in_grace_period",
        "cancelled",
        "expired",
        "revoked",
      ],
      teacher_application_status: [
        "new",
        "under_review",
        "accepted",
        "refused",
      ],
      teacher_contact_channel: ["email", "whatsapp"],
      teacher_profile_type: [
        "agreed_teacher",
        "certified_trainer",
        "native_tutor",
      ],
      teacher_status: ["draft", "published", "hidden"],
      teaching_mode: ["online", "in_person", "both"],
      xp_source: ["lesson", "challenge", "streak_bonus", "badge", "exercise"],
    },
  },
} as const

