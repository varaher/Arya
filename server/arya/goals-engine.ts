import { db } from "../db";
import { aryaGoals, aryaGoalSteps, AryaGoal, AryaGoalStep } from "@shared/schema";
import { eq, and, desc, asc, or } from "drizzle-orm";

function ownedByUser(userId: string) {
  return or(
    eq(aryaGoals.tenantId, userId),
    eq(aryaGoals.userId, userId),
  );
}

export class GoalsEngine {

  async createGoal(
    tenantId: string,
    title: string,
    description?: string,
    steps?: string[],
    priority?: 'low' | 'medium' | 'high' | 'critical',
    conversationId?: number
  ): Promise<AryaGoal & { steps: AryaGoalStep[] }> {
    const [goal] = await db.insert(aryaGoals).values({
      tenantId,
      userId: tenantId,
      title,
      description: description || null,
      status: 'active',
      priority: priority || 'medium',
      conversationId: conversationId || null,
    }).returning();

    const createdSteps: AryaGoalStep[] = [];
    if (steps && steps.length > 0) {
      for (let i = 0; i < steps.length; i++) {
        const [step] = await db.insert(aryaGoalSteps).values({
          goalId: goal.id,
          description: steps[i],
          status: 'pending',
          order: i + 1,
        }).returning();
        createdSteps.push(step);
      }
    }

    return { ...goal, steps: createdSteps };
  }

  async getGoals(tenantId: string, status?: string): Promise<(AryaGoal & { steps: AryaGoalStep[] })[]> {
    let conditions: any[] = [ownedByUser(tenantId)];
    if (status) {
      conditions.push(eq(aryaGoals.status, status as any));
    }

    const goals = await db
      .select()
      .from(aryaGoals)
      .where(and(...conditions))
      .orderBy(desc(aryaGoals.createdAt));

    const result: (AryaGoal & { steps: AryaGoalStep[] })[] = [];
    for (const goal of goals) {
      const steps = await db
        .select()
        .from(aryaGoalSteps)
        .where(eq(aryaGoalSteps.goalId, goal.id))
        .orderBy(asc(aryaGoalSteps.order));
      result.push({ ...goal, steps });
    }

    return result;
  }

  async updateStepStatus(
    stepId: string,
    status: 'pending' | 'in_progress' | 'completed' | 'skipped',
    tenantId: string,
  ): Promise<boolean> {
    const [step] = await db
      .select({ id: aryaGoalSteps.id, goalId: aryaGoalSteps.goalId })
      .from(aryaGoalSteps)
      .innerJoin(aryaGoals, eq(aryaGoals.id, aryaGoalSteps.goalId))
      .where(and(
        eq(aryaGoalSteps.id, stepId),
        ownedByUser(tenantId)!,
      ))
      .limit(1);

    if (!step) return false;

    await db
      .update(aryaGoalSteps)
      .set({
        status,
        completedAt: status === 'completed' ? new Date() : null,
      })
      .where(and(
        eq(aryaGoalSteps.id, stepId),
        eq(aryaGoalSteps.goalId, step.goalId),
      ));

    const allSteps = await db
      .select()
      .from(aryaGoalSteps)
      .where(eq(aryaGoalSteps.goalId, step.goalId));

    const completedCount = allSteps.filter(s =>
      s.id === stepId ? status === 'completed' : s.status === 'completed'
    ).length;
    const progress = Math.round((completedCount / allSteps.length) * 100);

    const goalUpdate: any = { progress, updatedAt: new Date() };
    if (progress === 100) {
      goalUpdate.status = 'completed';
      goalUpdate.completedAt = new Date();
    }

    await db
      .update(aryaGoals)
      .set(goalUpdate)
      .where(and(
        eq(aryaGoals.id, step.goalId),
        ownedByUser(tenantId)!,
      ));

    return true;
  }

  async updateGoalStatus(
    goalId: string,
    status: 'active' | 'completed' | 'paused' | 'cancelled',
    tenantId: string,
  ): Promise<boolean> {
    const [goal] = await db
      .select()
      .from(aryaGoals)
      .where(and(
        eq(aryaGoals.id, goalId),
        ownedByUser(tenantId)!,
      ))
      .limit(1);

    if (!goal) return false;

    await db
      .update(aryaGoals)
      .set({
        status,
        updatedAt: new Date(),
        completedAt: status === 'completed' ? new Date() : null,
      })
      .where(and(
        eq(aryaGoals.id, goalId),
        ownedByUser(tenantId)!,
      ));

    return true;
  }

  async deleteGoal(goalId: string, tenantId: string): Promise<boolean> {
    const [goal] = await db
      .select({ id: aryaGoals.id })
      .from(aryaGoals)
      .where(and(
        eq(aryaGoals.id, goalId),
        ownedByUser(tenantId)!,
      ))
      .limit(1);
    if (!goal) return false;

    await db.delete(aryaGoalSteps).where(eq(aryaGoalSteps.goalId, goal.id));
    await db.delete(aryaGoals).where(and(
      eq(aryaGoals.id, goal.id),
      ownedByUser(tenantId)!,
    ));
    return true;
  }
}
