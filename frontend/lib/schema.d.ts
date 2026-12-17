// Dibuat otomatis dengan npm run api:generate.
export interface paths {
  "/api/v1/auth/login": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Login */
    post: operations["login_api_v1_auth_login_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/auth/me": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Me */
    get: operations["me_api_v1_auth_me_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/auth/logout": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Logout */
    post: operations["logout_api_v1_auth_logout_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Cari pesanan berdasarkan nama dan tanggal jadwal WITA */
    get: operations["list_orders_api_v1_admin_orders_get"];
    put?: never;
    /** Catat draft pesanan manual */
    post: operations["create_order_api_v1_admin_orders_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders/catalog": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Cari nama menu tersedia untuk pesanan staf */
    get: operations["search_catalog_api_v1_admin_orders_catalog_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders/summary": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Ringkasan operasional dan jadwal WITA */
    get: operations["dashboard_summary_api_v1_admin_orders_summary_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders/calendar": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Agenda bulanan WITA termasuk acara lintas bulan */
    get: operations["calendar_api_v1_admin_orders_calendar_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders/calendar/nyepi": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Tetapkan tanggal Nyepi berdasarkan sumber resmi */
    put: operations["set_nyepi_api_v1_admin_orders_calendar_nyepi_put"];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders/{order_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Lihat pesanan beserta snapshot rincian */
    get: operations["read_order_api_v1_admin_orders__order_id__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Edit draft dengan versi terakhir */
    patch: operations["edit_order_api_v1_admin_orders__order_id__patch"];
    trace?: never;
  };
  "/api/v1/admin/orders/{order_id}/transition": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Ubah status atau batalkan dengan alasan */
    post: operations["transition_order_api_v1_admin_orders__order_id__transition_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders/{order_id}/corrections": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Koreksi administratif pemilik untuk pesanan terminal */
    post: operations["correct_order_api_v1_admin_orders__order_id__corrections_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders/{order_id}/audit": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Lihat riwayat perubahan sebagai pemilik */
    get: operations["read_audit_api_v1_admin_orders__order_id__audit_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders/{order_id}/payments": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Catat DP atau pelunasan aktual */
    post: operations["record_payment_api_v1_admin_orders__order_id__payments_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders/{order_id}/payments/reversals": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Koreksi penuh catatan pembayaran tanpa refund */
    post: operations["reverse_payment_api_v1_admin_orders__order_id__payments_reversals_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders/{order_id}/redemptions": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Catat batch penukaran dan lihat rekap bazar */
    post: operations["redeem_api_v1_admin_orders__order_id__redemptions_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/orders/{order_id}/redemptions/reversals": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Koreksi batch penukaran dengan alasan */
    post: operations["reverse_redemption_api_v1_admin_orders__order_id__redemptions_reversals_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/cms": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Daftar draft, publikasi, arsip dan foto pemilik */
    get: operations["catalog_api_v1_admin_cms_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/cms/drafts": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Simpan draft baru */
    post: operations["create_api_v1_admin_cms_drafts_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/cms/drafts/{item_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Perbarui draft */
    put: operations["edit_api_v1_admin_cms_drafts__item_id__put"];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/cms/{kind}/{item_id}/status": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Terbitkan, tarik publikasi atau arsipkan menu */
    post: operations["change_api_v1_admin_cms__kind___item_id__status_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/cms/media": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Unggah foto maksimum 5 MiB dan 20 megapiksel */
    post: operations["upload_api_v1_admin_cms_media_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/cms/media/{item_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Pratinjau foto pemilik */
    get: operations["preview_api_v1_admin_cms_media__item_id__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/public/catalog": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Kategori, menu dan konten terbit */
    get: operations["published_api_v1_public_catalog_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/public/media/{item_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Foto yang digunakan publikasi aktif */
    get: operations["photo_api_v1_public_media__item_id__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/users": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Daftar akun staf */
    get: operations["accounts_api_v1_admin_users_get"];
    put?: never;
    /** Tambah kasir */
    post: operations["create_cashier_api_v1_admin_users_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/admin/users/{user_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Ubah akun kasir */
    patch: operations["update_cashier_api_v1_admin_users__user_id__patch"];
    trace?: never;
  };
  "/api/v1/health": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Health */
    get: operations["health_api_v1_health_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    /** Account */
    Account: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Display Name */
      display_name: string;
      /** Username */
      username: string;
      /**
       * Role
       * @enum {string}
       */
      role: "owner" | "cashier";
      /** Active */
      active: boolean;
      /** Version */
      version: string;
    };
    /** Agreement */
    Agreement: {
      /** Organization */
      organization: string;
      /** Coupon Price */
      coupon_price?: number | null;
      /** Organization Share */
      organization_share?: number | null;
      /** Restaurant Share */
      restaurant_share?: number | null;
      /** Minimum Quantity */
      minimum_quantity?: number | null;
      /** Terms */
      terms?: string | null;
      /** Dates */
      dates?: string[];
    };
    /** AuditEvent */
    AuditEvent: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Order Id
       * Format: uuid
       */
      order_id: string;
      /**
       * Actor Id
       * Format: uuid
       */
      actor_id: string;
      /** Actor Name */
      actor_name: string;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /** Action */
      action: string;
      /** Changes */
      changes: {
        [key: string]: unknown;
      };
      /** Reason */
      reason: string | null;
    };
    /** BazaarSummary */
    BazaarSummary: {
      /** Valid Quantity */
      valid_quantity: number;
      /** Organization Total */
      organization_total: number | null;
      /** Restaurant Total */
      restaurant_total: number | null;
    };
    /** Calendar */
    Calendar: {
      /** Nyepi Date */
      nyepi_date: string | null;
      /** Orders */
      orders: components["schemas"]["Summary"][];
    };
    /** Catalog */
    Catalog: {
      /** Categories */
      categories: components["schemas"]["Category"][];
      /** Menus */
      menus: components["schemas"]["Menu"][];
      /** Content */
      content: components["schemas"]["Content"][];
      /** Media */
      media: components["schemas"]["Media"][];
    };
    /**
     * CatalogItem
     * @description Nama dan harga disalin dari katalog saat pencatatan.
     */
    CatalogItem: {
      /**
       * Menu Item Id
       * Format: uuid
       */
      menu_item_id: string;
      /** Quantity */
      quantity: number;
      /** Composition */
      composition?:
        | {
            [key: string]: unknown;
          }
        | unknown[]
        | null;
    };
    /** CatalogMatch */
    CatalogMatch: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Name */
      name: string;
      /** Category */
      category: string;
      /** Package Contents */
      package_contents: string[];
      /** Price */
      price: number | null;
    };
    /** Category */
    Category: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Version */
      version: number;
      /** Published */
      published: boolean;
      /** Name */
      name: string;
    };
    /** CategoryDraft */
    CategoryDraft: {
      /**
       * Kind
       * @constant
       */
      kind: "category";
      /** Name */
      name: string;
    };
    /** Change */
    Change: {
      /** Version */
      version: number;
      /**
       * Action
       * @enum {string}
       */
      action: "publish" | "unpublish" | "archive";
      /**
       * Verified
       * @default false
       */
      verified?: boolean;
    };
    /** Content */
    Content: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Version */
      version: number;
      /** Published */
      published: boolean;
      /** Section */
      section: ("profile" | "service" | "contact" | "hours" | "gallery") | null;
      /** Title */
      title: string;
      /** Body */
      body: string | null;
      /** Media Id */
      media_id: string | null;
      /** Service */
      service?: ("aula" | "bazar" | "rayunan") | null;
      /** Whatsapp */
      whatsapp?: string | null;
      /** Phone */
      phone?: string | null;
    };
    /** ContentDraft */
    ContentDraft: {
      /**
       * Kind
       * @constant
       */
      kind: "content";
      /**
       * Section
       * @enum {string}
       */
      section: "profile" | "service" | "contact" | "hours" | "gallery";
      /** Title */
      title: string;
      /** Body */
      body?: string | null;
      /** Media Id */
      media_id?: string | null;
      /** Service */
      service?: ("aula" | "bazar" | "rayunan") | null;
      /** Whatsapp */
      whatsapp?: string | null;
      /** Phone */
      phone?: string | null;
    };
    /**
     * Correction
     * @description Koreksi administratif pemilik tanpa mengubah status, jadwal, atau ledger.
     */
    Correction: {
      /** Version */
      version: number;
      /** Reason */
      reason: string;
      /** Customer Name */
      customer_name?: string | null;
      /** Contact */
      contact?: string | null;
      /** Notes */
      notes?: string | null;
      /** Details */
      details?: string | null;
    };
    /** CreateCashier */
    CreateCashier: {
      /**
       * Password
       * Format: password
       */
      password: string;
      /** Username */
      username: string;
      /** Display Name */
      display_name: string;
    };
    /** Credentials */
    Credentials: {
      /** Username */
      username: string;
      /**
       * Password
       * Format: password
       */
      password: string;
    };
    /** DashboardSummary */
    DashboardSummary: {
      /**
       * Day
       * Format: date
       */
      day: string;
      /** Active Count */
      active_count: number;
      /** Day Count */
      day_count: number;
      /** Unpaid Count */
      unpaid_count: number;
      /** Upcoming Count */
      upcoming_count: number;
      /** Schedule Count */
      schedule_count: number;
      /** Schedule */
      schedule: components["schemas"]["ScheduleRow"][];
      /** Upcoming */
      upcoming: components["schemas"]["UpcomingEvent"][];
    };
    /** Draft */
    Draft: {
      /** Customer Name */
      customer_name: string;
      /**
       * Kind
       * @enum {string}
       */
      kind: "regular" | "rayunan" | "hall" | "bazaar";
      /** Channel */
      channel?: ("whatsapp" | "phone") | null;
      /** Contact */
      contact?: string | null;
      /** Ordered At */
      ordered_at?: string | null;
      /** Scheduled At */
      scheduled_at?: string | null;
      /** Hall End */
      hall_end?: string | null;
      agreement?: components["schemas"]["Agreement"] | null;
      /** Details */
      details?: string | null;
      /** Notes */
      notes?: string | null;
      /** Total */
      total?: number | null;
      /** Dp Target */
      dp_target?: number | null;
      /** Items */
      items?: (
        | components["schemas"]["CatalogItem"]
        | components["schemas"]["ManualItem"]
      )[];
    };
    /**
     * Edit
     * @description Bidang yang tidak dikirim dipertahankan. Jika dikirim, items adalah daftar lengkap.
     */
    Edit: {
      /** Version */
      version: number;
      /** Customer Name */
      customer_name?: string | null;
      /** Channel */
      channel?: ("whatsapp" | "phone") | null;
      /** Contact */
      contact?: string | null;
      /** Ordered At */
      ordered_at?: string | null;
      /** Scheduled At */
      scheduled_at?: string | null;
      /** Hall End */
      hall_end?: string | null;
      agreement?: components["schemas"]["Agreement"] | null;
      /** Details */
      details?: string | null;
      /** Notes */
      notes?: string | null;
      /** Total */
      total?: number | null;
      /** Dp Target */
      dp_target?: number | null;
      /** Items */
      items?:
        | (
            | components["schemas"]["CatalogItem"]
            | components["schemas"]["ManualItem"]
            | components["schemas"]["RetainedItem"]
            | components["schemas"]["RayunanRevision"]
          )[]
        | null;
    };
    /** EditCashier */
    EditCashier: {
      /** Username */
      username: string;
      /** Display Name */
      display_name: string;
      /** Version */
      version: string;
      /**
       * Action
       * @constant
       */
      action: "edit";
    };
    /** Error */
    Error: {
      /** Detail */
      detail: string;
    };
    /** HTTPValidationError */
    HTTPValidationError: {
      /** Detail */
      detail?: components["schemas"]["ValidationError"][];
    };
    /** Item */
    Item: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Menu Item Id */
      menu_item_id: string | null;
      /** Name Snapshot */
      name_snapshot: string;
      /** Unit Price Snapshot */
      unit_price_snapshot: number | null;
      /** Composition Snapshot */
      composition_snapshot:
        | {
            [key: string]: unknown;
          }
        | unknown[]
        | null;
      /** Quantity */
      quantity: number;
    };
    /** ManualItem */
    ManualItem: {
      /** Name */
      name: string;
      /** Quantity */
      quantity: number;
      /** Unit Price */
      unit_price?: number | null;
      /** Composition */
      composition?:
        | {
            [key: string]: unknown;
          }
        | unknown[]
        | null;
    };
    /** Media */
    Media: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Alt Text */
      alt_text: string | null;
      /** Mime Type */
      mime_type: string;
      /** Size Bytes */
      size_bytes: number;
    };
    /** Menu */
    Menu: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Version */
      version: number;
      /** Published */
      published: boolean;
      /**
       * Category Id
       * Format: uuid
       */
      category_id: string;
      /** Name */
      name: string;
      /** Description */
      description: string | null;
      /** Price */
      price: number | null;
      /** Is Package */
      is_package: boolean;
      /** Package Contents */
      package_contents: string[];
      /** Available */
      available: boolean;
      /** Show Price */
      show_price: boolean;
      /** Media Id */
      media_id: string | null;
      /** Archived At */
      archived_at: string | null;
    };
    /** MenuDraft */
    MenuDraft: {
      /**
       * Kind
       * @constant
       */
      kind: "menu";
      /**
       * Category Id
       * Format: uuid
       */
      category_id: string;
      /** Name */
      name: string;
      /** Description */
      description?: string | null;
      /** Price */
      price?: number | null;
      /**
       * Is Package
       * @default false
       */
      is_package?: boolean;
      /** Package Contents */
      package_contents?: string[];
      /**
       * Available
       * @default false
       */
      available?: boolean;
      /**
       * Show Price
       * @default false
       */
      show_price?: boolean;
      /** Media Id */
      media_id?: string | null;
    };
    /** Nyepi */
    Nyepi: {
      /**
       * Nyepi Date
       * Format: date
       */
      nyepi_date: string;
    };
    /** Order */
    Order: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Customer Name */
      customer_name: string;
      /**
       * Kind
       * @enum {string}
       */
      kind: "regular" | "rayunan" | "hall" | "bazaar";
      /**
       * Status
       * @enum {string}
       */
      status:
        | "draft"
        | "confirmed"
        | "in_progress"
        | "ready"
        | "completed"
        | "cancelled";
      /** Channel */
      channel: ("whatsapp" | "phone") | null;
      /**
       * Ordered At
       * Format: date-time
       */
      ordered_at: string;
      /** Scheduled At */
      scheduled_at: string | null;
      /** Hall End */
      hall_end: string | null;
      /** Hall Conflict */
      hall_conflict: boolean;
      /** Details */
      details: string | null;
      /** Total */
      total: number | null;
      /** Dp Target */
      dp_target: number | null;
      /** Version */
      version: number;
      /** Overdue */
      overdue: boolean;
      /** Outside Hours */
      outside_hours: boolean;
      /** Is Nyepi */
      is_nyepi: boolean | null;
      agreement: components["schemas"]["Agreement"] | null;
      /** Redemptions */
      redemptions: components["schemas"]["Redemption"][];
      bazaar_summary: components["schemas"]["BazaarSummary"] | null;
      /** Contact */
      contact: string | null;
      /** Notes */
      notes: string | null;
      /** Cancellation Reason */
      cancellation_reason: string | null;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      /**
       * Created By
       * Format: uuid
       */
      created_by: string;
      /** Created By Name */
      created_by_name: string;
      /** Items */
      items: components["schemas"]["Item"][];
      /** Payments */
      payments: components["schemas"]["Payment"][];
      /** Paid */
      paid: number;
      /** Remaining */
      remaining: number | null;
    };
    /** OrderPage */
    OrderPage: {
      /** Orders */
      orders: components["schemas"]["Summary"][];
      /** Count */
      count: number;
    };
    /** Payment */
    Payment: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Amount */
      amount: number;
      /**
       * Method
       * @enum {string}
       */
      method: "cash" | "qris" | "transfer";
      /** Purpose */
      purpose: ("dp" | "settlement") | null;
      /**
       * Recorded At
       * Format: date-time
       */
      recorded_at: string;
      /**
       * Recorded By
       * Format: uuid
       */
      recorded_by: string;
      /** Recorded By Name */
      recorded_by_name: string;
      /** Reversal Of */
      reversal_of: string | null;
      /** Reason */
      reason: string | null;
    };
    /** PublicCatalog */
    PublicCatalog: {
      /** Categories */
      categories: components["schemas"]["PublicCategory"][];
      /** Menus */
      menus: components["schemas"]["PublicMenu"][];
      /** Content */
      content: components["schemas"]["PublicContent"][];
      /** Media */
      media: components["schemas"]["Media"][];
    };
    /** PublicCategory */
    PublicCategory: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Name */
      name: string;
    };
    /** PublicContent */
    PublicContent: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Section
       * @enum {string}
       */
      section: "profile" | "service" | "contact" | "hours" | "gallery";
      /** Title */
      title: string;
      /** Body */
      body: string | null;
      /** Media Id */
      media_id: string | null;
      /** Service */
      service?: ("aula" | "bazar" | "rayunan") | null;
      /** Whatsapp */
      whatsapp?: string | null;
      /** Phone */
      phone?: string | null;
    };
    /** PublicMenu */
    PublicMenu: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Name */
      name: string;
      /**
       * Category Id
       * Format: uuid
       */
      category_id: string;
      /** Description */
      description: string | null;
      /** Price */
      price: number | null;
      /** Is Package */
      is_package: boolean;
      /** Available */
      available: boolean;
      /** Media Id */
      media_id: string | null;
    };
    /**
     * RayunanComposition
     * @description Isi per paket saat kesepakatan. Lauk yang belum dipilih hanya untuk draft.
     */
    RayunanComposition: {
      /** Main */
      main: ("Gurame" | "Pepes gurame") | null;
      /** Sides */
      sides: string[];
      /** Sambal */
      sambal?: string | null;
      /** Extra */
      extra?: string | null;
      /** Notes */
      notes?: string | null;
    };
    /**
     * RayunanRevision
     * @description Perbarui varian draft tanpa membaca ulang harga atau nama katalog.
     */
    RayunanRevision: {
      /**
       * Item Id
       * Format: uuid
       */
      item_id: string;
      /** Quantity */
      quantity: number;
      /** Name */
      name: string;
      /** Unit Price */
      unit_price: number | null;
      composition: components["schemas"]["RayunanComposition"];
    };
    /** RecordPayment */
    RecordPayment: {
      /** Version */
      version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /** Amount */
      amount: number;
      /**
       * Method
       * @enum {string}
       */
      method: "cash" | "qris" | "transfer";
      /**
       * Purpose
       * @enum {string}
       */
      purpose: "dp" | "settlement";
    };
    /** RecordRedemption */
    RecordRedemption: {
      /** Version */
      version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /**
       * Redemption Date
       * Format: date
       */
      redemption_date: string;
      /** Quantity */
      quantity: number;
      /** Physical Reference */
      physical_reference?: string | null;
    };
    /** Redemption */
    Redemption: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /**
       * Redemption Date
       * Format: date
       */
      redemption_date: string;
      /** Quantity */
      quantity: number;
      /** Physical Reference */
      physical_reference: string | null;
      /**
       * Recorded By
       * Format: uuid
       */
      recorded_by: string;
      /** Recorded By Name */
      recorded_by_name: string;
      /**
       * Recorded At
       * Format: date-time
       */
      recorded_at: string;
      /** Reversal Of */
      reversal_of: string | null;
      /** Reason */
      reason: string | null;
    };
    /** ResetPassword */
    ResetPassword: {
      /**
       * Password
       * Format: password
       */
      password: string;
      /** Version */
      version: string;
      /**
       * Action
       * @constant
       */
      action: "reset";
    };
    /**
     * RetainedItem
     * @description Pertahankan snapshot item milik pesanan ini saat mengubah kuantitas.
     */
    RetainedItem: {
      /**
       * Item Id
       * Format: uuid
       */
      item_id: string;
      /** Quantity */
      quantity: number;
    };
    /** ReversePayment */
    ReversePayment: {
      /** Version */
      version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /**
       * Reversal Of
       * Format: uuid
       */
      reversal_of: string;
      /** Reason */
      reason: string;
    };
    /** ReverseRedemption */
    ReverseRedemption: {
      /** Version */
      version: number;
      /**
       * Idempotency Key
       * Format: uuid
       */
      idempotency_key: string;
      /**
       * Reversal Of
       * Format: uuid
       */
      reversal_of: string;
      /** Reason */
      reason: string;
    };
    /** Revision */
    Revision: {
      /** Version */
      version: number;
      /** Draft */
      draft:
        | components["schemas"]["CategoryDraft"]
        | components["schemas"]["MenuDraft"]
        | components["schemas"]["ContentDraft"];
    };
    /** ScheduleRow */
    ScheduleRow: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Customer Name */
      customer_name: string;
      /**
       * Kind
       * @enum {string}
       */
      kind: "regular" | "rayunan" | "hall" | "bazaar";
      /**
       * Status
       * @enum {string}
       */
      status:
        | "draft"
        | "confirmed"
        | "in_progress"
        | "ready"
        | "completed"
        | "cancelled";
      /** Details */
      details: string | null;
      /** Scheduled At */
      scheduled_at: string | null;
      /** Overdue */
      overdue: boolean;
    };
    /** SessionInfo */
    SessionInfo: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Display Name */
      display_name: string;
      /** Role */
      role: string;
      /** Csrf Token */
      csrf_token: string;
    };
    /** SetAccess */
    SetAccess: {
      /** Version */
      version: string;
      /**
       * Action
       * @enum {string}
       */
      action: "activate" | "deactivate";
    };
    /** State */
    State: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Version */
      version: number;
      /** Published */
      published: boolean;
    };
    /** Summary */
    Summary: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Customer Name */
      customer_name: string;
      /**
       * Kind
       * @enum {string}
       */
      kind: "regular" | "rayunan" | "hall" | "bazaar";
      /**
       * Status
       * @enum {string}
       */
      status:
        | "draft"
        | "confirmed"
        | "in_progress"
        | "ready"
        | "completed"
        | "cancelled";
      /** Channel */
      channel: ("whatsapp" | "phone") | null;
      /**
       * Ordered At
       * Format: date-time
       */
      ordered_at: string;
      /** Scheduled At */
      scheduled_at: string | null;
      /** Hall End */
      hall_end: string | null;
      /** Hall Conflict */
      hall_conflict: boolean;
      /** Details */
      details: string | null;
      /** Total */
      total: number | null;
      /** Dp Target */
      dp_target: number | null;
      /** Version */
      version: number;
      /** Overdue */
      overdue: boolean;
      /** Outside Hours */
      outside_hours: boolean;
      /** Is Nyepi */
      is_nyepi: boolean | null;
    };
    /** Transition */
    Transition: {
      /** Version */
      version: number;
      /**
       * Status
       * @enum {string}
       */
      status:
        | "draft"
        | "confirmed"
        | "in_progress"
        | "ready"
        | "completed"
        | "cancelled";
      /** Reason */
      reason?: string | null;
    };
    /** UpcomingEvent */
    UpcomingEvent: {
      /**
       * Id
       * Format: uuid
       */
      id: string;
      /** Customer Name */
      customer_name: string;
      /**
       * Kind
       * @enum {string}
       */
      kind: "regular" | "rayunan" | "hall" | "bazaar";
      /**
       * Day
       * Format: date
       */
      day: string;
    };
    /** ValidationError */
    ValidationError: {
      /** Location */
      loc: (string | number)[];
      /** Message */
      msg: string;
      /** Error Type */
      type: string;
      /** Input */
      input?: unknown;
      /** Context */
      ctx?: Record<string, never>;
    };
  };
  responses: never;
  parameters: never;
  requestBodies: never;
  headers: never;
  pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
  login_api_v1_auth_login_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Credentials"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["SessionInfo"];
        };
      };
      /** @description Validation Error */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  me_api_v1_auth_me_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["SessionInfo"];
        };
      };
    };
  };
  logout_api_v1_auth_logout_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
    };
  };
  list_orders_api_v1_admin_orders_get: {
    parameters: {
      query?: {
        q?: string | null;
        date?: string | null;
        kind?: ("regular" | "rayunan" | "hall" | "bazaar") | null;
        status?:
          | (
              | "draft"
              | "confirmed"
              | "in_progress"
              | "ready"
              | "completed"
              | "cancelled"
            )
          | null;
        limit?: number;
        offset?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["OrderPage"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  create_order_api_v1_admin_orders_post: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Draft"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Order"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  search_catalog_api_v1_admin_orders_catalog_get: {
    parameters: {
      query: {
        q: string;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["CatalogMatch"][];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  dashboard_summary_api_v1_admin_orders_summary_get: {
    parameters: {
      query?: {
        date?: string | null;
        kind?: ("regular" | "rayunan" | "hall" | "bazaar") | null;
        offset?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DashboardSummary"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  calendar_api_v1_admin_orders_calendar_get: {
    parameters: {
      query: {
        year: number;
        month: number;
        hall?: boolean;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Calendar"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  set_nyepi_api_v1_admin_orders_calendar_nyepi_put: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Nyepi"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Nyepi"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  read_order_api_v1_admin_orders__order_id__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        order_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Order"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  edit_order_api_v1_admin_orders__order_id__patch: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path: {
        order_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Edit"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Order"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  transition_order_api_v1_admin_orders__order_id__transition_post: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path: {
        order_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Transition"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Order"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  correct_order_api_v1_admin_orders__order_id__corrections_post: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path: {
        order_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Correction"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Order"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  read_audit_api_v1_admin_orders__order_id__audit_get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        order_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["AuditEvent"][];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  record_payment_api_v1_admin_orders__order_id__payments_post: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path: {
        order_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RecordPayment"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Order"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  reverse_payment_api_v1_admin_orders__order_id__payments_reversals_post: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path: {
        order_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ReversePayment"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Order"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  redeem_api_v1_admin_orders__order_id__redemptions_post: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path: {
        order_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RecordRedemption"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Order"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  reverse_redemption_api_v1_admin_orders__order_id__redemptions_reversals_post: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path: {
        order_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ReverseRedemption"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Order"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak atau CSRF tidak valid */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Pesanan tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Versi, status, atau jadwal bertentangan */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  catalog_api_v1_admin_cms_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Catalog"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Konflik data */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Foto terlalu besar */
      413: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Format tidak didukung */
      415: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  create_api_v1_admin_cms_drafts_post: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json":
          | components["schemas"]["CategoryDraft"]
          | components["schemas"]["MenuDraft"]
          | components["schemas"]["ContentDraft"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["State"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Konflik data */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Foto terlalu besar */
      413: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Format tidak didukung */
      415: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  edit_api_v1_admin_cms_drafts__item_id__put: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path: {
        item_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Revision"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["State"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Konflik data */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Foto terlalu besar */
      413: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Format tidak didukung */
      415: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  change_api_v1_admin_cms__kind___item_id__status_post: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path: {
        kind: "category" | "menu" | "content";
        item_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Change"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["State"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Konflik data */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Foto terlalu besar */
      413: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Format tidak didukung */
      415: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  upload_api_v1_admin_cms_media_post: {
    parameters: {
      query?: never;
      header: {
        /** @description Teks alternatif dengan pengodean URL */
        "x-image-alt"?: string | null;
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "image/jpeg": string;
        "image/png": string;
        "image/webp": string;
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Media"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Konflik data */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Foto terlalu besar */
      413: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Format tidak didukung */
      415: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  preview_api_v1_admin_cms_media__item_id__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        item_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Konflik data */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Foto terlalu besar */
      413: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Format tidak didukung */
      415: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  published_api_v1_public_catalog_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["PublicCatalog"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Konflik data */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Foto terlalu besar */
      413: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Format tidak didukung */
      415: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  photo_api_v1_public_media__item_id__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        item_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Konflik data */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Foto terlalu besar */
      413: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Format tidak didukung */
      415: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  accounts_api_v1_admin_users_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Account"][];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Kasir tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Konflik data */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  create_cashier_api_v1_admin_users_post: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CreateCashier"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Account"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Kasir tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Konflik data */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  update_cashier_api_v1_admin_users__user_id__patch: {
    parameters: {
      query?: never;
      header: {
        /** @description Token sesi dari login atau /auth/me */
        "X-CSRF-Token": string;
      };
      path: {
        user_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json":
          | components["schemas"]["EditCashier"]
          | components["schemas"]["ResetPassword"]
          | components["schemas"]["SetAccess"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Account"];
        };
      };
      /** @description Sesi tidak valid */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Akses ditolak */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Kasir tidak ditemukan */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Konflik data */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Data tidak valid */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
      /** @description Layanan data belum tersedia */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Error"];
        };
      };
    };
  };
  health_api_v1_health_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": {
            [key: string]: string;
          };
        };
      };
    };
  };
}
