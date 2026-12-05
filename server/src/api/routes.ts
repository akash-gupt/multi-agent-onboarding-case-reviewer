import { Router } from 'express';
import { z } from 'zod';
import {
  AutonomyModeSchema,
  CasePacketSchema,
  RecommendationOutcomeSchema,
} from '../domain/types.js';
import { executeReviewRun } from '../orchestrator/orchestrator.js';
import {
  applyHumanDecision,
  createCaseFromUpload,
  createPendingReviewRun,
  getCase,
  getReviewRun,
  hasOpenReviewRun,
  listCases,
  listReviewRunsForCase,
  markReviewRunRunning,
  persistReviewRunResult,
} from '../db/repository.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true });
});

apiRouter.get('/cases', (_req, res) => {
  res.json({ cases: listCases() });
});

apiRouter.get('/cases/:id', (req, res) => {
  const row = getCase(req.params.id);
  if (!row) {
    res.status(404).json({ error: 'Case not found' });
    return;
  }
  res.json({ case: row });
});

apiRouter.post('/cases/upload', (req, res) => {
  const bodySchema = z.object({
    title: z.string().min(1).default('Uploaded synthetic case'),
    packet: CasePacketSchema,
  });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid case packet', details: parsed.error.flatten() });
    return;
  }
  const created = createCaseFromUpload(parsed.data.title, parsed.data.packet);
  res.status(201).json({ case: created });
});

apiRouter.get('/cases/:id/review-runs', (req, res) => {
  if (!getCase(req.params.id)) {
    res.status(404).json({ error: 'Case not found' });
    return;
  }
  res.json({ reviewRuns: listReviewRunsForCase(req.params.id) });
});

apiRouter.post('/cases/:id/review-runs', async (req, res) => {
  const caseRow = getCase(req.params.id);
  if (!caseRow) {
    res.status(404).json({ error: 'Case not found' });
    return;
  }

  const bodySchema = z.object({
    autonomyMode: AutonomyModeSchema,
  });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid body', details: parsed.error.flatten() });
    return;
  }

  if (hasOpenReviewRun(caseRow.id)) {
    res.status(409).json({
      error:
        'An open ReviewRun already exists for this OnboardingCase (Running or AwaitingHuman).',
    });
    return;
  }

  const runId = createPendingReviewRun(
    caseRow.id,
    parsed.data.autonomyMode,
    caseRow.packet,
  );
  markReviewRunRunning(runId);

  try {
    const result = await executeReviewRun(
      caseRow.packet,
      parsed.data.autonomyMode,
    );
    persistReviewRunResult(runId, result);
    const run = getReviewRun(runId);
    res.status(201).json({ reviewRun: run });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    persistReviewRunResult(runId, {
      status: 'Failed',
      findings: [],
      recommendation: null,
      decision: null,
      exception: true,
      exceptionReasons: ['orchestrator_failure'],
      eligibleActions: [],
      trace: [
        {
          at: new Date().toISOString(),
          type: 'run_failed',
          message,
        },
      ],
      errorMessage: message,
    });
    res.status(500).json({ error: message, reviewRun: getReviewRun(runId) });
  }
});

apiRouter.get('/review-runs/:id', (req, res) => {
  const run = getReviewRun(req.params.id);
  if (!run) {
    res.status(404).json({ error: 'ReviewRun not found' });
    return;
  }
  res.json({ reviewRun: run });
});

apiRouter.post('/review-runs/:id/decision', (req, res) => {
  const bodySchema = z.object({
    outcome: RecommendationOutcomeSchema,
    overrideReason: z.string().optional(),
  });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid body', details: parsed.error.flatten() });
    return;
  }

  try {
    const updated = applyHumanDecision(
      req.params.id,
      parsed.data.outcome,
      parsed.data.overrideReason,
    );
    if (!updated) {
      res.status(409).json({
        error: 'ReviewRun is not awaiting human decision, or was not found.',
      });
      return;
    }
    res.json({ reviewRun: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(400).json({ error: message });
  }
});
