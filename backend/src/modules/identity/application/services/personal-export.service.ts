import { Inject, Injectable } from '@nestjs/common';
import { DomainError } from '@/shared/domain-error.js';
import { TransactionRunner } from '@/platform/db/transaction-runner.js';
import { PASSWORD_HASHER, type PasswordHasherPort } from '@/modules/identity/domain/ports/password-hasher.port.js';
import { USER_REPOSITORY, type UserRepository } from '@/modules/identity/domain/ports/user.repository.js';
import { GoogleSessionExchange } from './google-session-exchange.js';
import { AvatarService } from './avatar.service.js';

// Explicit columns only. Adding a credential or audit field must never widen an export.
const personal = {
  UserProfile: 'birthDate gender heightCm weightKg activityLevel bodyDataConsentAt bodyDataConsentVersion updatedAt',
  UserWeightLog: 'measuredAt weightKg',
  UserGoal: 'goalType targetWeightKg calorieTarget proteinTargetG fiberTargetG targetSource startedAt endedAt',
  UserPreference: 'hideNutritionNumbers maxPrepTimeMin preferredDifficulty updatedAt',
  UserHealthCondition: 'healthConditionId status notes diagnosedAt',
  UserAllergy: 'foodId notes severity',
  UserAllergyCategory: 'categoryId severity',
  UserPreferredCuisine: 'cuisineId',
  UserDietaryPreference: 'dietaryPreference',
  UserDislikedCategory: 'categoryId',
  UserDislikedFood: 'foodId',
  UserFoodPreference: 'foodId frequency preferenceScore',
  UserDailyNutrition: 'date calories proteinG carbsG fatG fiberG sugarG sodiumMg mealCount isFinal',
  UserNutritionTrend: 'metric period avgValue changePercent calculatedAt',
  HydrationRecord: 'amountMl drankAt createdAt',
  HydrationPreference: 'targetMl defaultAmountMl updatedAt',
  NotificationPreference: 'type channel isEnabled quietHoursStart quietHoursEnd',
  UserDevice: 'platform appVersion createdAt lastSeenAt revokedAt',
  ExternalIdentity: 'provider createdAt consentAt',
} as const;

export type ExportProof = {password?: string; challenge?: string; idToken?: string};
@Injectable()
export class PersonalExportService {
  constructor(private readonly transactions: TransactionRunner,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasherPort,
    private readonly google: GoogleSessionExchange,
    private readonly avatars: AvatarService) {}

  async export(userId:string, proof:ExportProof) {
    const user=await this.users.findById(this.transactions.db,userId);
    const denied=()=>new DomainError('INVALID_CREDENTIALS','Confirm your account before exporting.',403);
    if (!user) throw denied();
    if (user.passwordHash) {
      if (!proof.password || !(await this.hasher.verify(user.passwordHash,proof.password))) throw denied();
    } else {
      if (!proof.challenge || !proof.idToken) throw denied();
      await this.google.verifyExport(userId,proof.challenge,proof.idToken);
    }

    const snapshot=await this.transactions.run(async tx=>{
      const [profile]=await tx.$queryRaw<Record<string,unknown>[]>`
        SELECT id,email,name,"firstName","lastName",username,"phoneNumber",timezone,"emailVerifiedAt","createdAt","updatedAt"
        FROM "User" WHERE id=${userId}::uuid AND "deletedAt" IS NULL
          AND "passwordHash" IS NOT DISTINCT FROM ${user.passwordHash}::text`;
      if (!profile) throw denied();
      const records:Record<string,unknown>={};
      for(const [table,columns] of Object.entries(personal)) {
        // Both identifiers come from the compile-time allowlist above. The owner is a bind variable.
        const projection=columns.split(' ').map(name=>'"'+name+'"').join(',');
        records[table]=await tx.$queryRawUnsafe('SELECT '+projection+' FROM "'+table+'" WHERE "userId"=$1::uuid',userId);
      }
      const memberships=await tx.$queryRaw<{householdId:string;role:string;joinedAt:Date;leftAt:Date|null}[]>`
        SELECT "householdId",role,"joinedAt","leftAt" FROM "HouseholdMember" WHERE "userId"=${userId}::uuid`;
      const households=[];
      for(const id of new Set(memberships.map(m=>m.householdId))) {
        await tx.$executeRaw`SELECT set_config('app.household_id', ${id}, true)`;
        const meals=await tx.$queryRaw`
          SELECT m.name,m."mealType",m."eatenAt",m.origin,
            (SELECT coalesce(json_agg(json_build_object('foodId',i."foodId",'quantity',i.quantity,'unit',i.unit,
              'quantityG',i."quantityG",'calories',i.calories,'proteinG',i."proteinG",'carbsG',i."carbsG",'fatG',i."fatG")),'[]')
             FROM "MealItem" i WHERE i."mealId"=m.id AND i."householdId"=m."householdId") items
          FROM "Meal" m WHERE m."userId"=${userId}::uuid AND m."householdId"=${id}::uuid ORDER BY m."eatenAt"`;
        const recipes=await tx.$queryRaw`
          SELECT name,description,servings,"createdAt","updatedAt" FROM "Recipe"
          WHERE "createdByUserId"=${userId}::uuid AND "householdId"=${id}::uuid`;
        const feedback=await tx.$queryRaw`
          SELECT subject,message,"createdAt" FROM "CookbookFeedback"
          WHERE "userId"=${userId}::uuid AND "householdId"=${id}::uuid`;
        const support=await tx.$queryRaw`
          SELECT t.reference,t.kind,t.category,t.subject,t.message,t."reproductionSteps",t.status,t."createdAt",
            (SELECT coalesce(json_agg(json_build_object('body',r.body,'createdAt',r."createdAt") ORDER BY r."createdAt"),'[]')
            FROM "SupportMessage" r WHERE r."requestId"=t.id AND NOT r.internal AND r."authorUserId"=${userId}::uuid) replies
          FROM "SupportRequest" t WHERE t."userId"=${userId}::uuid AND t."householdId"=${id}::uuid`;
        households.push({householdId:id,meals,recipes,feedback,support});
      }
      return {profile,records,memberships,households};
    },{userId,readOnly:true});
    const avatar=await this.avatars.read(userId);
    return JSON.stringify({version:1,exportedAt:new Date().toISOString(),...snapshot,avatar},null,2);
  }
}
