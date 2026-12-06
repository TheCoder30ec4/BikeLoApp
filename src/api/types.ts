// Hand-written from docs/contracts/openapi.json (backend origin/main).
// Rules: bike/part/lead ids are uuid strings; user and sell/insurance row ids are integers;
// nullable fields are `string | null`; request bodies carry ONLY the keys the strict server accepts.

// ---------- shared ----------

export type Role = 'user' | 'admin';
export type UserStatus = 'active' | 'inactive';
export type VehicleType = 'new' | 'existing';
export type DocumentKind = 'invoice' | 'rc_card';
/** ISO 8601 date-time string as sent by the server. */
export type IsoDateTime = string;

export interface Message {
  message: string;
}

export interface ValidationErrorItem {
  loc: (string | number)[];
  msg: string;
  type: string;
}

/** Every error body: `{detail: string}`, or `{detail: ValidationErrorItem[]}` for 422. */
export interface ErrorBody {
  detail: string | ValidationErrorItem[];
}

export interface Health {
  status: 'ok' | 'degraded';
  db: 'ok' | 'error';
}

/** Admin lists (/sell-listings/, /sell-bikes/): body array + X-Total-Count header. */
export interface Paged<T> {
  items: T[];
  total: number;
}

/** limit 1-100 (server default 50), offset >= 0. */
export interface ListParams {
  limit?: number;
  offset?: number;
}

/** A local file for multipart upload. Take name/type from the picked asset; any non-http uri is local. */
export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}

// ---------- auth ----------

export interface SignupBody {
  name: string; // 1-100
  email: string;
  password: string; // 8-72 (bytes)
  phone: string; // 7-20
}

export interface SignupResponse {
  message: string;
  email: string; // lowercased
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
}

export interface RefreshBody {
  refresh_token: string;
}

export interface LogoutBody {
  refresh_token: string;
}

export interface VerifyOtpBody {
  email: string;
  /** 4-10 chars. The wire key really is `verify-otp`. */
  'verify-otp': string;
}

export interface ResendOtpBody {
  email: string;
}

export interface ForgotPasswordBody {
  email: string;
}

export interface ResetPasswordBody {
  email: string;
  'verify-otp': string; // 4-10
  new_password: string; // 8-72
}

// ---------- users ----------

/**
 * The one user shape (GET/PATCH /users/me, GET/POST/PATCH /users).
 * openapi UserResponseDTO has NO created_at (task.md lists it); it is optional here and absent on the wire today.
 */
export interface Me {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: Role;
  status: UserStatus;
  is_verified: boolean;
  created_at?: IsoDateTime;
}
export type User = Me;

/** PATCH /users/me. At least one key; null is rejected (422). */
export interface UpdateMeBody {
  name?: string; // 1-100
  phone?: string; // 7-20
}

/** PATCH /users/{id}. Never email or password. At least one key; null rejected. */
export interface AdminUserUpdateBody {
  name?: string;
  phone?: string;
  role?: Role;
  status?: UserStatus;
}

/** POST /users (admin). Returns 200 + User. */
export interface AdminUserCreateBody {
  name: string; // 1-100
  email: string;
  password: string; // 8-72
  phone: string; // 7-20
  role?: Role; // default 'user'
  status?: UserStatus; // default 'active'
}

// ---------- bikes ----------

export interface BikeImage {
  id: number;
  /** Root-relative, e.g. /static/bikes/12/abc.jpg. Render via imageUrl(). */
  url: string;
  created_at: IsoDateTime;
}

export interface Bike {
  id: string; // uuid
  make: string;
  model_name: string;
  year: number;
  km_driven: number;
  ownership: number; // number of owners, >= 1
  price: number; // whole rupees
  insurance: boolean;
  is_new: boolean;
  description: string | null;
  is_ad: boolean;
  image_count: number; // 0-6
  created_at: IsoDateTime;
  updated_at: IsoDateTime | null;
  images: BikeImage[]; // max 6
}

/**
 * Input to bikes.create (POST /bikes/, multipart). The api module sends booleans as 'true'/'false'
 * and files as image_1..image_6 (max 6). Note `ads` here vs `is_ad` on update/response.
 */
export interface BikeCreateInput {
  make: string;
  model_name: string; // required, min 1
  description?: string;
  year: number; // 1900-2100
  km_driven: number; // >= 0
  ownership: number; // >= 1
  price: number; // >= 0, rupees
  insurance: boolean;
  is_new: boolean;
  ads: boolean;
  images: UploadFile[]; // 0-6
}

/** PUT /bikes/{id}, JSON, strict partial. NO `images` key. Null allowed only for description. */
export interface BikeUpdateBody {
  make?: string;
  model_name?: string;
  year?: number;
  km_driven?: number;
  ownership?: number;
  price?: number;
  insurance?: boolean;
  is_new?: boolean;
  description?: string | null;
  is_ad?: boolean;
}

export const BIKE_UPDATE_KEYS = [
  'make',
  'model_name',
  'year',
  'km_driven',
  'ownership',
  'price',
  'insurance',
  'is_new',
  'description',
  'is_ad',
] as const satisfies readonly (keyof BikeUpdateBody)[];

export const MAX_BIKE_IMAGES = 6;

// ---------- spare parts ----------

export interface SparePartImage {
  id: number;
  /** Root-relative, e.g. /static/spare_parts/3/abc.png. */
  url: string;
  created_at: IsoDateTime;
}

export interface SparePart {
  id: string; // uuid
  name: string;
  brand: string | null;
  compatible_models: string | null;
  price: number; // whole rupees
  condition: string | null;
  description: string | null;
  is_available: boolean;
  image_count: number; // 0-5
  created_at: IsoDateTime;
  updated_at: IsoDateTime; // not nullable for parts (unlike bikes)
  images: SparePartImage[]; // max 5
}

/**
 * Input to parts.create / parts.update (multipart). The api module sends is_available as 'true'/'false',
 * files as image_1..image_5, and only keys that are !== undefined.
 * On update, sending any image REPLACES the whole image set; omitting images keeps them.
 * There is no per-image delete for parts.
 */
export interface PartInput {
  name: string; // min 1
  brand?: string;
  compatible_models?: string;
  price: number; // >= 0
  condition?: string;
  description?: string;
  is_available?: boolean; // create default true
  images?: UploadFile[]; // 0-5
}
export type PartUpdateInput = Partial<PartInput>;

export const MAX_PART_IMAGES = 5;

// ---------- leads ----------

interface LeadCommon {
  name: string; // 1-100
  phone: string; // 7-20
  message?: string | null; // <= 1000
}
/** POST /leads/capture (auth). Exactly one of bike_id / part_id. Returns 202 Message. */
export type LeadBody =
  | (LeadCommon & { bike_id: string; part_id?: never })
  | (LeadCommon & { part_id: string; bike_id?: never });

// ---------- sell listings ----------

/** POST /sell-listings/ (auth, JSON). */
export interface SellListingBody {
  model: string; // 1-200
  year: number; // int 1900-2100
  no_of_owners: number; // int >= 1
  insurance_available: boolean;
  finance_hypothecation: boolean;
  original_rc_available: boolean;
}

export interface SellListing extends SellListingBody {
  id: number;
  user_id: number;
  created_at: IsoDateTime;
}

// ---------- insurance (POST /sell-bikes/) ----------

/**
 * Input to insurance.create (multipart). Files: PDF/JPEG/PNG, max 10 MB.
 * The api module trims+uppercases registration_no.
 */
export type InsuranceInput =
  | {
      vehicle_type: 'new';
      brand: string;
      model: string;
      year: number; // 1900-2100
      ex_showroom: number; // >= 0
      invoice: UploadFile;
    }
  | {
      vehicle_type: 'existing';
      registration_no: string;
      brand: string;
      model: string;
      year: number;
      rc_card: UploadFile;
    };

/** openapi SellBikeResponse. */
export interface InsuranceRequest {
  id: number;
  user_id: number;
  vehicle_type: VehicleType;
  registration_no: string | null;
  brand: string;
  model: string;
  year: number;
  ex_showroom: number | null;
  /** Protected API path '/sell-bikes/{id}/documents/invoice'; fetch with Bearer. */
  invoice_url: string | null;
  /** Protected API path '/sell-bikes/{id}/documents/rc_card'; fetch with Bearer. */
  rc_card_url: string | null;
  created_at: IsoDateTime;
  updated_at: IsoDateTime | null;
}
export type SellBikeResponse = InsuranceRequest;

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
