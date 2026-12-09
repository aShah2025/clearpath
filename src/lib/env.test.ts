import { afterEach, describe, expect, it, vi } from "vitest";
import { accountsEnabled } from "@/lib/env";

afterEach(() => vi.unstubAllEnvs());

describe("accountsEnabled", () => {
  it("is true when every account setting has a real value", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
    vi.stubEnv("DATABASE_URL", "postgresql://u:p@host:5432/db");
    expect(accountsEnabled()).toBe(true);
  });

  it("is false when a value is missing or still a placeholder from .env.example", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://<project-ref>.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
    vi.stubEnv("DATABASE_URL", "postgresql://u:p@host:5432/db");
    expect(accountsEnabled()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(accountsEnabled()).toBe(false);
  });
});
