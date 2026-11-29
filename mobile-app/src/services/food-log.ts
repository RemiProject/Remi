import { kitchenRequest, operationKey } from './kitchen-api';

const mutation = 'mutation LogFood($input: LogMealInputType!) { logMeal(input: $input) { __typename ... on MealLogSuccessType { replayed } } }';

export interface LoggedFood { foodId: string; amount: string; unit: string }
export type FoodLogInput = ReturnType<typeof newFoodLog>;

/** Build once per confirmation and resubmit the same object on retry: same key and time, so it's never logged twice. */
export function newFoodLog(items: LoggedFood[], name: string) {
  return { mealType: 'OTHER', eatenAt: new Date().toISOString(), origin: 'UNKNOWN', name: name.slice(0, 200), items, idempotencyKey: operationKey() };
}

/** Records food eaten without touching kitchen stock (the same call as "Log food eaten away"). */
export async function submitFoodLog(input: FoodLogInput) {
  const result = await kitchenRequest<{ logMeal: { __typename: string } }>(mutation, { input });
  if (result.logMeal.__typename !== 'MealLogSuccessType') throw new Error('The food could not be logged.');
}
