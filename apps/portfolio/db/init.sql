PRAGMA defer_foreign_keys = true;
CREATE TABLE _ottabase_meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at INTEGER NOT NULL
        );
CREATE TABLE "_ottabase_migrations" (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          executed_at INTEGER NOT NULL,
          driver_type TEXT DEFAULT 'd1-drizzle'
        );
CREATE TABLE "accounts" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL,
  "type" text NOT NULL,
  "provider" text NOT NULL,
  "provider_account_id" text NOT NULL,
  "app_id" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "audit_logs" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text,
  "user_email" text,
  "organization_id" text,
  "app_id" text,
  "action" text NOT NULL,
  "resource_type" text NOT NULL,
  "resource_id" text,
  "changes" text,
  "metadata" text,
  "ip_address" text,
  "user_agent" text,
  "status" text NOT NULL,
  "error_message" text,
  "created_at" integer NOT NULL
);
CREATE TABLE "authenticators" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL,
  "kind" text NOT NULL,
  "name" text,
  "credential_id" text,
  "public_key" text,
  "algorithm" integer,
  "counter" integer DEFAULT 0,
  "transports" text,
  "secret" text,
  "last_step" integer,
  "confirmed_at" integer,
  "last_used_at" integer,
  "app_id" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "brand_kits" (
  "id" text PRIMARY KEY NOT NULL,
  "app_id" text,
  "is_default" integer NOT NULL DEFAULT 0,
  "name" text NOT NULL,
  "slug" text,
  "brand_name" text NOT NULL DEFAULT 'My App',
  "tagline" text,
  "logo_key" text,
  "logo_dark_key" text,
  "icon_key" text,
  "og_image_key" text,
  "email_logo_key" text,
  "theme_preset_id" text,
  "tokens_json" text,
  "default_color_scheme" text DEFAULT 'system',
  "allow_dark_mode_toggle" integer DEFAULT 1,
  "parent_brand_kit_id" text,
  "custom_css" text,
  "hide_ottabase_branding" integer DEFAULT 0,
  "created_by" text,
  "updated_by" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "categories" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "description" text,
  "parent_id" text,
  "sort_order" integer NOT NULL DEFAULT 0,
  "app_id" text NOT NULL,
  "organization_id" text,
  "type" text NOT NULL DEFAULT 'post',
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "layout_route_mappings" (
  "id" text PRIMARY KEY NOT NULL,
  "app_id" text,
  "path_pattern" text NOT NULL,
  "priority" integer DEFAULT 0,
  "layout_template_id" text NOT NULL,
  "brand_kit_id" text NOT NULL,
  "token_overrides_json" text,
  "created_by" text,
  "created_at" integer NOT NULL
);
CREATE TABLE "layout_templates" (
  "id" text PRIMARY KEY NOT NULL,
  "app_id" text,
  "name" text NOT NULL,
  "component_key" text NOT NULL,
  "config_json" text NOT NULL,
  "description" text,
  "created_by" text,
  "updated_by" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "media" (
  "id" text PRIMARY KEY NOT NULL,
  "app_id" text NOT NULL,
  "organization_id" text,
  "user_id" text,
  "purpose" text NOT NULL,
  "audience" text NOT NULL,
  "storage_key" text NOT NULL UNIQUE,
  "mime_type" text NOT NULL,
  "media_kind" text NOT NULL DEFAULT 'other',
  "status" text NOT NULL DEFAULT 'ready',
  "original_name" text NOT NULL,
  "title" text,
  "alt_text" text,
  "caption" text,
  "extension" text,
  "file_size" integer NOT NULL DEFAULT 0,
  "width" integer,
  "height" integer,
  "variants" text,
  "metadata" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "menu_items" (
  "id" text PRIMARY KEY NOT NULL,
  "menu_id" text NOT NULL,
  "app_id" text,
  "parent_id" text,
  "name" text NOT NULL,
  "link" text NOT NULL,
  "new_tab" integer DEFAULT 0,
  "auth_required" integer DEFAULT 0,
  "description" text,
  "image" text,
  "tooltip" text,
  "sort_order" integer DEFAULT 0,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "menu_slot_assignments" (
  "id" text PRIMARY KEY NOT NULL,
  "app_id" text,
  "slot_name" text NOT NULL,
  "menu_id" text NOT NULL,
  "render_type" text NOT NULL DEFAULT 'sidebar',
  "sort_order" integer DEFAULT 0,
  "created_by" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "menus" (
  "id" text PRIMARY KEY NOT NULL,
  "app_id" text,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "type" text NOT NULL DEFAULT 'sidebar',
  "is_default" integer DEFAULT 1,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "organization_members" (
  "id" text PRIMARY KEY NOT NULL,
  "organization_id" text NOT NULL,
  "user_id" text,
  "invited_email" text,
  "role" text NOT NULL DEFAULT 'member',
  "status" text NOT NULL DEFAULT 'active',
  "invited_by" text,
  "invited_at" integer,
  "joined_at" integer,
  "metadata" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "organizations" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "owner_id" text,
  "plan" text DEFAULT 'free',
  "status" text DEFAULT 'active',
  "settings" text,
  "metadata" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "ottablog_plugins" (
  "id" text PRIMARY KEY NOT NULL,
  "plugin_id" text NOT NULL,
  "name" text NOT NULL,
  "description" text,
  "version" text,
  "author" text,
  "url" text,
  "enabled" integer NOT NULL DEFAULT 0,
  "config" text,
  "app_id" text,
  "organization_id" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "ottablog_settings" (
  "id" text PRIMARY KEY NOT NULL,
  "app_id" text,
  "organization_id" text,
  "default_language" text NOT NULL DEFAULT 'en',
  "supported_languages" text,
  "fallback_to_default" integer NOT NULL DEFAULT 1,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "ottablog_themes" (
  "id" text PRIMARY KEY NOT NULL,
  "theme_id" text NOT NULL,
  "name" text NOT NULL,
  "description" text,
  "version" text,
  "author" text,
  "url" text,
  "screenshot" text,
  "is_active" integer NOT NULL DEFAULT 0,
  "config" text,
  "tokens" text,
  "app_id" text,
  "organization_id" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "permissions" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL UNIQUE,
  "description" text,
  "resource" text NOT NULL,
  "action" text NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "post_category_links" (
  "id" text PRIMARY KEY NOT NULL,
  "post_id" text NOT NULL,
  "category_id" text NOT NULL,
  "created_at" integer NOT NULL
);
CREATE TABLE "post_tag_links" (
  "id" text PRIMARY KEY NOT NULL,
  "post_id" text NOT NULL,
  "tag_id" text NOT NULL,
  "created_at" integer NOT NULL
);
CREATE TABLE "post_tags" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "color" text,
  "app_id" text NOT NULL,
  "organization_id" text,
  "type" text NOT NULL DEFAULT 'post',
  "created_at" integer NOT NULL
);
CREATE TABLE "post_translations" (
  "id" text PRIMARY KEY NOT NULL,
  "post_id" text NOT NULL,
  "language" text NOT NULL,
  "title" text NOT NULL,
  "slug" text NOT NULL,
  "excerpt" text,
  "blurb_text" text,
  "photo_note" text,
  "photo_album" text,
  "content" text,
  "hero_image" text,
  "seo_meta" text,
  "footnotes" text,
  "status" text NOT NULL DEFAULT 'draft',
  "reading_time_minutes" integer,
  "word_count" integer,
  "publish_at" integer,
  "published_at" integer,
  "posted_at" integer,
  "app_id" text,
  "organization_id" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "post_versions" (
  "id" text PRIMARY KEY NOT NULL,
  "post_id" text NOT NULL,
  "version_number" integer NOT NULL,
  "title" text NOT NULL,
  "content" text,
  "excerpt" text,
  "private_notes" text,
  "footnotes" text,
  "word_count" integer,
  "organization_id" text,
  "app_id" text,
  "changed_by" text,
  "change_note" text,
  "created_at" integer NOT NULL
);
CREATE TABLE "posts" (
  "id" text PRIMARY KEY NOT NULL,
  "title" text NOT NULL,
  "slug" text NOT NULL,
  "language" text NOT NULL DEFAULT 'en',
  "excerpt" text,
  "blurb_text" text,
  "crossposts" text,
  "photo_note" text,
  "photo_album" text,
  "content" text,
  "content_type" text NOT NULL DEFAULT 'blog',
  "status" text NOT NULL DEFAULT 'draft',
  "series_id" text,
  "series_order" integer,
  "hero_image" text,
  "seo_meta" text,
  "original_date" text,
  "meta" text,
  "private_notes" text,
  "footnotes" text,
  "author_id" text,
  "organization_id" text,
  "user_id" text,
  "reading_time_minutes" integer,
  "word_count" integer,
  "is_featured" integer NOT NULL DEFAULT 0,
  "allow_comments" integer NOT NULL DEFAULT 1,
  "is_protected" integer NOT NULL DEFAULT 0,
  "password_hash" text,
  "password_hint" text,
  "publish_at" integer,
  "published_at" integer,
  "posted_at" integer,
  "app_id" text,
  "view_count" integer NOT NULL DEFAULT 0,
  "max_versions_to_keep" integer,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "roles" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL UNIQUE,
  "description" text,
  "permissions" text NOT NULL,
  "is_system" integer NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "scheduled_tasks" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "description" text,
  "schedule" text NOT NULL,
  "task_type" text NOT NULL DEFAULT 'handler',
  "task" text NOT NULL,
  "payload" text,
  "is_active" integer NOT NULL DEFAULT 1,
  "timezone" text DEFAULT 'UTC',
  "last_run_at" integer,
  "next_run_at" integer,
  "last_status" text,
  "last_error" text,
  "run_count" integer NOT NULL DEFAULT 0,
  "fail_count" integer NOT NULL DEFAULT 0,
  "app_id" text NOT NULL,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "series" (
  "id" text PRIMARY KEY NOT NULL,
  "title" text NOT NULL,
  "slug" text NOT NULL,
  "description" text,
  "cover_image" text,
  "is_complete" integer NOT NULL DEFAULT 0,
  "sort_order" integer NOT NULL DEFAULT 0,
  "app_id" text NOT NULL,
  "organization_id" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "tags" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "app_id" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "user_group_members" (
  "id" text PRIMARY KEY NOT NULL,
  "group_id" text NOT NULL,
  "organization_id" text NOT NULL,
  "user_id" text,
  "invited_email" text,
  "role" text NOT NULL DEFAULT 'member',
  "status" text NOT NULL DEFAULT 'invited',
  "invited_by" text,
  "invited_at" integer,
  "joined_at" integer,
  "metadata" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "user_groups" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "description" text,
  "organization_id" text NOT NULL,
  "app_id" text,
  "created_by" text,
  "metadata" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "user_roles" (
  "user_id" text NOT NULL,
  "role_id" text NOT NULL,
  "organization_id" text NOT NULL,
  "app_id" text,
  "assigned_at" integer NOT NULL,
  "assigned_by" text,
  PRIMARY KEY ("user_id", "role_id", "organization_id")
);
CREATE TABLE "users" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text,
  "email" text NOT NULL UNIQUE,
  "email_verified" integer,
  "image" text,
  "avatar_key" text,
  "timezone" text,
  "locale" text,
  "password_hash" text,
  "referral_username" text UNIQUE,
  "referred_by_id" text,
  "app_id" text,
  "active_organization_id" text,
  "created_at" integer NOT NULL,
  "updated_at" integer NOT NULL
);
CREATE TABLE "verification_tokens" (
  "identifier" text NOT NULL,
  "token" text NOT NULL,
  "expires" integer NOT NULL,
  "app_id" text,
  PRIMARY KEY ("identifier", "token")
);
INSERT INTO "_ottabase_meta" VALUES('platform_state','BOOTSTRAPPING',1797011574000);
INSERT INTO "_ottabase_migrations" VALUES(1,'brand_001_menu_items_indexes',1797011574000,'d1-drizzle');
INSERT INTO "_ottabase_migrations" VALUES(2,'001_create_users_table',1797011574000,'d1-drizzle');
INSERT INTO "_ottabase_migrations" VALUES(3,'002_create_accounts_table',1797011574000,'d1-drizzle');
INSERT INTO "_ottabase_migrations" VALUES(4,'004_create_tags_table',1797011574000,'d1-drizzle');
INSERT INTO "_ottabase_migrations" VALUES(5,'007_create_verification_tokens_table',1797011574000,'d1-drizzle');
INSERT INTO "_ottabase_migrations" VALUES(6,'009_add_rbac_and_audit',1797011574000,'d1-drizzle');
INSERT INTO "_ottabase_migrations" VALUES(7,'010_multi_tenant_system',1797011574000,'d1-drizzle');
INSERT INTO "permissions" VALUES('A0000000000000000000000000000001','users:read','Read users','users','read',1797011574000,1797011574000);
INSERT INTO "permissions" VALUES('A0000000000000000000000000000002','users:create','Create users','users','create',1797011574000,1797011574000);
INSERT INTO "permissions" VALUES('A0000000000000000000000000000003','users:update','Update users','users','update',1797011574000,1797011574000);
INSERT INTO "permissions" VALUES('A0000000000000000000000000000004','users:delete','Delete users','users','delete',1797011574000,1797011574000);
INSERT INTO "permissions" VALUES('A0000000000000000000000000000005','roles:read','Read roles','roles','read',1797011574000,1797011574000);
INSERT INTO "permissions" VALUES('A0000000000000000000000000000006','roles:create','Create roles','roles','create',1797011574000,1797011574000);
INSERT INTO "permissions" VALUES('A0000000000000000000000000000007','roles:update','Update roles','roles','update',1797011574000,1797011574000);
INSERT INTO "permissions" VALUES('A0000000000000000000000000000008','roles:delete','Delete roles','roles','delete',1797011574000,1797011574000);
INSERT INTO "permissions" VALUES('A0000000000000000000000000000009','audit:read','Read audit logs','audit','read',1797011574000,1797011574000);
INSERT INTO "permissions" VALUES('A0000000000000000000000000000010','audit:export','Export audit logs','audit','export',1797011574000,1797011574000);
INSERT INTO "permissions" VALUES('A0000000000000000000000000000011','*:*','All permissions','*','*',1797011574000,1797011574000);
INSERT INTO "permissions" VALUES('A0000000000000000000000000000012','*:read','Read all resources','*','read',1797011574000,1797011574000);
INSERT INTO "roles" VALUES('00000000-0000-0000-0000-000000000001','admin','Full system access','["*:*"]',1,1797011574000,1797011574000);
INSERT INTO "roles" VALUES('00000000-0000-0000-0000-000000000002','editor','Can create and edit content','["*:read","*:create","*:update"]',1,1797011574000,1797011574000);
INSERT INTO "roles" VALUES('00000000-0000-0000-0000-000000000003','viewer','Read-only access','["*:read"]',1,1797011574000,1797011574000);
CREATE UNIQUE INDEX "accounts_provider_account_unique" ON "accounts" ("provider", "provider_account_id");
CREATE UNIQUE INDEX "authenticators_credential_unique" ON "authenticators" ("credential_id");
CREATE UNIQUE INDEX "authenticators_totp_user_unique" ON "authenticators" ("user_id") WHERE "authenticators"."kind" = 'totp';
CREATE INDEX "authenticators_user_idx" ON "authenticators" ("user_id");
CREATE INDEX "categories_app_id_type_idx" ON "categories" ("app_id", "type");
CREATE UNIQUE INDEX "categories_app_id_type_slug_unique_idx" ON "categories" ("app_id", "type", "slug");
CREATE INDEX "categories_org_app_type_idx" ON "categories" ("organization_id", "app_id", "type");
CREATE INDEX "categories_parent_id_app_id_type_idx" ON "categories" ("parent_id", "app_id", "type");
CREATE INDEX "categories_parent_id_sort_order_idx" ON "categories" ("parent_id", "sort_order");
CREATE INDEX "categories_type_idx" ON "categories" ("type");
CREATE INDEX idx_accounts_user_id ON accounts(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_app_id ON audit_logs(app_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_org_created ON audit_logs(organization_id, created_at);
CREATE INDEX idx_audit_logs_organization_id ON audit_logs(organization_id);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_resource_id ON audit_logs(resource_id);
CREATE INDEX idx_audit_logs_resource_type ON audit_logs(resource_type);
CREATE INDEX idx_audit_logs_status ON audit_logs(status);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_user_org ON audit_logs(user_id, organization_id);
CREATE INDEX idx_organizations_owner_id ON organizations(owner_id);
CREATE INDEX idx_organizations_plan ON organizations(plan);
CREATE INDEX idx_organizations_slug ON organizations(slug);
CREATE INDEX idx_organizations_status ON organizations(status);
CREATE INDEX idx_permissions_name ON permissions(name);
CREATE INDEX idx_permissions_resource_action ON permissions(resource, action);
CREATE INDEX idx_roles_name ON roles(name);
CREATE INDEX idx_user_roles_app_id ON user_roles(app_id);
CREATE INDEX idx_user_roles_organization_id ON user_roles(organization_id);
CREATE INDEX idx_user_roles_role_id ON user_roles(role_id);
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX idx_user_roles_user_org ON user_roles(user_id, organization_id);
CREATE INDEX idx_user_roles_user_org_app ON user_roles(user_id, organization_id, app_id);
CREATE INDEX "media_org_idx" ON "media" ("app_id", "organization_id");
CREATE INDEX "media_user_idx" ON "media" ("app_id", "user_id");
CREATE INDEX "menu_items_appid_idx" ON "menu_items" ("app_id");
CREATE INDEX "menu_items_menuid_idx" ON "menu_items" ("menu_id");
CREATE UNIQUE INDEX "organization_members_org_email_unique" ON "organization_members" ("organization_id", "invited_email");
CREATE INDEX "organization_members_org_idx" ON "organization_members" ("organization_id");
CREATE UNIQUE INDEX "organization_members_org_user_unique" ON "organization_members" ("organization_id", "user_id");
CREATE INDEX "organization_members_user_idx" ON "organization_members" ("user_id");
CREATE INDEX "ottablog_plugins_app_id_enabled_idx" ON "ottablog_plugins" ("app_id", "enabled");
CREATE UNIQUE INDEX "ottablog_plugins_app_id_plugin_id_unique_idx" ON "ottablog_plugins" ("app_id", "plugin_id");
CREATE INDEX "ottablog_plugins_enabled_idx" ON "ottablog_plugins" ("enabled");
CREATE INDEX "ottablog_plugins_org_app_enabled_idx" ON "ottablog_plugins" ("organization_id", "app_id", "enabled");
CREATE INDEX "ottablog_plugins_plugin_id_idx" ON "ottablog_plugins" ("plugin_id");
CREATE INDEX "ottablog_settings_app_org_idx" ON "ottablog_settings" ("app_id", "organization_id");
CREATE INDEX "ottablog_settings_default_language_idx" ON "ottablog_settings" ("default_language");
CREATE INDEX "ottablog_themes_app_id_is_active_idx" ON "ottablog_themes" ("app_id", "is_active");
CREATE UNIQUE INDEX "ottablog_themes_app_id_theme_id_unique_idx" ON "ottablog_themes" ("app_id", "theme_id");
CREATE INDEX "ottablog_themes_is_active_idx" ON "ottablog_themes" ("is_active");
CREATE INDEX "ottablog_themes_org_app_active_idx" ON "ottablog_themes" ("organization_id", "app_id", "is_active");
CREATE INDEX "ottablog_themes_theme_id_idx" ON "ottablog_themes" ("theme_id");
CREATE INDEX "post_category_links_category_id_idx" ON "post_category_links" ("category_id");
CREATE INDEX "post_category_links_post_id_idx" ON "post_category_links" ("post_id");
CREATE UNIQUE INDEX "post_category_links_unique_idx" ON "post_category_links" ("post_id", "category_id");
CREATE INDEX "post_tag_links_post_id_idx" ON "post_tag_links" ("post_id");
CREATE INDEX "post_tag_links_tag_id_idx" ON "post_tag_links" ("tag_id");
CREATE UNIQUE INDEX "post_tag_links_unique_idx" ON "post_tag_links" ("post_id", "tag_id");
CREATE INDEX "post_tags_app_id_type_idx" ON "post_tags" ("app_id", "type");
CREATE UNIQUE INDEX "post_tags_app_id_type_slug_unique_idx" ON "post_tags" ("app_id", "type", "slug");
CREATE INDEX "post_tags_org_app_type_idx" ON "post_tags" ("organization_id", "app_id", "type");
CREATE INDEX "post_tags_type_idx" ON "post_tags" ("type");
CREATE INDEX "post_translations_app_status_published_idx" ON "post_translations" ("app_id", "status", "published_at");
CREATE INDEX "post_translations_language_status_idx" ON "post_translations" ("language", "status");
CREATE INDEX "post_translations_org_app_status_idx" ON "post_translations" ("organization_id", "app_id", "status");
CREATE INDEX "post_translations_post_id_idx" ON "post_translations" ("post_id");
CREATE UNIQUE INDEX "post_translations_post_language_unique_idx" ON "post_translations" ("post_id", "language");
CREATE UNIQUE INDEX "post_translations_scope_slug_unique_idx" ON "post_translations" ("slug");
CREATE INDEX "post_versions_app_id_idx" ON "post_versions" ("app_id");
CREATE INDEX "post_versions_created_at_idx" ON "post_versions" ("created_at");
CREATE INDEX "post_versions_org_id_idx" ON "post_versions" ("organization_id");
CREATE INDEX "post_versions_post_id_created_at_idx" ON "post_versions" ("post_id", "created_at");
CREATE INDEX "post_versions_post_id_version_idx" ON "post_versions" ("post_id", "version_number");
CREATE INDEX "posts_app_id_content_type_status_idx" ON "posts" ("app_id", "content_type", "status");
CREATE INDEX "posts_app_id_idx" ON "posts" ("app_id");
CREATE UNIQUE INDEX "posts_app_id_slug_unique_idx" ON "posts" ("app_id", "slug");
CREATE INDEX "posts_app_id_status_published_at_idx" ON "posts" ("app_id", "status", "published_at");
CREATE INDEX "posts_author_id_status_published_at_idx" ON "posts" ("author_id", "status", "published_at");
CREATE INDEX "posts_is_featured_published_at_idx" ON "posts" ("is_featured", "published_at");
CREATE INDEX "posts_language_status_idx" ON "posts" ("language", "status");
CREATE INDEX "posts_org_app_published_at_idx" ON "posts" ("organization_id", "app_id", "published_at");
CREATE UNIQUE INDEX "posts_org_app_slug_unique_idx" ON "posts" ("organization_id", "app_id", "slug");
CREATE INDEX "posts_org_id_idx" ON "posts" ("organization_id");
CREATE INDEX "posts_org_id_status_published_at_idx" ON "posts" ("organization_id", "status", "published_at");
CREATE INDEX "posts_publish_at_idx" ON "posts" ("publish_at");
CREATE INDEX "posts_series_id_order_idx" ON "posts" ("series_id", "series_order");
CREATE UNIQUE INDEX "posts_slug_unique_no_app_idx" ON "posts" ("slug") WHERE "posts"."app_id" IS NULL;
CREATE INDEX "posts_status_published_at_idx" ON "posts" ("status", "published_at");
CREATE INDEX "posts_view_count_idx" ON "posts" ("view_count");
CREATE INDEX "scheduled_tasks_due_idx" ON "scheduled_tasks" ("app_id", "is_active", "next_run_at", "id");
CREATE INDEX "series_app_id_complete_order_idx" ON "series" ("app_id", "is_complete", "sort_order");
CREATE INDEX "series_app_id_idx" ON "series" ("app_id");
CREATE UNIQUE INDEX "series_app_id_slug_unique_idx" ON "series" ("app_id", "slug");
CREATE INDEX "series_is_complete_sort_order_idx" ON "series" ("is_complete", "sort_order");
CREATE INDEX "series_org_app_idx" ON "series" ("organization_id", "app_id");
CREATE UNIQUE INDEX "user_group_members_group_email_unique" ON "user_group_members" ("group_id", "invited_email");
CREATE INDEX "user_group_members_group_idx" ON "user_group_members" ("group_id");
CREATE UNIQUE INDEX "user_group_members_group_user_unique" ON "user_group_members" ("group_id", "user_id");
CREATE INDEX "user_group_members_org_idx" ON "user_group_members" ("organization_id");
CREATE INDEX "user_group_members_user_idx" ON "user_group_members" ("user_id");
CREATE UNIQUE INDEX "user_groups_org_app_slug_unique" ON "user_groups" ("organization_id", "app_id", "slug");
CREATE INDEX "user_groups_org_idx" ON "user_groups" ("organization_id");
CREATE INDEX "users_created_idx" ON "users" ("created_at");
