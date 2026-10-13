// Mirrors supabase/migrations. Regenerate with
//   npx supabase gen types typescript --project-id <ref> > src/lib/database.types.ts
// after changing the schema (and keep the helper aliases at the bottom).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Timestamps = { created_at: string; updated_at: string };

type Relationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

type Table<Row, Required extends keyof Row = never, Rel extends Relationship[] = []> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: Rel;
};

export type SiteSettingsRow = Timestamps & {
  id: string;
  singleton: boolean;
  cafe_name: string;
  tagline: string | null;
  logo_path: string | null;
  favicon_path: string | null;
  currency: string;
  theme: string;
  hero_eyebrow: string | null;
  hero_title: string;
  hero_subtitle: string | null;
  hero_image_path: string | null;
  about_title: string | null;
  about_body: string | null;
  about_image_path: string | null;
  about_highlights: Json;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  maps_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  tiktok_url: string | null;
  x_url: string | null;
  youtube_url: string | null;
  snapchat_url: string | null;
  footer_text: string | null;
  seo_title: string | null;
  seo_description: string | null;
  og_image_path: string | null;
};

export type PageSectionRow = Timestamps & {
  id: string;
  key: string;
  title: string | null;
  subtitle: string | null;
  is_visible: boolean;
  sort_order: number;
};

export type BusinessHoursRow = Timestamps & {
  id: string;
  day_of_week: number;
  is_closed: boolean;
  opens_at: string | null;
  closes_at: string | null;
};

export type CategoryRow = Timestamps & {
  id: string;
  name: string;
  description: string | null;
  image_path: string | null;
  is_visible: boolean;
  sort_order: number;
};

export type ProductRow = Timestamps & {
  id: string;
  category_id: string;
  name: string;
  short_description: string | null;
  description: string | null;
  image_path: string | null;
  price_minor: number;
  sale_price_minor: number | null;
  status: "draft" | "published" | "archived";
  is_available: boolean;
  is_featured: boolean;
  sort_order: number;
};

export type GalleryImageRow = Timestamps & {
  id: string;
  image_path: string;
  alt_text: string;
  caption: string | null;
  is_visible: boolean;
  sort_order: number;
};

export type TestimonialRow = Timestamps & {
  id: string;
  author_name: string;
  body: string;
  rating: number;
  is_sample: boolean;
  is_visible: boolean;
  sort_order: number;
};

export type AdminMemberRow = Timestamps & {
  user_id: string;
  role: "owner" | "admin";
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: "13" };
  public: {
    Tables: {
      site_settings: Table<SiteSettingsRow, "cafe_name" | "hero_title">;
      page_sections: Table<PageSectionRow, "key">;
      business_hours: Table<BusinessHoursRow, "day_of_week">;
      categories: Table<CategoryRow, "name">;
      products: Table<
        ProductRow,
        "category_id" | "name" | "price_minor",
        [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ]
      >;
      gallery_images: Table<GalleryImageRow, "image_path" | "alt_text">;
      testimonials: Table<TestimonialRow, "author_name" | "body" | "rating">;
      admin_members: Table<AdminMemberRow, "user_id">;
    };
    Views: { [_ in never]: never };
    Functions: {
      reorder_items: { Args: { p_table: string; p_ids: string[] }; Returns: undefined };
      delete_category: {
        Args: { p_id: string; p_products_action?: string; p_target_id?: string | null };
        Returns: string[];
      };
      media_path_in_use: { Args: { p_path: string }; Returns: boolean };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
