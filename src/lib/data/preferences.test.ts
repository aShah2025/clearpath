import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { getPreferences, savePreferences } from "@/lib/data/preferences";
import { getPrisma } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { DEFAULT_PREFERENCES, parsePreferences } from "@/lib/preferences/schema";

describe.skipIf(!process.env.TEST_DATABASE_URL)("preferences (database)", () => {
  const prisma = getPrisma();
  const owner = { id: randomUUID(), email: `owner-${randomUUID()}@test.local` };
  const other = { id: randomUUID(), email: `other-${randomUUID()}@test.local` };

  beforeEach(async () => {
    await prisma.user.deleteMany({ where: { id: { in: [owner.id, other.id] } } });
    await prisma.user.createMany({ data: [owner, other] });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: [owner.id, other.id] } } });
    await prisma.$disconnect();
  });

  it("saves and reads a user's own settings", async () => {
    const saved = await savePreferences(owner.id, parsePreferences({ state: "ny", name: "Sam Lee", largeText: true }));
    expect(saved).toMatchObject({ state: "NY", name: "Sam Lee", largeText: true });
    expect(await getPreferences(owner.id)).toEqual(saved);
  });

  it("never shows one user's settings to another", async () => {
    await savePreferences(owner.id, parsePreferences({ name: "Sam Lee", phone: "555-0100" }));
    expect(await getPreferences(other.id)).toEqual(DEFAULT_PREFERENCES);
  });

  it("refuses unknown users", async () => {
    await expect(getPreferences(randomUUID())).rejects.toBeInstanceOf(NotFoundError);
    await expect(savePreferences(randomUUID(), DEFAULT_PREFERENCES)).rejects.toBeInstanceOf(NotFoundError);
  });
});
