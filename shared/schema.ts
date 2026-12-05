import { sql } from "drizzle-orm";
import { pgTable, text, varchar, uuid, timestamp, date, integer, jsonb, decimal, boolean, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// ARYA Core Tables

// Domain enum
export const DomainSchema = z.enum(['medical', 'business', 'sanskrit', 'chanakya', 'jyotish', 'stories']);
export type Domain = z.infer<typeof DomainSchema>;

// Knowledge Base Table (published knowledge)
export const aryaKnowledge = pgTable("arya_knowledge", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  domain: varchar("domain", { length: 50 }).notNull().$type<Domain>(),
  topic: varchar("topic", { length: 500 }).notNull(),
  content: text("content").notNull(),
  tags: text("tags").array().default(sql`ARRAY[]::text[]`),
  language: varchar("language", { length: 10 }).default("en"),
  sourceType: varchar("source_type", { length: 100 }).notNull(),
  sourceTitle: varchar("source_title", { length: 500 }).notNull(),
  status: varchar("status", { length: 20 }).default("published").$type<'draft' | 'published' | 'archived'>(),
  version: integer("version").default(1),
  rules: jsonb("rules"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  // ── Wisdom Intelligence Columns ──────────────────────────────
  // INTERNAL ONLY. None of these are ever shown to users.
  situationTags: text("situation_tags").array().default(sql`ARRAY[]::text[]`),
  emotionalTags: text("emotional_tags").array().default(sql`ARRAY[]::text[]`),
  aryaPrinciple: text("arya_principle"),
  aryaStorySeed: text("arya_story_seed"),
  rasa: varchar("rasa", { length: 20 }),
  gunaRelevance: text("guna_relevance").array().default(sql`ARRAY[]::text[]`),
  languageVariants: jsonb("language_variants"),
  confidenceLevel: varchar("confidence_level", { length: 20 }).default("high"),
  reviewed: boolean("reviewed").default(false),
  reviewedBy: varchar("reviewed_by", { length: 255 }),
  lastReviewed: timestamp("last_reviewed"),
  tradition: varchar("tradition", { length: 100 }),
  sourceText: text("source_text"),
  sourceName: varchar("source_name", { length: 500 }),
});

// Knowledge Drafts Table (self-learning AI drafts)
export const aryaKnowledgeDrafts = pgTable("arya_knowledge_drafts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  domain: varchar("domain", { length: 50 }).notNull().$type<Domain>(),
  topic: varchar("topic", { length: 500 }).notNull(),
  content: text("content").notNull(),
  tags: text("tags").array().default(sql`ARRAY[]::text[]`),
  language: varchar("language", { length: 10 }).default("en"),
  sourceType: varchar("source_type", { length: 100 }).notNull(),
  sourceTitle: varchar("source_title", { length: 500 }).notNull(),
  confidenceScore: decimal("confidence_score", { precision: 3, scale: 2 }).default("0.00"),
  learnedFromQuery: text("learned_from_query"),
  status: varchar("status", { length: 20 }).default("pending").$type<'pending' | 'approved' | 'rejected'>(),
  rules: jsonb("rules"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at"),
  reviewedBy: varchar("reviewed_by", { length: 100 })
});

// Query Patterns Table (self-learning: tracks query frequency and gaps)
export const aryaQueryPatterns = pgTable("arya_query_patterns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  normalizedQuery: text("normalized_query").notNull(),
  domain: varchar("domain", { length: 50 }).$type<Domain>(),
  queryCount: integer("query_count").default(1).notNull(),
  lastResultCount: integer("last_result_count").default(0),
  avgConfidence: decimal("avg_confidence", { precision: 3, scale: 2 }).default("0.00"),
  isGap: boolean("is_gap").default(false),
  draftGenerated: boolean("draft_generated").default(false),
  firstSeen: timestamp("first_seen").defaultNow().notNull(),
  lastSeen: timestamp("last_seen").defaultNow().notNull()
});

// Neural Links Table (cross-domain knowledge connections)
export const aryaNeuralLinks = pgTable("arya_neural_links", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  fromUnitId: varchar("from_unit_id", { length: 255 }).notNull(),
  toUnitId: varchar("to_unit_id", { length: 255 }).notNull(),
  fromDomain: varchar("from_domain", { length: 50 }).notNull().$type<Domain>(),
  toDomain: varchar("to_domain", { length: 50 }).notNull().$type<Domain>(),
  linkScore: decimal("link_score", { precision: 4, scale: 3 }).default("0.000").notNull(),
  linkType: varchar("link_type", { length: 50 }).notNull().$type<'tag_overlap' | 'keyword_similarity' | 'conceptual' | 'complementary'>(),
  evidence: text("evidence").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});

// Audit Logs Table
export const aryaAuditLogs = pgTable("arya_audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }),
  appId: varchar("app_id", { length: 50 }),
  userRole: varchar("user_role", { length: 50 }),
  action: varchar("action", { length: 100 }).notNull(),
  endpoint: varchar("endpoint", { length: 200 }),
  requestPayload: jsonb("request_payload"),
  responsePayload: jsonb("response_payload"),
  traceId: varchar("trace_id", { length: 100 }),
  statusCode: integer("status_code"),
  errorMessage: text("error_message"),
  ipAddress: varchar("ip_address", { length: 50 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});

// Insert schemas
export const insertAryaKnowledgeSchema = createInsertSchema(aryaKnowledge).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export type InsertAryaKnowledge = z.infer<typeof insertAryaKnowledgeSchema>;
export type AryaKnowledge = typeof aryaKnowledge.$inferSelect;

export const insertAryaKnowledgeDraftSchema = createInsertSchema(aryaKnowledgeDrafts).omit({
  id: true,
  createdAt: true,
  reviewedAt: true,
  reviewedBy: true
});
export type InsertAryaKnowledgeDraft = z.infer<typeof insertAryaKnowledgeDraftSchema>;
export type AryaKnowledgeDraft = typeof aryaKnowledgeDrafts.$inferSelect;

export const insertAryaQueryPatternSchema = createInsertSchema(aryaQueryPatterns).omit({
  id: true,
  firstSeen: true,
  lastSeen: true
});
export type InsertAryaQueryPattern = z.infer<typeof insertAryaQueryPatternSchema>;
export type AryaQueryPattern = typeof aryaQueryPatterns.$inferSelect;

export const insertAryaNeuralLinkSchema = createInsertSchema(aryaNeuralLinks).omit({
  id: true,
  createdAt: true
});
export type InsertAryaNeuralLink = z.infer<typeof insertAryaNeuralLinkSchema>;
export type AryaNeuralLink = typeof aryaNeuralLinks.$inferSelect;

// Query schemas
export const QueryRequestSchema = z.object({
  tenant_id: z.string(),
  app_id: z.enum(['ermate', 'erprana', 'nevarh', 'varah_corp']).optional(),
  user_role: z.enum(['doctor', 'public', 'admin']).optional(),
  domain: DomainSchema.optional(),
  query: z.string().min(1),
  language: z.string().default('en'),
  top_k: z.number().int().min(1).max(20).default(5)
});

export type QueryRequest = z.infer<typeof QueryRequestSchema>;

// API Keys Table (for external apps like ERmate, ErPrana to connect)
export const aryaApiKeys = pgTable("arya_api_keys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  appId: varchar("app_id", { length: 50 }).notNull(),
  keyHash: varchar("key_hash", { length: 128 }).notNull(),
  keyPrefix: varchar("key_prefix", { length: 12 }).notNull(),
  permissions: text("permissions").array().default(sql`ARRAY['knowledge:read','chat:write']::text[]`),
  rateLimit: integer("rate_limit").default(100),
  isActive: boolean("is_active").default(true).notNull(),
  lastUsedAt: timestamp("last_used_at"),
  totalRequests: integer("total_requests").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at"),
});

export const aryaApiUsage = pgTable("arya_api_usage", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  apiKeyId: varchar("api_key_id", { length: 255 }).notNull(),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  endpoint: varchar("endpoint", { length: 200 }).notNull(),
  method: varchar("method", { length: 10 }).notNull(),
  statusCode: integer("status_code"),
  responseTimeMs: integer("response_time_ms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaApiKeySchema = createInsertSchema(aryaApiKeys).omit({
  id: true,
  createdAt: true,
  lastUsedAt: true,
  totalRequests: true,
});
export type InsertAryaApiKey = z.infer<typeof insertAryaApiKeySchema>;
export type AryaApiKey = typeof aryaApiKeys.$inferSelect;

export const insertAryaApiUsageSchema = createInsertSchema(aryaApiUsage).omit({
  id: true,
  createdAt: true,
});
export type InsertAryaApiUsage = z.infer<typeof insertAryaApiUsageSchema>;
export type AryaApiUsage = typeof aryaApiUsage.$inferSelect;

// Clinical Records Table (ERmate processed data → feeds ARYA knowledge)
export const aryaClinicalRecords = pgTable("arya_clinical_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  sourceApp: varchar("source_app", { length: 50 }).default("ermate").notNull(),
  chiefComplaint: varchar("chief_complaint", { length: 500 }).notNull(),
  hpi: text("hpi"),
  pmh: text("pmh").array().default(sql`ARRAY[]::text[]`),
  medications: text("medications").array().default(sql`ARRAY[]::text[]`),
  allergies: text("allergies").array().default(sql`ARRAY[]::text[]`),
  exam: text("exam"),
  ddx: text("ddx").array().default(sql`ARRAY[]::text[]`),
  investigations: text("investigations").array().default(sql`ARRAY[]::text[]`),
  treatment: text("treatment").array().default(sql`ARRAY[]::text[]`),
  safetyFlags: text("safety_flags").array().default(sql`ARRAY[]::text[]`),
  riskLevel: varchar("risk_level", { length: 20 }),
  originalTranscript: text("original_transcript"),
  language: varchar("language", { length: 10 }).default("en"),
  knowledgeUnitId: varchar("knowledge_unit_id", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaClinicalRecordSchema = createInsertSchema(aryaClinicalRecords).omit({
  id: true,
  createdAt: true,
});
export type InsertAryaClinicalRecord = z.infer<typeof insertAryaClinicalRecordSchema>;
export type AryaClinicalRecord = typeof aryaClinicalRecords.$inferSelect;

// =============================================
// AGI CAPABILITY TABLES
// =============================================

// Persistent Memory - ARYA remembers facts, preferences, context across conversations
export const aryaMemory = pgTable("arya_memory", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  category: varchar("category", { length: 50 }).notNull().$type<'fact' | 'preference' | 'context' | 'identity' | 'relationship'>(),
  key: varchar("key", { length: 500 }).notNull(),
  value: text("value").notNull(),
  confidence: decimal("confidence", { precision: 3, scale: 2 }).default("0.80"),
  source: varchar("source", { length: 50 }).default("conversation").$type<'conversation' | 'explicit' | 'inferred' | 'feedback'>(),
  conversationId: integer("conversation_id"),
  lastConfirmed: timestamp("last_confirmed").defaultNow(),
  accessCount: integer("access_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAryaMemorySchema = createInsertSchema(aryaMemory).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  accessCount: true,
});
export type InsertAryaMemory = z.infer<typeof insertAryaMemorySchema>;
export type AryaMemory = typeof aryaMemory.$inferSelect;

// Goals & Plans - Break complex tasks into steps, track across sessions
export type GoalType = 'task' | 'habit' | 'reminder' | 'intention';

export const aryaGoals = pgTable("arya_goals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  userId: varchar("user_id", { length: 255 }),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  status: varchar("status", { length: 20 }).default("active").$type<'active' | 'completed' | 'paused' | 'cancelled'>(),
  priority: varchar("priority", { length: 20 }).default("medium").$type<'low' | 'medium' | 'high' | 'critical'>(),
  progress: integer("progress").default(0).notNull(),
  targetDate: timestamp("target_date"),
  completedAt: timestamp("completed_at"),
  conversationId: integer("conversation_id"),
  dailyTargetMinutes: integer("daily_target_minutes"),
  reminderTime: varchar("reminder_time", { length: 10 }),  // HH:MM for daily habit reminders
  streakCount: integer("streak_count").default(0).notNull(),
  lastActivityAt: timestamp("last_activity_at"),
  // ── New goal-type system ──────────────────────────────────────────────────
  goalType: varchar("goal_type", { length: 20 }).default("habit").notNull().$type<GoalType>(),
  dueDate: timestamp("due_date", { withTimezone: true }),       // deadline for tasks
  reminderAt: timestamp("reminder_at", { withTimezone: true }), // specific datetime reminder
  reminderFired: boolean("reminder_fired").default(false).notNull(),
  calendarEventId: varchar("calendar_event_id", { length: 500 }),
  recurrence: varchar("recurrence", { length: 20 }),            // daily/weekdays/weekly/null
  isCompleted: boolean("is_completed").default(false).notNull(),
  peopleInvolved: text("people_involved").array(),
  contextNote: text("context_note"),
  sourceNoteId: varchar("source_note_id", { length: 255 }),
  // ── Goal intelligence ─────────────────────────────────────────────────────
  lastCheckedAt: timestamp("last_checked_at"),
  hygieneAt: timestamp("hygiene_at"),
  // ─────────────────────────────────────────────────────────────────────────
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const aryaGoalSteps = pgTable("arya_goal_steps", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  goalId: varchar("goal_id", { length: 255 }).notNull(),
  description: text("description").notNull(),
  status: varchar("status", { length: 20 }).default("pending").$type<'pending' | 'in_progress' | 'completed' | 'skipped'>(),
  order: integer("order").notNull(),
  notes: text("notes"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaGoalSchema = createInsertSchema(aryaGoals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
  progress: true,
});
export type InsertAryaGoal = z.infer<typeof insertAryaGoalSchema>;
export type AryaGoal = typeof aryaGoals.$inferSelect;

export const insertAryaGoalStepSchema = createInsertSchema(aryaGoalSteps).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});
export type InsertAryaGoalStep = z.infer<typeof insertAryaGoalStepSchema>;
export type AryaGoalStep = typeof aryaGoalSteps.$inferSelect;

// Response Meta - Reasoning summaries, confidence scores, uncertainty calibration
export const aryaResponseMeta = pgTable("arya_response_meta", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  messageId: integer("message_id").notNull(),
  conversationId: integer("conversation_id").notNull(),
  reasoningSummary: text("reasoning_summary"),
  confidence: decimal("confidence", { precision: 3, scale: 2 }).default("0.80"),
  uncertainty: text("uncertainty"),
  sourcesUsed: text("sources_used").array().default(sql`ARRAY[]::text[]`),
  responseMode: varchar("response_mode", { length: 20 }).$type<'instant' | 'thinking'>(),
  domainWeights: jsonb("domain_weights"),
  processingTimeMs: integer("processing_time_ms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaResponseMetaSchema = createInsertSchema(aryaResponseMeta).omit({
  id: true,
  createdAt: true,
});
export type InsertAryaResponseMeta = z.infer<typeof insertAryaResponseMetaSchema>;
export type AryaResponseMeta = typeof aryaResponseMeta.$inferSelect;

// Feedback - Thumbs up/down, corrections for self-improvement
export const aryaFeedback = pgTable("arya_feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  messageId: integer("message_id").notNull(),
  conversationId: integer("conversation_id").notNull(),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  rating: varchar("rating", { length: 10 }).notNull().$type<'up' | 'down'>(),
  correctionText: text("correction_text"),
  category: varchar("category", { length: 50 }).$type<'accuracy' | 'helpfulness' | 'tone' | 'completeness' | 'other'>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaFeedbackSchema = createInsertSchema(aryaFeedback).omit({
  id: true,
  createdAt: true,
});
export type InsertAryaFeedback = z.infer<typeof insertAryaFeedbackSchema>;
export type AryaFeedback = typeof aryaFeedback.$inferSelect;

// Proactive Insights - ARYA generates suggestions connecting dots
export const aryaInsights = pgTable("arya_insights", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  sourceType: varchar("source_type", { length: 50 }).notNull().$type<'memory_pattern' | 'neural_link' | 'knowledge_gap' | 'query_trend' | 'cross_domain'>(),
  title: varchar("title", { length: 500 }).notNull(),
  insight: text("insight").notNull(),
  relevance: decimal("relevance", { precision: 3, scale: 2 }).default("0.70"),
  relatedMemoryIds: text("related_memory_ids").array().default(sql`ARRAY[]::text[]`),
  status: varchar("status", { length: 20 }).default("active").$type<'active' | 'dismissed' | 'acted_on'>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaInsightSchema = createInsertSchema(aryaInsights).omit({
  id: true,
  createdAt: true,
});
export type InsertAryaInsight = z.infer<typeof insertAryaInsightSchema>;
export type AryaInsight = typeof aryaInsights.$inferSelect;

// =============================================
// USER AUTHENTICATION & PROFILE
// =============================================

export const aryaUsers = pgTable("arya_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull(),
  phone: varchar("phone", { length: 20 }).unique(),
  email: varchar("email", { length: 255 }),
  passwordHash: varchar("password_hash", { length: 255 }),
  googleId: varchar("google_id", { length: 255 }).unique(),
  preferredLanguage: varchar("preferred_language", { length: 10 }).default("en"),
  isActive: boolean("is_active").default(true).notNull(),
  onboardingComplete: boolean("onboarding_complete").default(false).notNull(),
  currentWork: text("current_work"),
  wantsDailyReminder: boolean("wants_daily_reminder").default(false),
  voiceEnabled: boolean("voice_enabled").default(true),
  responseStyle: varchar("response_style", { length: 20 }).default("balanced"),
  responseTone: varchar("response_tone", { length: 20 }).default("friendly"),
  focusAreas: text("focus_areas").array(),
  wisdomQuotes: varchar("wisdom_quotes", { length: 20 }).default("sometimes"),
  wantsNewsDigest: boolean("wants_news_digest").default(false),
  morningBriefingEnabled: boolean("morning_briefing_enabled").default(false),
  morningBriefingTime: varchar("morning_briefing_time", { length: 5 }).default("07:00"),
  weeklyReviewEnabled: boolean("weekly_review_enabled").default(false),
  uiLanguage: varchar("ui_language", { length: 5 }).default("en"),
  age: integer("age"),
  city: varchar("city", { length: 100 }),
  occupation: varchar("occupation", { length: 200 }),
  lifeStage: varchar("life_stage", { length: 30 }),
  familySituation: varchar("family_situation", { length: 30 }),
  interests: text("interests").array(),
  currentChallenges: text("current_challenges"),
  workingStyle: varchar("working_style", { length: 30 }),
  invitesRemaining: integer("invites_remaining").default(3).notNull(),
  plan: varchar("plan", { length: 20 }).default("free").notNull(),
  planExpiresAt: timestamp("plan_expires_at"),
  razorpaySubscriptionId: varchar("razorpay_subscription_id", { length: 255 }),
  futureYouLetter: text("future_you_letter"),
  futureYouLetterDate: timestamp("future_you_letter_date"),
  reflectionShareName: varchar("reflection_share_name", { length: 255 }),
  reflectionShareContact: varchar("reflection_share_contact", { length: 255 }),
  reflectionShareEnabled: boolean("reflection_share_enabled").default(false),
  reflectionSharePaused: boolean("reflection_share_paused").default(false),
  lastLoginAt: timestamp("last_login_at"),
  vedicLensEnabled: boolean("vedic_lens_enabled").default(false),
  rashi: varchar("rashi", { length: 30 }),
  birthDate: varchar("birth_date", { length: 10 }),
  birthPlace: varchar("birth_place", { length: 255 }),
  birthTimeApprox: varchar("birth_time_approx", { length: 20 }),
  birthTimeExact: varchar("birth_time_exact", { length: 5 }),
  nakshatra: varchar("nakshatra", { length: 50 }),
  dashaLord: varchar("dasha_lord", { length: 30 }),
  dashaYearsLeft: varchar("dasha_years_left", { length: 10 }),
  nitiEnabled: boolean("niti_enabled").default(false),
  businessType: varchar("business_type", { length: 50 }),
  businessStage: varchar("business_stage", { length: 50 }),
  businessRole: varchar("business_role", { length: 50 }),
  businessChallenge: text("business_challenge"),
  businessFocusAreas: text("business_focus_areas").array(),
  voicePreference: varchar("voice_preference", { length: 20 }).default("female"),
  heightCm: integer("height_cm"),
  weightKg: decimal("weight_kg", { precision: 5, scale: 1 }),
  sex: varchar("sex", { length: 20 }),
  activityLevel: varchar("activity_level", { length: 20 }).default("moderate"),
  healthGoals: text("health_goals"),
  trialStartedAt: timestamp("trial_started_at"),
  trialEndsAt: timestamp("trial_ends_at"),
  trialStatus: varchar("trial_status", { length: 20 }).default("active"),
  isFoundingMember: boolean("is_founding_member").default(false),
  foundingPrice: integer("founding_price"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// =============================================
// NITI — THE WISDOM COUNCIL
// =============================================

export const aryaNitiSessions = pgTable("arya_niti_sessions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => aryaUsers.id, { onDelete: "cascade" }),
  sessionType: varchar("session_type", { length: 30 }).notNull(),
  title: varchar("title", { length: 255 }),
  status: varchar("status", { length: 20 }).default("active"),
  philosopher: varchar("philosopher", { length: 30 }),
  mindText: text("mind_text"),
  decisionRecord: text("decision_record"),
  userDecision: text("user_decision"),
  closedAt: timestamp("closed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const aryaNitiMessages = pgTable("arya_niti_messages", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => aryaNitiSessions.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 10 }).notNull(),
  content: text("content").notNull(),
  philosopher: varchar("philosopher", { length: 30 }),
  source: text("source"),
  followUps: jsonb("follow_ups"),
  pushQuestion: text("push_question"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertNitiSessionSchema = createInsertSchema(aryaNitiSessions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertNitiMessageSchema = createInsertSchema(aryaNitiMessages).omit({ id: true, createdAt: true });
export type NitiSession = typeof aryaNitiSessions.$inferSelect;
export type NitiMessage = typeof aryaNitiMessages.$inferSelect;

export const aryaPortfolioHoldings = pgTable("arya_portfolio_holdings", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => aryaUsers.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  ticker: varchar("ticker", { length: 50 }),
  assetType: varchar("asset_type", { length: 30 }).default("Stock"),
  quantity: decimal("quantity", { precision: 15, scale: 4 }).default("0"),
  avgPrice: decimal("avg_price", { precision: 15, scale: 2 }).default("0"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
export type PortfolioHolding = typeof aryaPortfolioHoldings.$inferSelect;

export const insertAryaUserSchema = createInsertSchema(aryaUsers).omit({
  id: true,
  createdAt: true,
  lastLoginAt: true,
  isActive: true,
});
export type InsertAryaUser = z.infer<typeof insertAryaUserSchema>;
export type AryaUser = typeof aryaUsers.$inferSelect;

export const aryaUserSessions = pgTable("arya_user_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  token: varchar("token", { length: 255 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// =============================================
// VOICE SESSION TRACKING
// =============================================

export const aryaVoiceSessions = pgTable("arya_voice_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  goalId: varchar("goal_id", { length: 255 }),
  conversationId: integer("conversation_id"),
  durationSeconds: integer("duration_seconds").default(0).notNull(),
  language: varchar("language", { length: 10 }).default("en"),
  messageCount: integer("message_count").default(0).notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  endedAt: timestamp("ended_at"),
});

// =============================================
// NOTIFICATIONS
// =============================================

export const aryaNotifications = pgTable("arya_notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  type: varchar("type", { length: 50 }).notNull().$type<'goal_reminder' | 'goal_progress' | 'streak' | 'insight' | 'welcome' | 'news_digest' | 'morning_briefing' | 'weekly_review' | 'silence_check' | 'future_letter' | 'your_patterns'>(),
  title: varchar("title", { length: 300 }).notNull(),
  message: text("message").notNull(),
  goalId: varchar("goal_id", { length: 255 }),
  isRead: boolean("is_read").default(false).notNull(),
  scheduledFor: timestamp("scheduled_for"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaNotificationSchema = createInsertSchema(aryaNotifications).omit({
  id: true,
  createdAt: true,
  isRead: true,
});
export type InsertAryaNotification = z.infer<typeof insertAryaNotificationSchema>;
export type AryaNotification = typeof aryaNotifications.$inferSelect;

// =============================================
// LEARNING LOOP - RESPONSE CACHE & METRICS
// =============================================

export const aryaResponseCache = pgTable("arya_response_cache", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  normalizedQuery: text("normalized_query").notNull(),
  originalQuery: text("original_query").notNull(),
  responseText: text("response_text").notNull(),
  domain: varchar("domain", { length: 50 }).$type<Domain>(),
  keywords: text("keywords").array().default(sql`ARRAY[]::text[]`),
  language: varchar("language", { length: 10 }).default("en").notNull(),
  sourceMessageId: integer("source_message_id"),
  sourceConversationId: integer("source_conversation_id"),
  confidenceScore: decimal("confidence_score", { precision: 3, scale: 2 }).default("0.50"),
  positiveFeedbackCount: integer("positive_feedback_count").default(1).notNull(),
  negativeFeedbackCount: integer("negative_feedback_count").default(0).notNull(),
  servedCount: integer("served_count").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAryaResponseCacheSchema = createInsertSchema(aryaResponseCache).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  servedCount: true,
  lastUsedAt: true,
});
export type InsertAryaResponseCache = z.infer<typeof insertAryaResponseCacheSchema>;
export type AryaResponseCache = typeof aryaResponseCache.$inferSelect;

export const aryaCacheMetrics = pgTable("arya_cache_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  queryNormalized: text("query_normalized").notNull(),
  cacheHit: boolean("cache_hit").default(false).notNull(),
  matchedCacheId: varchar("matched_cache_id", { length: 255 }),
  matchScore: decimal("match_score", { precision: 4, scale: 3 }).default("0.000"),
  responseSource: varchar("response_source", { length: 20 }).notNull().$type<'cache' | 'llm' | 'smart_command'>(),
  llmModel: varchar("llm_model", { length: 50 }),
  responseTimeMs: integer("response_time_ms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaCacheMetricSchema = createInsertSchema(aryaCacheMetrics).omit({
  id: true,
  createdAt: true,
});
export type InsertAryaCacheMetric = z.infer<typeof insertAryaCacheMetricSchema>;
export type AryaCacheMetric = typeof aryaCacheMetrics.$inferSelect;

// =============================================
// BETA ACCESS & INVITE CODES
// =============================================

export const aryaBetaAllowList = pgTable("arya_beta_allow_list", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  identifier: varchar("identifier", { length: 255 }).notNull().unique(),
  identifierType: varchar("identifier_type", { length: 20 }).notNull().$type<'email' | 'phone'>(),
  addedBy: varchar("added_by", { length: 100 }).default("admin"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const aryaInviteCodes = pgTable("arya_invite_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code", { length: 50 }).notNull().unique(),
  maxUses: integer("max_uses").default(1).notNull(),
  usedCount: integer("used_count").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdBy: varchar("created_by", { length: 100 }).default("admin"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const aryaInviteRedemptions = pgTable("arya_invite_redemptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  inviteCodeId: varchar("invite_code_id", { length: 255 }).notNull(),
  userId: varchar("user_id", { length: 255 }).notNull(),
  redeemedAt: timestamp("redeemed_at").defaultNow().notNull(),
});

// =============================================
// USAGE BUDGET TRACKING
// =============================================

export const aryaUsageBudget = pgTable("arya_usage_budget", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }),
  dateKey: varchar("date_key", { length: 10 }).notNull(),
  llmCallCount: integer("llm_call_count").default(0).notNull(),
  textChatCount: integer("text_chat_count").default(0).notNull(),
  voiceMinutes: integer("voice_minutes").default(0).notNull(),
  deepReasoningCount: integer("deep_reasoning_count").default(0).notNull(),
  estimatedCostInr: decimal("estimated_cost_inr", { precision: 10, scale: 2 }).default("0.00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// =============================================
// DAILY COST TRACKING
// =============================================

export const aryaDailyCost = pgTable("arya_daily_cost", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  dateKey: varchar("date_key", { length: 10 }).notNull().unique(),
  totalLlmCalls: integer("total_llm_calls").default(0).notNull(),
  totalTextChats: integer("total_text_chats").default(0).notNull(),
  totalVoiceMinutes: integer("total_voice_minutes").default(0).notNull(),
  totalDeepReasoning: integer("total_deep_reasoning").default(0).notNull(),
  activeUsers: integer("active_users").default(0).notNull(),
  estimatedCostInr: decimal("estimated_cost_inr", { precision: 10, scale: 2 }).default("0.00"),
  costCapInr: decimal("cost_cap_inr", { precision: 10, scale: 2 }).default("500.00"),
  isDisabled: boolean("is_disabled").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// =============================================
// USER FEEDBACK / ISSUE REPORTING
// =============================================

export const aryaUserFeedback = pgTable("arya_user_feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }),
  category: varchar("category", { length: 50 }).notNull().$type<'bug' | 'feature' | 'content' | 'performance' | 'other'>(),
  description: text("description").notNull(),
  page: varchar("page", { length: 100 }),
  status: varchar("status", { length: 20 }).default("open").$type<'open' | 'in_progress' | 'resolved' | 'closed'>(),
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaUserFeedbackSchema = createInsertSchema(aryaUserFeedback).omit({
  id: true,
  createdAt: true,
  status: true,
  adminNotes: true,
});
export type InsertAryaUserFeedback = z.infer<typeof insertAryaUserFeedbackSchema>;
export type AryaUserFeedback = typeof aryaUserFeedback.$inferSelect;

// =============================================
// PA REMINDERS & ALARMS
// =============================================

export const aryaReminders = pgTable("arya_reminders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  type: varchar("type", { length: 20 }).default("reminder").notNull().$type<'alarm' | 'reminder' | 'water' | 'work' | 'medicine' | 'exercise' | 'custom'>(),
  scheduledAt: timestamp("scheduled_at").notNull(),
  recurrence: varchar("recurrence", { length: 20 }).default("once").notNull().$type<'once' | 'daily' | 'hourly' | 'weekly' | 'custom'>(),
  recurrenceMinutes: integer("recurrence_minutes"),
  isActive: boolean("is_active").default(true).notNull(),
  soundEnabled: boolean("sound_enabled").default(true).notNull(),
  lastTriggeredAt: timestamp("last_triggered_at"),
  snoozeCount: integer("snooze_count").default(0).notNull(),
  snoozedAt: timestamp("snoozed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaReminderSchema = createInsertSchema(aryaReminders).omit({
  id: true,
  createdAt: true,
  lastTriggeredAt: true,
  snoozeCount: true,
  snoozedAt: true,
});
export type InsertAryaReminder = z.infer<typeof insertAryaReminderSchema>;
export type AryaReminder = typeof aryaReminders.$inferSelect;

// =============================================
// PUSH NOTIFICATION SUBSCRIPTIONS
// =============================================

export const aryaPushSubscriptions = pgTable("arya_push_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// =============================================
// APP SETTINGS (VAPID keys, etc.)
// =============================================

export const aryaAppSettings = pgTable("arya_app_settings", {
  key: varchar("key", { length: 100 }).primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// =============================================
// VOICE QUALITY LOG (ML improvement data)
// =============================================

export const aryaVoiceQualityLog = pgTable("arya_voice_quality_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }),
  conversationId: integer("conversation_id"),
  language: varchar("language", { length: 10 }).default("en"),
  transcriptLength: integer("transcript_length").default(0).notNull(),
  wasCjkRejected: boolean("was_cjk_rejected").default(false).notNull(),
  responseLength: integer("response_length").default(0).notNull(),
  userRating: integer("user_rating"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertVoiceQualityLogSchema = createInsertSchema(aryaVoiceQualityLog).omit({ id: true, createdAt: true });
export type InsertVoiceQualityLog = z.infer<typeof insertVoiceQualityLogSchema>;
export type VoiceQualityLog = typeof aryaVoiceQualityLog.$inferSelect;

// =============================================
// MOOD CHECK-INS
// =============================================

export const aryaMoodCheckins = pgTable("arya_mood_checkins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  mood: integer("mood").notNull(), // 1-5: 1=awful, 2=bad, 3=okay, 4=good, 5=great
  energy: integer("energy").notNull(), // 1-5: 1=drained, 5=energized
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaMoodCheckinSchema = createInsertSchema(aryaMoodCheckins).omit({
  id: true,
  createdAt: true,
});
export type InsertAryaMoodCheckin = z.infer<typeof insertAryaMoodCheckinSchema>;
export type AryaMoodCheckin = typeof aryaMoodCheckins.$inferSelect;

// =============================================
// VOICE NOTES
// =============================================

export const aryaVoiceNotes = pgTable("arya_voice_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  title: varchar("title", { length: 300 }),
  transcript: text("transcript").notNull(),
  summary: text("summary"),
  extractedTasks: jsonb("extracted_tasks").default([]),
  extractedPeople: text("extracted_people").array().default(sql`ARRAY[]::text[]`),
  extractedDeadlines: jsonb("extracted_deadlines").default([]),
  tasksSavedToGoals: boolean("tasks_saved_to_goals").default(false),
  tasksSavedAt: timestamp("tasks_saved_at"),
  tags: text("tags").array().default(sql`ARRAY[]::text[]`),
  durationSeconds: integer("duration_seconds").default(0),
  language: varchar("language", { length: 10 }).default("en"),
  audioData: text("audio_data"),
  mimeType: varchar("mime_type", { length: 50 }),
  sourceType: varchar("source_type", { length: 20 }).default("voice"),
  studyType: varchar("study_type", { length: 30 }),
  examQuestions: jsonb("exam_questions").default([]),
  conversationId: integer("conversation_id"),
  extractedDates: jsonb("extracted_dates").default([]),
  terms: jsonb("terms").default([]),
  isStudyContent: boolean("is_study_content").default(false),
  fileType: varchar("file_type", { length: 20 }),
  filePageCount: integer("file_page_count"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAryaVoiceNoteSchema = createInsertSchema(aryaVoiceNotes).omit({
  id: true,
  createdAt: true,
});
export type InsertAryaVoiceNote = z.infer<typeof insertAryaVoiceNoteSchema>;
export type AryaVoiceNote = typeof aryaVoiceNotes.$inferSelect;

// =============================================
// SUBSCRIPTIONS
// =============================================

export const aryaSubscriptions = pgTable("arya_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  plan: varchar("plan", { length: 20 }).notNull(),
  status: varchar("status", { length: 30 }).notNull().default("created"),
  razorpaySubscriptionId: varchar("razorpay_subscription_id", { length: 255 }).unique(),
  razorpayPaymentId: varchar("razorpay_payment_id", { length: 255 }),
  amountInr: integer("amount_inr").notNull(),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAryaSubscriptionSchema = createInsertSchema(aryaSubscriptions).omit({
  id: true, createdAt: true, updatedAt: true,
});
export type InsertAryaSubscription = z.infer<typeof insertAryaSubscriptionSchema>;
export type AryaSubscription = typeof aryaSubscriptions.$inferSelect;

// =============================================
// COMMUNITY
// =============================================

export const aryaCommunityMembers = pgTable("arya_community_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  whatsapp: varchar("whatsapp", { length: 20 }),
  profession: varchar("profession", { length: 100 }),
  countryCity: varchar("country_city", { length: 200 }),
  growthGoals: text("growth_goals").array().default(sql`ARRAY[]::text[]`),
  currentChallenges: text("current_challenges"),
  expectations: text("expectations"),
  growthReflection: text("growth_reflection"),
  communityParticipation: text("community_participation").array().default(sql`ARRAY[]::text[]`),
  habitTracking: text("habit_tracking").array().default(sql`ARRAY[]::text[]`),
  improvementIdeas: text("improvement_ideas"),
  foundingReason: text("founding_reason"),
  consentUpdates: boolean("consent_updates").default(false),
  consentAi: boolean("consent_ai").default(false),
  userId: varchar("user_id", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertAryaCommunityMemberSchema = createInsertSchema(aryaCommunityMembers).omit({ id: true, createdAt: true });
export type InsertAryaCommunityMember = z.infer<typeof insertAryaCommunityMemberSchema>;
export type AryaCommunityMember = typeof aryaCommunityMembers.$inferSelect;

export const aryaCommunityChallenge = pgTable("arya_community_challenges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  weekStart: timestamp("week_start").notNull(),
  title: varchar("title", { length: 300 }).notNull(),
  description: text("description").notNull(),
  dailyTasks: text("daily_tasks").array().default(sql`ARRAY[]::text[]`),
  durationDays: integer("duration_days").default(7),
  status: varchar("status", { length: 20 }).default("active"),
  generatedBy: varchar("generated_by", { length: 20 }).default("arya"),
  participantCount: integer("participant_count").default(0),
  completedCount: integer("completed_count").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertAryaCommunityChallengeSchema = createInsertSchema(aryaCommunityChallenge).omit({ id: true, createdAt: true });
export type InsertAryaCommunityChallenge = z.infer<typeof insertAryaCommunityChallengeSchema>;
export type AryaCommunityChallenge = typeof aryaCommunityChallenge.$inferSelect;

export const aryaCommunityPosts = pgTable("arya_community_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  userName: varchar("user_name", { length: 200 }).notNull(),
  challengeId: varchar("challenge_id", { length: 255 }),
  content: text("content").notNull(),
  dayNumber: integer("day_number"),
  isCompleted: boolean("is_completed").default(false),
  reactionCount: integer("reaction_count").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertAryaCommunityPostSchema = createInsertSchema(aryaCommunityPosts).omit({ id: true, createdAt: true });
export type InsertAryaCommunityPost = z.infer<typeof insertAryaCommunityPostSchema>;
export type AryaCommunityPost = typeof aryaCommunityPosts.$inferSelect;

export const aryaCommunityReactions = pgTable("arya_community_reactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: varchar("post_id", { length: 255 }).notNull(),
  userId: varchar("user_id", { length: 255 }).notNull(),
  reactionType: varchar("reaction_type", { length: 20 }).default("cheer"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertAryaCommunityReactionSchema = createInsertSchema(aryaCommunityReactions).omit({ id: true, createdAt: true });
export type InsertAryaCommunityReaction = z.infer<typeof insertAryaCommunityReactionSchema>;
export type AryaCommunityReaction = typeof aryaCommunityReactions.$inferSelect;

// Deletion audit — records THAT a deletion happened, never WHAT was deleted
export const aryaDeletionAudit = pgTable("arya_deletion_audit", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  deletionType: varchar("deletion_type", { length: 20 }).notNull().$type<'selective' | 'period' | 'full'>(),
  categories: text("categories").array().default(sql`ARRAY[]::text[]`),
  recordsDeleted: integer("records_deleted").default(0),
  periodStart: timestamp("period_start"),
  periodEnd: timestamp("period_end"),
  requestedAt: timestamp("requested_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
});
export type AryaDeletionAudit = typeof aryaDeletionAudit.$inferSelect;

// ── Health Readings (Prana) ──────────────────────────────────────────────────
export const aryaHealthReadings = pgTable("arya_health_readings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  metric: varchar("metric", { length: 50 }).notNull(),
  value: decimal("value", { precision: 10, scale: 2 }).notNull(),
  value2: decimal("value2", { precision: 10, scale: 2 }),
  unit: varchar("unit", { length: 20 }),
  notes: text("notes"),
  loggedAt: timestamp("logged_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertAryaHealthReadingSchema = createInsertSchema(aryaHealthReadings).omit({ id: true, createdAt: true, loggedAt: true });
export type InsertAryaHealthReading = z.infer<typeof insertAryaHealthReadingSchema>;
export type AryaHealthReading = typeof aryaHealthReadings.$inferSelect;

// =============================================
// SELF-LEARNING — QUALITY SIGNALS
// =============================================

export const aryaResponseQualitySignals = pgTable("arya_response_quality_signals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cacheEntryId: varchar("cache_entry_id", { length: 255 }),
  userId: varchar("user_id", { length: 255 }).notNull(),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  explicitRating: integer("explicit_rating"),        // +1 thumbs up, -1 thumbs down, null = implicit
  correctionText: text("correction_text"),
  continuedConversation: boolean("continued_conversation").default(false),
  sessionContinued: boolean("session_continued").default(false),
  immediateFollowup: boolean("immediate_followup").default(false),
  computedScore: integer("computed_score"),          // 0–100
  language: varchar("language", { length: 10 }).default("en"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertAryaResponseQualitySignalSchema = createInsertSchema(aryaResponseQualitySignals).omit({ id: true, createdAt: true });
export type InsertAryaResponseQualitySignal = z.infer<typeof insertAryaResponseQualitySignalSchema>;
export type AryaResponseQualitySignal = typeof aryaResponseQualitySignals.$inferSelect;

// =============================================
// LANGUAGE PROFILES
// =============================================

export const aryaUserLanguageProfiles = pgTable("arya_user_language_profiles", {
  userId: varchar("user_id", { length: 255 }).primaryKey(),
  uiLanguage: varchar("ui_language", { length: 10 }).default("en"),
  detectedLanguages: jsonb("detected_languages").default({}),  // { "ta": 12, "hi": 3 } — count per lang
  preferredResponseLanguage: varchar("preferred_response_language", { length: 10 }).default("en"),
  lastDetected: varchar("last_detected", { length: 10 }),
  lastSwitchedAt: timestamp("last_switched_at"),
  autoSwitchEnabled: boolean("auto_switch_enabled").default(true),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
export type AryaUserLanguageProfile = typeof aryaUserLanguageProfiles.$inferSelect;

// =============================================
// CORRECTION PAIRS (training data)
// =============================================

export const aryaCorrectionPairs = pgTable("arya_correction_pairs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id", { length: 100 }).notNull(),
  userId: varchar("user_id", { length: 255 }),
  originalQuery: text("original_query").notNull(),
  badResponse: text("bad_response").notNull(),
  userCorrection: text("user_correction").notNull(),
  improvedDraft: text("improved_draft"),
  language: varchar("language", { length: 10 }).default("en"),
  adminReviewed: boolean("admin_reviewed").default(false),
  adminApproved: boolean("admin_approved").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertAryaCorrectionPairSchema = createInsertSchema(aryaCorrectionPairs).omit({ id: true, createdAt: true });
export type InsertAryaCorrectionPair = z.infer<typeof insertAryaCorrectionPairSchema>;
export type AryaCorrectionPair = typeof aryaCorrectionPairs.$inferSelect;

// =============================================
// REFLECTION SHARES
// =============================================
// NOTE: This table was created via raw SQL. The Drizzle definition matches
// the existing DB structure so schema inference works correctly.

export const aryaReflectionShares = pgTable("arya_reflection_shares", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  shareToken: varchar("share_token", { length: 64 }).notNull().unique(),
  weekStart: date("week_start").notNull(),
  content: jsonb("content").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  viewedAt: timestamp("viewed_at"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertAryaReflectionShareSchema = createInsertSchema(aryaReflectionShares).omit({ id: true, createdAt: true });
export type InsertAryaReflectionShare = z.infer<typeof insertAryaReflectionShareSchema>;
export type AryaReflectionShare = typeof aryaReflectionShares.$inferSelect;

// =============================================
// DRISHYA — Stories segment
// =============================================

export const aryaDrishyaStories = pgTable("arya_drishya_stories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 255 }).notNull(),
  tenantId: varchar("tenant_id", { length: 100 }).notNull().default("varah"),
  world: varchar("world", { length: 20 }).notNull().$type<"night" | "film" | "everyday">(),
  request: text("request").notNull(),
  story: text("story").notNull(),
  language: varchar("language", { length: 10 }).default("en"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const insertAryaDrishyaStorySchema = createInsertSchema(aryaDrishyaStories).omit({ id: true, createdAt: true });
export type InsertAryaDrishyaStory = z.infer<typeof insertAryaDrishyaStorySchema>;
export type AryaDrishyaStory = typeof aryaDrishyaStories.$inferSelect;

// =============================================
// TRIAL DAILY USAGE (taper-up budget)
// =============================================

export const aryaTrialDailyUsage = pgTable("arya_trial_daily_usage", {
  id:                serial("id").primaryKey(),
  userId:            varchar("user_id", { length: 36 }).notNull().references(() => aryaUsers.id, { onDelete: "cascade" }),
  usageDate:         date("usage_date").notNull(),
  conversationsUsed: integer("conversations_used").notNull().default(0),
  voiceMinutesUsed:  decimal("voice_minutes_used", { precision: 6, scale: 2 }).notNull().default("0"),
  createdAt:         timestamp("created_at").defaultNow(),
});

// =============================================
// TRIAL NOTIFICATIONS
// =============================================

export const aryaTrialNotifications = pgTable("arya_trial_notifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => aryaUsers.id, { onDelete: "cascade" }),
  dayNumber: integer("day_number").notNull(),
  notificationType: varchar("notification_type", { length: 20 }).notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  scheduledAt: timestamp("scheduled_at").notNull(),
  sentAt: timestamp("sent_at"),
  openedAt: timestamp("opened_at"),
  converted: boolean("converted").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Re-export chat models
export * from "./models/chat";
