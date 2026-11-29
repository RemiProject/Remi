// Local development only: gives the demo account (scripts/seed-demo-kitchen.mjs) a calorie goal and about ten days of meals,
// with one rest day, so the Nutrition nook's chalkboard, plates, calendar and trophies show real data.
// Meals are logged as eaten away from home, so the demo kitchen's stock is not touched.
// Run from mobile-app after seed-demo-kitchen.mjs: node scripts/seed-demo-nutrition.mjs [http://localhost:3000]
import { randomUUID } from 'node:crypto';
import { DEMO } from './demo-account.mjs';

const API = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+)(:\d+)?$/.test(API)) throw new Error(`Refusing to seed a non-local API: ${API}`);

async function gql(query, variables = {}, token, household) {
  const response = await fetch(`${API}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json',
    ...(token ? { authorization: `Bearer ${token}` } : {}), ...(household ? { 'x-household-id': household } : {}) }, body: JSON.stringify({ query, variables }) });
  const body = await response.json();
  if (body.errors?.length) throw new Error(body.errors.map(e => e.message).join('; '));
  return body.data;
}

const { login } = await gql('mutation L($input: LoginInput!) { login(input: $input) { accessToken } }', { input: { identifier: DEMO.email, password: DEMO.password } });
const token = login.accessToken;
const { myHouseholds } = await gql('{ myHouseholds { household { id } } }', {}, token);
const household = myHouseholds[0].household.id;
await gql('mutation G($input: SetGoalInputType!) { setGoal(input: $input) { goalType } }', { input: { goalType: 'MAINTAIN', calorieTarget: 2000, proteinTargetG: 90 } }, token, household);

const food = async name => {
  const { foods } = await gql('query F($search: String) { foods(first: 10, search: $search) { nodes { id name defaultUnit } } }', { search: name }, token, household);
  const found = foods.nodes.find(f => f.name.toLowerCase() === name);
  if (!found) throw new Error(`Not in catalogue: ${name}`);
  return found;
};
const [oats, banana, chicken, rice, spinach, lentils, yogurt, almonds] = await Promise.all(['rolled oats', 'banana', 'chicken breast', 'white rice', 'spinach', 'cooked lentils', 'yogurt', 'almonds'].map(food));
// [meal type, hour, items as [food, amount]]
const DAY = [
  ['BREAKFAST', 8, [[oats, 80], [banana, 1], [yogurt, 150]]],
  ['LUNCH', 13, [[chicken, 200], [rice, 200], [spinach, 100]]],
  ['DINNER', 19, [[lentils, 250], [rice, 150], [almonds, 30]]],
];
// Ten days back to today; four days ago is a rest day, and today has only breakfast and lunch so far.
for (let back = 10; back >= 0; back--) {
  if (back === 4) continue;
  const date = new Date(Date.now() - back * 864e5);
  for (const [mealType, hour, items] of back === 0 ? DAY.slice(0, 2) : DAY) {
    const eatenAt = new Date(date); eatenAt.setHours(hour, 0, 0, 0);
    await gql('mutation M($input: LogMealInputType!) { logMeal(input: $input) { __typename } }', { input: {
      mealType, eatenAt: eatenAt.toISOString(), origin: 'AWAY', name: mealType.toLowerCase(), idempotencyKey: `demo-${back}-${mealType}-${randomUUID().slice(0, 8)}`,
      items: items.map(([f, amount]) => ({ foodId: f.id, amount: String(amount), unit: f.defaultUnit })) } }, token, household);
  }
  console.log('Logged', back === 0 ? 'today' : `${back} days ago`);
}
