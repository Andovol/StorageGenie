import type {
  AiSettings,
  AnalyticsInsightResult,
  AnalyticsSummary,
  AssetListResponse,
  AssetRelation,
  Assertion,
  CandidateSplitResponse,
  ChatCorrectionResponse,
  ChatResponse,
  ExpiryStatusResponse,
  LocationListResponse,
  OpenedCountdownResponse,
  OpenedDateClearResponse,
  OpenedDateResponse,
  PlanningRunResult,
  PlanningSuggestion,
  PlanningSuggestionListResponse,
  RelationListResponse,
  Reminder,
  ReminderListResponse,
} from "./types";

const BASE = import.meta.env.VITE_API_BASE || "http://localhost:8003";

export function buildUrl(path: string, params: Record<string, string> = {}): string {
  const u = new URL(BASE + path);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") u.searchParams.set(k, v);
  });
  return u.toString();
}

function parseRfc9457(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const b = body as Record<string, unknown>;
    if (typeof b.detail === "string" && b.detail) return b.detail;
    if (typeof b.title === "string" && b.title) {
      const detail = typeof b.detail === "string" ? `: ${b.detail}` : "";
      return `${b.title}${detail}`;
    }
  }
  return fallback;
}

export async function apiGet<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const r = await fetch(buildUrl(path, params));
  if (!r.ok) {
    const body = await r.json().catch(() => ({ detail: r.statusText }));
    throw new Error(parseRfc9457(body, `GET ${path} failed: ${r.status}`));
  }
  return r.json() as Promise<T>;
}

export async function apiPost<T>(
  path: string,
  body: unknown,
  params: Record<string, string> = {},
  headers: Record<string, string> = {}
): Promise<T> {
  const r = await fetch(buildUrl(path, params), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const b = await r.json().catch(() => ({ detail: r.statusText }));
    throw new Error(parseRfc9457(b, `POST ${path} failed: ${r.status}`));
  }
  return r.json() as Promise<T>;
}

export async function apiPatch<T>(
  path: string,
  body: unknown,
  params: Record<string, string> = {},
  headers: Record<string, string> = {}
): Promise<T> {
  const r = await fetch(buildUrl(path, params), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const b = await r.json().catch(() => ({ detail: r.statusText }));
    throw new Error(parseRfc9457(b, `PATCH ${path} failed: ${r.status}`));
  }
  return r.json() as Promise<T>;
}

export async function apiPut<T>(
  path: string,
  body: unknown,
  params: Record<string, string> = {},
  headers: Record<string, string> = {}
): Promise<T> {
  const r = await fetch(buildUrl(path, params), {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const b = await r.json().catch(() => ({ detail: r.statusText }));
    throw new Error(parseRfc9457(b, `PUT ${path} failed: ${r.status}`));
  }
  return r.json() as Promise<T>;
}

export async function apiDelete<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const r = await fetch(buildUrl(path, params), { method: "DELETE" });
  if (!r.ok) {
    const b = await r.json().catch(() => ({ detail: r.statusText }));
    throw new Error(parseRfc9457(b, `DELETE ${path} failed: ${r.status}`));
  }
  return r.json() as Promise<T>;
}

// SG-113: location tree reads/writes. Every route answers 404 while the
// backend dormancy flag is OFF; the UI treats that as "section hidden".
export function fetchLocations(householdId: string) {
  return apiGet<LocationListResponse>("/v1/locations", { household_id: householdId });
}

export function assignAssetLocation(assetId: string, locationId: string, householdId: string) {
  return apiPost<{ status: string; asset_id: string; location_id: string }>(
    `/v1/assets/${assetId}/locations`,
    { location_id: locationId },
    { household_id: householdId }
  );
}

export function unassignAssetLocation(assetId: string, locationId: string, householdId: string) {
  return apiDelete<{ status: string; asset_id: string; location_id: string }>(
    `/v1/assets/${assetId}/locations/${locationId}`,
    { household_id: householdId }
  );
}

// SG-114: asset-relation reads/writes. Every relation route answers 404 while
// the backend dormancy flag is OFF; the UI treats that as "section hidden".
export function fetchRelations(assetId: string, householdId: string) {
  return apiGet<RelationListResponse>(`/v1/assets/${assetId}/relations`, {
    household_id: householdId,
  });
}

export function createRelation(
  assetId: string,
  toAssetId: string,
  relationType: string,
  householdId: string
) {
  return apiPost<AssetRelation>(
    `/v1/assets/${assetId}/relations`,
    { to_asset_id: toAssetId, relation_type: relationType },
    { household_id: householdId }
  );
}

export function deleteRelation(assetId: string, relationId: string, householdId: string) {
  return apiDelete<{ status: string; id: string }>(
    `/v1/assets/${assetId}/relations/${relationId}`,
    { household_id: householdId }
  );
}

// SG-114: the household asset list backs the relation target picker and the
// id -> display-name map. Read-only; the catalog list route is never dormant.
export function fetchHouseholdAssets(householdId: string) {
  return apiGet<AssetListResponse>("/v1/assets", { household_id: householdId });
}

export function fetchAiSettings() {
  return apiGet<AiSettings>("/v1/settings/ai");
}

export function updateAiModel(modelId: string) {
  return apiPut<AiSettings>("/v1/settings/ai", { model_id: modelId });
}

export class UploadEvidenceError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "UploadEvidenceError";
    this.status = status;
  }
}

export async function uploadEvidence(
  householdId: string,
  file: File
): Promise<{ id: string; sha256: string; storage_key: string; size_bytes: number }> {
  const fd = new FormData();
  fd.append("file", file);
  const r = await fetch(buildUrl("/v1/evidence", { household_id: householdId }), {
    method: "POST",
    body: fd,
  });
  if (!r.ok) {
    const b = await r.json().catch(() => ({ detail: r.statusText }));
    throw new UploadEvidenceError(parseRfc9457(b, `Upload failed: ${r.status}`), r.status);
  }
  return r.json();
}

// SG-409 W-c2: the Wardrobe palette probe. 404 means the hidden section is
// off (the switch `sg_wardrobe_enabled`); any other failure throws.
export type WardrobePaletteResult = { notFound: true } | { notFound: false; items: string[] };

export async function fetchWardrobePalette(): Promise<WardrobePaletteResult> {
  const r = await fetch(buildUrl("/v1/wardrobe/palette"));
  if (r.status === 404) return { notFound: true };
  if (!r.ok) {
    const body = await r.json().catch(() => ({ detail: r.statusText }));
    throw new Error(parseRfc9457(body, `GET /v1/wardrobe/palette failed: ${r.status}`));
  }
  const data = (await r.json()) as { items?: string[] };
  return { notFound: false, items: data.items ?? [] };
}

// SG-411 W-c3 additions only: household people, garment save, save error.
// The household's people come from GET /v1/households/{id}/users
// (backend/app/api/v1/users.py:12-17, UserOut backend/app/schemas/user.py:11-17);
// a body that is not an array counts as a failure.
export type HouseholdUser = {
  id: string;
  household_id: string;
  display_name: string;
  email?: string | null;
};

export async function fetchHouseholdUsers(householdId: string): Promise<HouseholdUser[]> {
  const data = await apiGet<unknown>(`/v1/households/${householdId}/users`);
  if (!Array.isArray(data)) throw new Error(`GET /v1/households/${householdId}/users failed: not an array`);
  return data as HouseholdUser[];
}

export class WardrobeSaveError extends Error {
  status: number;
  detail: string | null;

  constructor(message: string, status: number, detail: string | null) {
    super(message);
    this.name = "WardrobeSaveError";
    this.status = status;
    this.detail = detail;
  }
}

export type GarmentCreateBody = {
  part: string;
  colour: string;
  colour2?: string;
  size?: string;
  wearer_id?: string;
  display_name?: string;
  evidence_id: string;
  crop?: { x: number; y: number; w: number; h: number };
};

export async function createGarment(
  householdId: string,
  body: GarmentCreateBody
): Promise<Record<string, unknown>> {
  const r = await fetch(buildUrl("/v1/wardrobe/garments", { household_id: householdId }), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const parsed = (await r.json().catch(() => ({ detail: r.statusText }))) as {
      detail?: unknown;
    };
    const detail = typeof parsed.detail === "string" ? parsed.detail : null;
    throw new WardrobeSaveError(
      detail ?? `POST /v1/wardrobe/garments failed: ${r.status}`,
      r.status,
      detail
    );
  }
  return (await r.json()) as Record<string, unknown>;
}

// SG-414 W-d1 additions only: the household's garments, newest first
// (backend/app/services/wardrobe.py:520-537; each item as :186-198 returns,
// with photo {evidence_id, crop} or null).
// SG-416 W-d2 additions only: `sources`/`version` ride along as optional
// fields (wardrobe.py:186-198 builds them); every older reader ignores them.
export type WardrobeGarment = {
  id: string;
  display_name: string | null;
  part: string;
  colour: string | null;
  colour2?: string | null;
  size?: string | null;
  wearer_id: string | null;
  photo: { evidence_id: string; crop: { x: number; y: number; w: number; h: number } | null } | null;
  sources?: Record<string, string>;
  version?: number;
};

export async function fetchGarments(
  householdId: string,
  filters?: { part?: string; colour?: string; wearer?: string }
): Promise<WardrobeGarment[]> {
  const data = await apiGet<{ items?: WardrobeGarment[] }>("/v1/wardrobe/garments", {
    household_id: householdId,
    ...(filters?.part ? { part: filters.part } : {}),
    ...(filters?.colour ? { colour: filters.colour } : {}),
    ...(filters?.wearer ? { wearer: filters.wearer } : {}),
  });
  return data.items ?? [];
}

// SG-416 W-d2 additions only: one garment, status-carrying. Any 404 answers
// `{notFound: true, detail}` (`detail` the body's string or null); 200
// answers `{notFound: false, garment}`; anything else throws.
export type FetchGarmentResult =
  | { notFound: true; detail: string | null }
  | { notFound: false; garment: WardrobeGarment };

export async function fetchGarment(
  householdId: string,
  garmentId: string
): Promise<FetchGarmentResult> {
  const r = await fetch(
    buildUrl(`/v1/wardrobe/garments/${garmentId}`, { household_id: householdId })
  );
  if (r.status === 404) {
    const parsed = (await r.json().catch(() => null)) as { detail?: unknown } | null;
    const detail =
      parsed && typeof parsed.detail === "string" ? parsed.detail : null;
    return { notFound: true, detail };
  }
  if (!r.ok) {
    const body = await r.json().catch(() => ({ detail: r.statusText }));
    throw new Error(
      parseRfc9457(body, `GET /v1/wardrobe/garments/${garmentId} failed: ${r.status}`)
    );
  }
  const garment = (await r.json()) as WardrobeGarment;
  return { notFound: false, garment };
}

// SG-422 W-d4 additions only: one garment edit, guarded by the version the
// page loaded (`If-Match` always sent); a failure throws WardrobeSaveError
// with status and detail exactly as createGarment does.
export type GarmentPatchBody = {
  part?: string;
  colour?: string;
  colour2?: string | null;
  size?: string | null;
  wearer_id?: string | null;
  display_name?: string | null;
  evidence_id?: string;
  crop?: { x: number; y: number; w: number; h: number } | null;
};

export async function patchGarment(
  householdId: string,
  garmentId: string,
  version: number,
  body: GarmentPatchBody
): Promise<WardrobeGarment> {
  const r = await fetch(buildUrl(`/v1/wardrobe/garments/${garmentId}`, { household_id: householdId }), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "If-Match": String(version) },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const parsed = (await r.json().catch(() => ({ detail: r.statusText }))) as {
      detail?: unknown;
    };
    const detail = typeof parsed.detail === "string" ? parsed.detail : null;
    throw new WardrobeSaveError(
      detail ?? `PATCH /v1/wardrobe/garments/${garmentId} failed: ${r.status}`,
      r.status,
      detail
    );
  }
  return (await r.json()) as WardrobeGarment;
}

// SG-272 G1/G2: one all-or-nothing Gone action with a reason, and its Put-back undo.
export function markGone(assetId: string, householdId: string, reason: string) {
  return apiPost<import("./types").Asset>(
    `/v1/assets/${assetId}/gone`,
    { reason },
    { household_id: householdId }
  );
}

export function putBack(assetId: string, householdId: string) {
  return apiPost<import("./types").Asset>(
    `/v1/assets/${assetId}/put-back`,
    {},
    { household_id: householdId }
  );
}

// SG-272 G3: server-side −1/+1 so two quick taps from a stale view cannot lose one.
export function decrementQuantity(assetId: string, householdId: string) {
  return apiPost<import("./types").Asset>(
    `/v1/assets/${assetId}/quantity/decrement`,
    {},
    { household_id: householdId }
  );
}

export function incrementQuantity(assetId: string, householdId: string) {
  return apiPost<import("./types").Asset>(
    `/v1/assets/${assetId}/quantity/increment`,
    {},
    { household_id: householdId }
  );
}

export function candidateDecision(
  candidateId: string,
  householdId: string,
  action: "accept" | "edit" | "hold" | "reject",
  correctedFields: Record<string, unknown> = {},
  options: { asNewPack?: boolean } = {}
) {
  return apiPost<{
    candidate_id?: string;
    id?: string;
    state: string;
    asset_id?: string;
    status?: string;
    created?: boolean;
  }>(
    `/v1/candidates/${candidateId}/decision`,
    // SG-304 G2: `as_new_pack` rides only when asked; the default body is unchanged.
    {
      action,
      corrected_fields: correctedFields,
      ...(options.asNewPack ? { as_new_pack: true } : {}),
    },
    { household_id: householdId }
  );
}

export function candidateSplit(
  candidateId: string,
  householdId: string,
  itemIndexes: number[]
) {
  return apiPost<CandidateSplitResponse>(
    `/v1/candidates/${candidateId}/split`,
    { item_indexes: itemIndexes },
    { household_id: householdId }
  );
}

export function resolveReviewTask(taskId: string, householdId: string) {
  return apiPost<{ id: string; status: string }>(
    `/v1/review-tasks/${taskId}/resolve`,
    {},
    { household_id: householdId }
  );
}

export function enterManualExpiry(
  assetId: string,
  householdId: string,
  payload: { expiry_date: string; date_type: string; source_evidence_ids?: string[] },
  versionToken?: string
) {
  return apiPost<{ asset_id: string; assertion: Assertion; resolved_review_task_ids: string[] }>(
    `/v1/plugins/expiry-tracker/assets/${assetId}/expiry`,
    payload,
    { household_id: householdId },
    versionToken ? { "If-Match": versionToken } : {}
  );
}

export function clearExpiryDate(
  assetId: string,
  householdId: string,
  versionToken?: string
) {
  return apiPost<{ asset_id: string; assertion: Assertion | null }>(
    `/v1/plugins/expiry-tracker/assets/${assetId}/expiry/clear`,
    {},
    { household_id: householdId },
    versionToken ? { "If-Match": versionToken } : {}
  );
}

export function classifyAsset(
  assetId: string,
  householdId: string,
  category: string,
  versionToken?: string
) {
  return apiPost<{
    plugin_id: string;
    version: string;
    classification: { category: string; label: string };
    expiry_assertion: Assertion | null;
    review_task: string | null;
    resolved_review_task_ids: string[];
  }>(
    `/v1/plugins/expiry-tracker/assets/${assetId}/classification`,
    { category },
    { household_id: householdId },
    versionToken ? { "If-Match": versionToken } : {}
  );
}

export function runPlanning(householdId: string) {
  return apiPost<PlanningRunResult>("/v1/planning/run", {}, { household_id: householdId });
}

export function fetchPlanningSuggestions(householdId: string, status?: string) {
  return apiGet<PlanningSuggestionListResponse>("/v1/planning/suggestions", {
    household_id: householdId,
    ...(status ? { status } : {}),
  });
}

export function confirmPlanningSuggestion(suggestionId: string, householdId: string) {
  return apiPost<PlanningSuggestion>(
    `/v1/planning/suggestions/${suggestionId}/confirm`,
    {},
    { household_id: householdId }
  );
}

export function dismissPlanningSuggestion(
  suggestionId: string,
  householdId: string,
  reason?: string
) {
  return apiPost<PlanningSuggestion>(
    `/v1/planning/suggestions/${suggestionId}/dismiss`,
    { reason: reason ?? null },
    { household_id: householdId }
  );
}

export function sendChat(category: string, householdId: string, message: string) {
  return apiPost<ChatResponse>(
    `/v1/chat/${category}`,
    { message },
    { household_id: householdId }
  );
}

export function fetchAnalyticsSummary(householdId: string) {
  return apiGet<AnalyticsSummary>("/v1/analytics/summary", {
    household_id: householdId,
  });
}

// SG-108: reader for the SG-107 urgency engine. An unset category is dropped
// by `buildUrl` (empty-string params never reach the URL), so the default
// request carries only the household scope.
export function fetchExpiryStatus(householdId: string, category?: string) {
  return apiGet<ExpiryStatusResponse>("/v1/plugins/expiry-tracker/status", {
    household_id: householdId,
    category: category ?? "",
  });
}

// SG-240: the opened-date countdown rows and the one write that records a date.
// `asOf` is optional; an empty string is dropped by `buildUrl` so the server
// applies its live UTC day.
export function fetchOpenedCountdown(householdId: string, asOf?: string) {
  return apiGet<OpenedCountdownResponse>("/v1/plugins/expiry-tracker/opened", {
    household_id: householdId,
    as_of: asOf ?? "",
  });
}

export function recordOpenedDate(assetId: string, householdId: string, openedDate: string) {
  return apiPost<OpenedDateResponse>(
    `/v1/plugins/expiry-tracker/assets/${assetId}/opened`,
    { opened_date: openedDate },
    { household_id: householdId }
  );
}

export function clearOpenedDate(assetId: string, householdId: string) {
  return apiPost<OpenedDateClearResponse>(
    `/v1/plugins/expiry-tracker/assets/${assetId}/opened/clear`,
    {},
    { household_id: householdId }
  );
}

// SG-233: in-app reminder reads and transitions, shaped by the reminders API.
export function fetchReminders(householdId: string) {
  return apiGet<ReminderListResponse>("/v1/reminders", {
    household_id: householdId,
  });
}

export function markReminderRead(reminderId: string, householdId: string) {
  return apiPost<Reminder>(
    `/v1/reminders/${reminderId}/read`,
    {},
    { household_id: householdId }
  );
}

export function dismissReminder(reminderId: string, householdId: string) {
  return apiPost<Reminder>(
    `/v1/reminders/${reminderId}/dismiss`,
    {},
    { household_id: householdId }
  );
}

export function generateAnalyticsInsights(householdId: string) {
  return apiPost<AnalyticsInsightResult>(
    "/v1/analytics/insights",
    {},
    { household_id: householdId }
  );
}

export function logChatCorrection(category: string, householdId: string, message: string) {
  return apiPost<ChatCorrectionResponse>(
    `/v1/chat/${category}/corrections`,
    { message },
    { household_id: householdId }
  );
}
