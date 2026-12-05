import { getDb, closeDb } from './index.js';
import { seedCases } from './seedData.js';

function seed(): void {
  const db = getDb();
  const upsert = db.prepare(`
    INSERT INTO onboarding_cases (id, title, persona_key, packet_json, created_at)
    VALUES (@id, @title, @personaKey, @packetJson, @createdAt)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      persona_key = excluded.persona_key,
      packet_json = excluded.packet_json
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
  console.log(`Seeded ${seedCases.length} synthetic onboarding cases.`);
  closeDb();
}

seed();
