import "server-only";
import { getPrisma } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { parsePreferences, type Preferences } from "@/lib/preferences/schema";

/*
 * A user's own settings. The userId always comes from requireUser(); there
 * is no way to read or write another user's settings.
 */

export async function getPreferences(userId: string): Promise<Preferences> {
  const user = await getPrisma().user.findUnique({ where: { id: userId }, select: { preferences: true } });
  if (!user) throw new NotFoundError("User");
  return parsePreferences(user.preferences);
}

export async function savePreferences(userId: string, preferences: Preferences): Promise<Preferences> {
  const clean = parsePreferences(preferences);
  const { count } = await getPrisma().user.updateMany({ where: { id: userId }, data: { preferences: clean } });
  if (count === 0) throw new NotFoundError("User");
  return clean;
}
