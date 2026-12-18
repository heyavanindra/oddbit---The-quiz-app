import { pgSchema, uuid } from "drizzle-orm/pg-core";

// Neon owns this table. Drizzle imports only the column used by foreign keys.
export const neonUser = pgSchema("neon_auth").table("user", {
  id: uuid("id").primaryKey(),
});
