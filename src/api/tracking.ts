// 물류 이동이력 추적 API (/api/v1/tracking)
import { apiClient } from './client';

export interface ContainerType {
  id: number;
  code: string;
  name: string;
  category: string | null;
  capacity: number | null;
  capacity_unit: string | null;
  rules: Record<string, unknown>;
  description: string | null;
  is_active: boolean;
}

export interface TrackingLocation {
  id: number;
  code: string;
  name: string;
  zone: string | null;
  floor: string | null;
  x_coord: number | null;
  y_coord: number | null;
  layout_ref: string | null;
  is_active: boolean;
}

export interface ContentLine {
  part_number?: string;
  qty?: number;
  [key: string]: unknown;
}

export interface HandlingUnit {
  id: number;
  code: string;
  status: 'stored' | 'in_transit' | 'retired' | string;
  is_active: boolean;
  container_type_id: number;
  container_type_code: string | null;
  container_type_name: string | null;
  category: string | null;
  current_location_id: number | null;
  current_location_code: string | null;
  current_location_name: string | null;
  contents: ContentLine[];
  attributes: Record<string, unknown>;
  note: string | null;
}

export interface Movement {
  id: number;
  handling_unit_id: number;
  handling_unit_code: string | null;
  from_location_id: number | null;
  from_location_code: string | null;
  from_location_name: string | null;
  to_location_id: number;
  to_location_code: string | null;
  to_location_name: string | null;
  departed_at: string;
  arrived_at: string | null;
  status: 'in_transit' | 'completed' | 'cancelled' | string;
  transit_sec: number | null;
  carrier: string | null;
  worker: string | null;
  contents: ContentLine[];
  source: string;
  note: string | null;
  dwell_sec?: number | null;
  dwell_ongoing?: boolean;
}

export interface LeadTimeRow {
  from_location_id: number | null;
  from_location_code: string | null;
  from_location_name: string | null;
  to_location_id: number;
  to_location_code: string | null;
  to_location_name: string | null;
  count: number;
  avg_sec: number;
  median_sec: number;
  p90_sec: number;
  min_sec: number;
  max_sec: number;
}

const base = '/tracking';

export const trackingApi = {
  rules: async () => (await apiClient.get<Record<string, string>>(`${base}/rules`)).data,
  containerTypes: async (includeInactive = false) =>
    (await apiClient.get<ContainerType[]>(`${base}/container-types`, { params: { include_inactive: includeInactive } })).data,
  createContainerType: async (body: Partial<ContainerType>) => (await apiClient.post<ContainerType>(`${base}/container-types`, body)).data,
  updateContainerType: async (id: number, body: Partial<ContainerType>) =>
    (await apiClient.patch<ContainerType>(`${base}/container-types/${id}`, body)).data,

  locations: async (includeInactive = false) =>
    (await apiClient.get<TrackingLocation[]>(`${base}/locations`, { params: { include_inactive: includeInactive } })).data,
  createLocation: async (body: Partial<TrackingLocation>) => (await apiClient.post<TrackingLocation>(`${base}/locations`, body)).data,
  updateLocation: async (id: number, body: Partial<TrackingLocation>) =>
    (await apiClient.patch<TrackingLocation>(`${base}/locations/${id}`, body)).data,

  units: async (params: Record<string, unknown> = {}) => (await apiClient.get<HandlingUnit[]>(`${base}/units`, { params })).data,
  createUnit: async (body: Partial<HandlingUnit>) => (await apiClient.post<HandlingUnit>(`${base}/units`, body)).data,
  updateUnit: async (id: number, body: Partial<HandlingUnit>) => (await apiClient.patch<HandlingUnit>(`${base}/units/${id}`, body)).data,
  unitHistory: async (id: number) =>
    (await apiClient.get<{ unit: HandlingUnit; movements: Movement[] }>(`${base}/units/${id}/history`)).data,

  movements: async (params: Record<string, unknown> = {}) => (await apiClient.get<Movement[]>(`${base}/movements`, { params })).data,
  createMovement: async (body: Record<string, unknown>) => (await apiClient.post<Movement>(`${base}/movements`, body)).data,
  arrive: async (id: number, arrived_at?: string) =>
    (await apiClient.post<Movement>(`${base}/movements/${id}/arrive`, { arrived_at })).data,
  cancel: async (id: number) => (await apiClient.post<Movement>(`${base}/movements/${id}/cancel`)).data,
  updateMovement: async (id: number, body: Record<string, unknown>) =>
    (await apiClient.patch<Movement>(`${base}/movements/${id}`, body)).data,

  leadTimes: async (params: Record<string, unknown> = {}) => (await apiClient.get<LeadTimeRow[]>(`${base}/lead-times`, { params })).data,
};

// ── 표시 도우미 ───────────────────────────────────────────────

/** 서버 시각(UTC, 시간대 표기 없음)을 Date로 */
export function parseServerTime(s: string | null | undefined): Date | null {
  if (!s) return null;
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`);
}

export function formatTime(s: string | null | undefined): string {
  const d = parseServerTime(s);
  if (!d) return '-';
  return d.toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatDuration(sec: number | null | undefined): string {
  if (sec == null || Number.isNaN(sec)) return '-';
  const s = Math.max(0, Math.round(sec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (d) return `${d}일 ${h}시간`;
  if (h) return `${h}시간 ${m}분`;
  if (m) return `${m}분${r ? ` ${r}초` : ''}`;
  return `${r}초`;
}

/** <input type="datetime-local"> 값(현지 시각) ↔ ISO(UTC) */
export function localInputToIso(v: string): string | undefined {
  return v ? new Date(v).toISOString() : undefined;
}

export function nowLocalInput(): string {
  const d = new Date();
  d.setSeconds(0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function errorMessage(e: unknown): string {
  const anyE = e as { response?: { data?: { detail?: unknown } }; message?: string };
  const detail = anyE?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map((d: { msg?: string }) => d?.msg ?? '').join(', ');
  return anyE?.message ?? '요청에 실패했습니다.';
}

export const STATUS_LABEL: Record<string, string> = {
  stored: '보관', in_transit: '이동 중', retired: '사용 중지',
  completed: '완료', cancelled: '취소',
};
