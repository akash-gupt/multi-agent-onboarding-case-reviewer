import cors from 'cors';
import express from 'express';
import { apiRouter } from './api/routes.js';
import { getDb } from './db/index.js';
import { seedCases } from './db/seedData.js';

const port = Number(process.env.PORT ?? 3001);

function ensureSeeded(): void {
  const db = getDb();
  const count = db.prepare(`SELECT COUNT(*) as c FROM onboarding_cases`).get() as {
    c: number;
  };
  if (count.c === 0) {
    const upsert = db.prepare(`
      INSERT INTO onboarding_cases (id, title, persona_key, packet_json, created_at)
      VALUES (@id, @title, @personaKey, @packetJson, @createdAt)
    `);
    const createdAt = new Date().toISOString();
    const tx = db.transaction(() => {
      for (const c of seedCases) {
        upsert.run({
          id: c.id,
          title: c.title,
          personaKey: c.personaKey,
          packetJson: JSON.stringify(c.packet),
          createdAt,
        });
      }
    });
    tx();
    console.log(`Auto-seeded ${seedCases.length} synthetic cases.`);
  }
}

ensureSeeded();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiRouter);

app.listen(port, () => {
  console.log(`Onboarding Case Reviewer API listening on http://localhost:${port}`);
});
