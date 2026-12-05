import type {
  AutonomyMode,
  OnboardingCase,
  RecommendationOutcome,
  ReviewRun,
  CasePacket,
} from './types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data as T;
}

export function fetchCases() {
  return request<{ cases: OnboardingCase[] }>('/api/cases');
}

export function fetchCase(id: string) {
  return request<{ case: OnboardingCase }>(`/api/cases/${id}`);
}

export function uploadCase(title: string, packet: CasePacket) {
  return request<{ case: OnboardingCase }>('/api/cases/upload', {
    method: 'POST',
    body: JSON.stringify({ title, packet }),
  });
}

export function startReviewRun(caseId: string, autonomyMode: AutonomyMode) {
  return request<{ reviewRun: ReviewRun }>(`/api/cases/${caseId}/review-runs`, {
    method: 'POST',
    body: JSON.stringify({ autonomyMode }),
  });
}

export function fetchReviewRun(id: string) {
  return request<{ reviewRun: ReviewRun }>(`/api/review-runs/${id}`);
}

export function submitDecision(
  runId: string,
  outcome: RecommendationOutcome,
  overrideReason?: string,
) {
  return request<{ reviewRun: ReviewRun }>(`/api/review-runs/${runId}/decision`, {
    method: 'POST',
    body: JSON.stringify({ outcome, overrideReason }),
  });
}
