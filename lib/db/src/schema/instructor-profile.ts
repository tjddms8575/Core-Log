import { pgTable, serial, varchar, text, jsonb, timestamp, boolean, unique } from "drizzle-orm/pg-core";

export const instructorProfileTable = pgTable(
  "instructor_profile",
  {
    id: serial("id").primaryKey(),
    // singleton_key is always 'default'; unique constraint prevents duplicate profile rows
    singletonKey: varchar("singleton_key", { length: 10 }).notNull().default("default"),
    name: varchar("name", { length: 100 }).notNull().default(""),
    phone: varchar("phone", { length: 20 }),
    email: varchar("email", { length: 200 }),
    photoUrl: text("photo_url"),
    bio: text("bio"),
    instagram: varchar("instagram", { length: 100 }),
    youtube: varchar("youtube", { length: 300 }),
    specialties: text("specialties").array().notNull().default([]),
    certifications: jsonb("certifications").notNull().default([]),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    // Premium access via Whop one-time purchase
    premiumUnlocked: boolean("premium_unlocked").notNull().default(false),
    whopMembershipId: text("whop_membership_id"),
  },
  (table) => [unique("instructor_profile_singleton_key_unique").on(table.singletonKey)]
);
