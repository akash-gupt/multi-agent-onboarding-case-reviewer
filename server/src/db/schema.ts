import type Database from 'better-sqlite3';

export function migrate(db: Database.Database): void {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS onboarding_cases (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      persona_key TEXT,
      packet_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS review_runs (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES onboarding_cases(id),
      autonomy_mode TEXT NOT NULL,
      status TEXT NOT NULL,
      packet_snapshot_json TEXT NOT NULL,
      findings_json TEXT NOT NULL DEFAULT '[]',
      recommendation_json TEXT,
      decision_json TEXT,
      exception INTEGER NOT NULL DEFAULT 0,
      exception_reasons_json TEXT NOT NULL DEFAULT '[]',
      eligible_actions_json TEXT NOT NULL DEFAULT '[]',
      trace_json TEXT NOT NULL DEFAULT '[]',
      error_message TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_review_runs_case ON review_runs(case_id);
    CREATE INDEX IF NOT EXISTS idx_review_runs_status ON review_runs(status);
  `);
}
