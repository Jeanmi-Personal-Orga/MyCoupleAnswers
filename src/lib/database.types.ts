
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "achievement_defs": {
                  Row: {
                    "code": string,"description": string,"emoji": string,"kind": Database["public"]['Enums']["event_kind"],"reward": number,"sort": number,"target": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"description": string,"emoji": string,"kind": Database["public"]['Enums']["event_kind"],"reward": number,"sort"?: number,"target": number,"title": string
                  }
                  Update: {
                    "code"?: string,"description"?: string,"emoji"?: string,"kind"?: Database["public"]['Enums']["event_kind"],"reward"?: number,"sort"?: number,"target"?: number,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"achievements_claimed": {
                  Row: {
                    "claimed_at": string,"code": string,"couple_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "claimed_at"?: string,"code": string,"couple_id": string,"user_id": string
                  }
                  Update: {
                    "claimed_at"?: string,"code"?: string,"couple_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "achievements_claimed_code_fkey"
      columns: ["code"]
isOneToOne: false
      referencedRelation: "achievement_defs"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "achievements_claimed_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "achievements_claimed_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"answers": {
                  Row: {
                    "answer": string,"couple_id": string,"created_at": string,"id": string,"question_id": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": string,"couple_id": string,"created_at"?: string,"id"?: string,"question_id": number,"user_id": string
                  }
                  Update: {
                    "answer"?: string,"couple_id"?: string,"created_at"?: string,"id"?: string,"question_id"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "answers_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "answers_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "answers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"challenge_defs": {
                  Row: {
                    "emoji": string,"kind": Database["public"]['Enums']["event_kind"],"reward": number,"target": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "emoji": string,"kind": Database["public"]['Enums']["event_kind"],"reward": number,"target": number,"title": string
                  }
                  Update: {
                    "emoji"?: string,"kind"?: Database["public"]['Enums']["event_kind"],"reward"?: number,"target"?: number,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"couple_stats": {
                  Row: {
                    "count": number,"couple_id": string,"kind": Database["public"]['Enums']["event_kind"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"couple_id": string,"kind": Database["public"]['Enums']["event_kind"],"user_id": string
                  }
                  Update: {
                    "count"?: number,"couple_id"?: string,"kind"?: Database["public"]['Enums']["event_kind"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "couple_stats_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "couple_stats_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"couples": {
                  Row: {
                    "created_at": string,"created_by": string,"id": string,"invite_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by": string,"id"?: string,"invite_code": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"id"?: string,"invite_code"?: string
                  }
                  Relationships: [
                    
                  ]
                },"daily_challenges": {
                  Row: {
                    "claimed_at": string | null,"completed_at": string | null,"couple_id": string,"day": string,"id": number,"kind": Database["public"]['Enums']["event_kind"],"progress": number,"reward": number,"target": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "claimed_at"?: string | null,"completed_at"?: string | null,"couple_id": string,"day": string,"id"?: never,"kind": Database["public"]['Enums']["event_kind"],"progress"?: number,"reward": number,"target": number,"user_id": string
                  }
                  Update: {
                    "claimed_at"?: string | null,"completed_at"?: string | null,"couple_id"?: string,"day"?: string,"id"?: never,"kind"?: Database["public"]['Enums']["event_kind"],"progress"?: number,"reward"?: number,"target"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_challenges_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "daily_challenges_kind_fkey"
      columns: ["kind"]
isOneToOne: false
      referencedRelation: "challenge_defs"
      referencedColumns: ["kind"]
    },{
      foreignKeyName: "daily_challenges_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_questions": {
                  Row: {
                    "couple_id": string,"created_at": string,"day": string,"question_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "couple_id": string,"created_at"?: string,"day": string,"question_id": number
                  }
                  Update: {
                    "couple_id"?: string,"created_at"?: string,"day"?: string,"question_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_questions_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "daily_questions_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions"
      referencedColumns: ["id"]
    }
                  ]
                },"equipped": {
                  Row: {
                    "couple_id": string,"item_id": string,"slot": string
                  }
                  ComputedFields: never
                  Insert: {
                    "couple_id": string,"item_id": string,"slot": string
                  }
                  Update: {
                    "couple_id"?: string,"item_id"?: string,"slot"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "equipped_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "equipped_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    }
                  ]
                },"food_items": {
                  Row: {
                    "emoji": string,"id": string,"kind": Database["public"]['Enums']["treat_kind"],"name": string,"price": number,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "emoji": string,"id": string,"kind": Database["public"]['Enums']["treat_kind"],"name": string,"price": number,"sort"?: number
                  }
                  Update: {
                    "emoji"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["treat_kind"],"name"?: string,"price"?: number,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"items": {
                  Row: {
                    "author_id": string,"couple_id": string,"created_at": string,"id": string,"image_path": string | null,"music": Json | null,"text": string | null,"type": Database["public"]['Enums']["item_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"couple_id": string,"created_at"?: string,"id"?: string,"image_path"?: string | null,"music"?: Json | null,"text"?: string | null,"type": Database["public"]['Enums']["item_type"]
                  }
                  Update: {
                    "author_id"?: string,"couple_id"?: string,"created_at"?: string,"id"?: string,"image_path"?: string | null,"music"?: Json | null,"text"?: string | null,"type"?: Database["public"]['Enums']["item_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "items_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "items_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"owned_items": {
                  Row: {
                    "bought_at": string,"bought_by": string | null,"couple_id": string,"item_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bought_at"?: string,"bought_by"?: string | null,"couple_id": string,"item_id": string
                  }
                  Update: {
                    "bought_at"?: string,"bought_by"?: string | null,"couple_id"?: string,"item_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "owned_items_bought_by_fkey"
      columns: ["bought_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "owned_items_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "owned_items_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    }
                  ]
                },"pet": {
                  Row: {
                    "change_requested_at": string | null,"change_requested_by": string | null,"chubby": number,"chubby_at": string,"couple_id": string,"gauge": number,"last_both_day": string | null,"last_cuddle_at": string | null,"last_fed_at": string,"last_pee_at": string,"last_poop_at": string,"look": NonNullable<Json>,"looks_by_species": NonNullable<Json>,"name": string | null,"nap_until": string | null,"species": Database["public"]['Enums']["pet_species"] | null,"stage": number,"state": Database["public"]['Enums']["pet_state"],"streak": number,"tired_at": string,"tiredness": number,"traits": (string)[],"treats_since_poop": number,"updated_at": string,"pet_tiredness_now": number | null
                  }
                  ComputedFields: "pet_tiredness_now"
                  Insert: {
                    "change_requested_at"?: string | null,"change_requested_by"?: string | null,"chubby"?: number,"chubby_at"?: string,"couple_id": string,"gauge"?: number,"last_both_day"?: string | null,"last_cuddle_at"?: string | null,"last_fed_at"?: string,"last_pee_at"?: string,"last_poop_at"?: string,"look"?: NonNullable<Json>,"looks_by_species"?: NonNullable<Json>,"name"?: string | null,"nap_until"?: string | null,"species"?: Database["public"]['Enums']["pet_species"] | null,"stage"?: number,"state"?: Database["public"]['Enums']["pet_state"],"streak"?: number,"tired_at"?: string,"tiredness"?: number,"traits"?: (string)[],"treats_since_poop"?: number,"updated_at"?: string
                  }
                  Update: {
                    "change_requested_at"?: string | null,"change_requested_by"?: string | null,"chubby"?: number,"chubby_at"?: string,"couple_id"?: string,"gauge"?: number,"last_both_day"?: string | null,"last_cuddle_at"?: string | null,"last_fed_at"?: string,"last_pee_at"?: string,"last_poop_at"?: string,"look"?: NonNullable<Json>,"looks_by_species"?: NonNullable<Json>,"name"?: string | null,"nap_until"?: string | null,"species"?: Database["public"]['Enums']["pet_species"] | null,"stage"?: number,"state"?: Database["public"]['Enums']["pet_state"],"streak"?: number,"tired_at"?: string,"tiredness"?: number,"traits"?: (string)[],"treats_since_poop"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_change_requested_by_fkey"
      columns: ["change_requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: true
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_messes": {
                  Row: {
                    "cleaned_at": string | null,"cleaned_by": string | null,"couple_id": string,"created_at": string,"id": string,"kind": Database["public"]['Enums']["mess_kind"],"x": number,"z": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cleaned_at"?: string | null,"cleaned_by"?: string | null,"couple_id": string,"created_at"?: string,"id"?: string,"kind": Database["public"]['Enums']["mess_kind"],"x": number,"z": number
                  }
                  Update: {
                    "cleaned_at"?: string | null,"cleaned_by"?: string | null,"couple_id"?: string,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["mess_kind"],"x"?: number,"z"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_messes_cleaned_by_fkey"
      columns: ["cleaned_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_messes_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_votes": {
                  Row: {
                    "couple_id": string,"created_at": string,"species": Database["public"]['Enums']["pet_species"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "couple_id": string,"created_at"?: string,"species": Database["public"]['Enums']["pet_species"],"user_id": string
                  }
                  Update: {
                    "couple_id"?: string,"created_at"?: string,"species"?: Database["public"]['Enums']["pet_species"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_votes_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "couple_id": string | null,"created_at": string,"display_name": string | null,"expo_push_token": string | null,"heart": string,"home_note": string | null,"home_note_at": string | null,"id": string,"joined_at": string | null,"partner_nickname": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "couple_id"?: string | null,"created_at"?: string,"display_name"?: string | null,"expo_push_token"?: string | null,"heart"?: string,"home_note"?: string | null,"home_note_at"?: string | null,"id": string,"joined_at"?: string | null,"partner_nickname"?: string | null
                  }
                  Update: {
                    "couple_id"?: string | null,"created_at"?: string,"display_name"?: string | null,"expo_push_token"?: string | null,"heart"?: string,"home_note"?: string | null,"home_note_at"?: string | null,"id"?: string,"joined_at"?: string | null,"partner_nickname"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                },"questions": {
                  Row: {
                    "category": string,"couple_id": string | null,"created_at": string,"created_by": string | null,"id": number,"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"couple_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: never,"text": string
                  }
                  Update: {
                    "category"?: string,"couple_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: never,"text"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "questions_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: false
      referencedRelation: "couples"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questions_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"shop_items": {
                  Row: {
                    "emoji": string,"id": string,"name": string,"price": number,"slot": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "emoji": string,"id": string,"name": string,"price": number,"slot": string,"sort"?: number
                  }
                  Update: {
                    "emoji"?: string,"id"?: string,"name"?: string,"price"?: number,"slot"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"wallets": {
                  Row: {
                    "couple_id": string,"gold": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "couple_id": string,"gold"?: number,"updated_at"?: string
                  }
                  Update: {
                    "couple_id"?: string,"gold"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wallets_couple_id_fkey"
      columns: ["couple_id"]
isOneToOne: true
      referencedRelation: "couples"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_pet_change":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"add_gold":
{ Args: { "amount": number,"cid": string }; Returns: number
                           },
"buy_item":
{ Args: { "item": string }; Returns: number
                           },
"cancel_pet_change":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"claim_achievement":
{ Args: { "achievement_code": string }; Returns: number
                           },
"claim_challenge":
{ Args: { "challenge_id": number }; Returns: number
                           },
"clean_mess":
{ Args: { "mess_id": string }; Returns: boolean
                           },
"create_couple":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,
"created_by": string,
"id": string,
"invite_code": string
            }
                          SetofOptions: {
        from: "*"
        to: "couples"
        isOneToOne: true
        isSetofReturn: false
      } },
"ensure_daily_challenges":
{ Args: { "cid": string }; Returns: undefined
                           },
"equip_item_for":
{ Args: { "cid": string,"it": Omit<Database["public"]['Tables']["shop_items"]['Row'], Database["public"]['Tables']["shop_items"]['ComputedFields']> }; Returns: undefined
                           },
"favorite_food":
{ Args: { "s": Database["public"]['Enums']["pet_species"] }; Returns: string
                           },
"feed_food":
{ Args: { "food": string }; Returns: {
              "chubby": number,"favorite": boolean,"gold": number,"refused": boolean
            }[]
                           },
"feed_pet":
{ Args: { "cid": string,"points": number,"uid": string }; Returns: undefined
                           },
"generate_invite_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"get_daily_challenges":
{ Args: Record<PropertyKey, never>; Returns: {
              "claimed_at": string | null,
"completed_at": string | null,
"couple_id": string,
"day": string,
"id": number,
"kind": Database["public"]['Enums']["event_kind"],
"progress": number,
"reward": number,
"target": number,
"user_id": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "daily_challenges"
        isOneToOne: false
        isSetofReturn: true
      } },
"get_daily_question":
{ Args: Record<PropertyKey, never>; Returns: {
              "category": string,"day": string,"i_answered": boolean,"partner_answered": boolean,"question_id": number,"text": string
            }[]
                           },
"get_pet":
{ Args: Record<PropertyKey, never>; Returns: {
              "both_today": boolean,"chubby": number,"gauge": number,"i_break_ties": boolean,"last_cuddle_at": string,"my_vote": Database["public"]['Enums']["pet_species"],"name": string,"nap_until": string,"partner_vote": Database["public"]['Enums']["pet_species"],"pee_due": boolean,"poop_due": boolean,"species": Database["public"]['Enums']["pet_species"],"stage": number,"state": Database["public"]['Enums']["pet_state"],"streak": number,"tiredness": number
            }[]
                           },
"give_treat":
{ Args: { "kind": Database["public"]['Enums']["treat_kind"] }; Returns: {
              "chubby": number,"refused": boolean
            }[]
                           },
"has_answered":
{ Args: { "q_id": number }; Returns: boolean
                           },
"is_past_daily_question":
{ Args: { "q_id": number }; Returns: boolean
                           },
"join_couple":
{ Args: { "code": string }; Returns: {
              "created_at": string,
"created_by": string,
"id": string,
"invite_code": string
            }
                          SetofOptions: {
        from: "*"
        to: "couples"
        isOneToOne: true
        isSetofReturn: false
      } },
"my_couple_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"pet_cuddled":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"pet_nap":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"pet_play":
{ Args: { "effort": number }; Returns: undefined
                           },
"pet_random_traits":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"pet_relieve":
{ Args: { "at_x": number,"at_z": number,"kind": Database["public"]['Enums']["mess_kind"] }; Returns: {
              "cleaned_at": string | null,
"cleaned_by": string | null,
"couple_id": string,
"created_at": string,
"id": string,
"kind": Database["public"]['Enums']["mess_kind"],
"x": number,
"z": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "pet_messes"
        isOneToOne: false
        isSetofReturn: true
      } },
"pet_tiredness_now":
{ Args: { "p": Omit<Database["public"]['Tables']["pet"]['Row'], Database["public"]['Tables']["pet"]['ComputedFields']> }; Returns: number
                           },
"pet_wake":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"record_event":
{ Args: { "cid": string,"k": Database["public"]['Enums']["event_kind"],"n"?: number,"uid": string }; Returns: undefined
                           },
"rename_pet":
{ Args: { "new_name": string }; Returns: undefined
                           },
"request_pet_change":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"set_pet_look":
{ Args: { "new_look": Json }; Returns: Json
                           },
"toggle_item":
{ Args: { "item": string }; Returns: boolean
                           },
"vote_pet":
{ Args: { "choice": Database["public"]['Enums']["pet_species"] }; Returns: Database["public"]['Enums']["pet_species"]
                           }
          }
          Enums: {
            "event_kind": "note"|"photo"|"music"|"answer"|"answered_both"|"cuddle"|"treat"|"play"|"clean"|"challenge"|"perfect_day"|"purchase","item_type": "photo"|"note"|"music","mess_kind": "caca"|"pipi","pet_species": "chat"|"renard"|"lapin"|"panda_roux"|"chien"|"axolotl"|"panda"|"koala"|"ours"|"hamster"|"cochon"|"mouton"|"herisson"|"tigre"|"souris"|"dino","pet_state": "content"|"affame"|"malade","treat_kind": "sucre"|"fruit"|"favori"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "event_kind": ["note", "photo", "music", "answer", "answered_both", "cuddle", "treat", "play", "clean", "challenge", "perfect_day", "purchase"],"item_type": ["photo", "note", "music"],"mess_kind": ["caca", "pipi"],"pet_species": ["chat", "renard", "lapin", "panda_roux", "chien", "axolotl", "panda", "koala", "ours", "hamster", "cochon", "mouton", "herisson", "tigre", "souris", "dino"],"pet_state": ["content", "affame", "malade"],"treat_kind": ["sucre", "fruit", "favori"]
          }
        }
} as const
