// Local development only: creates a demo account on a local API and stocks its kitchen across every place and zone,
// with some food due soon and one item past its date, so the kitchen scene can be seen with real data.
// Run from mobile-app: node scripts/seed-demo-kitchen.mjs [http://localhost:3000]
// Sign in to the app with the demo account in scripts/demo-account.mjs. Never point this at a shared or production API.
import { randomUUID } from 'node:crypto';

const API = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+)(:\d+)?$/.test(API)) throw new Error(`Refusing to seed a non-local API: ${API}`);
import { DEMO } from './demo-account.mjs';

async function gql(query, variables = {}, token, household) {
  const response = await fetch(`${API}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json',
    ...(token ? { authorization: `Bearer ${token}` } : {}), ...(household ? { 'x-household-id': household } : {}) }, body: JSON.stringify({ query, variables }) });
  const body = await response.json();
  if (body.errors?.length) throw Object.assign(new Error(body.errors.map(e => e.message).join('; ')), { errors: body.errors });
  return body.data;
}

// [catalogue name, place, days until expiry (null = no date), amount]
const FOOD = [
  ['spinach', 'FRIDGE', 1, 200], ['tomato', 'COUNTER', 3, 4], ['carrot', 'FRIDGE', 9, 6], ['lemon', 'FRIDGE', 14, 3],
  ['yogurt', 'FRIDGE', 2, 500], ['cheddar cheese', 'FRIDGE', 20, 250], ['butter', 'FRIDGE', 30, 200],
  ['salmon', 'FRIDGE', 0, 400], ['chickpeas', 'PANTRY', null, 400], ['ketchup', 'FRIDGE', 60, 300], ['orange juice', 'FRIDGE', -1, 1000],
  ['chicken breast', 'FREEZER', 90, 600], ['ground beef', 'FREEZER', 60, 500], ['green peas', 'FREEZER', 120, 450],
  ['banana', 'COUNTER', 3, 5], ['apple', 'COUNTER', 10, 4], ['onion', 'PANTRY', 25, 3],
  ['white rice', 'PANTRY', null, 1000], ['pasta', 'PANTRY', null, 500], ['olive oil', 'PANTRY', null, 750], ['cumin', 'PANTRY', null, 50],
  ['honey', 'PANTRY', null, 350], ['chocolate', 'PANTRY', 120, 100], ['almonds', 'PANTRY', 90, 200],
];

try {
  await gql('mutation R($input: RegisterInput!) { register(input: $input) { userId } }', { input: { ...DEMO, timezone: 'Africa/Cairo', languageCode: 'en' } });
  console.log('Registered', DEMO.email);
} catch (error) { if (!/exist|taken|already/i.test(error.message)) throw error; console.log('Account exists; signing in.'); }
const { login } = await gql('mutation L($input: LoginInput!) { login(input: $input) { accessToken } }', { input: { identifier: DEMO.email, password: DEMO.password } });
const token = login.accessToken;
let { myHouseholds } = await gql('{ myHouseholds { household { id name } } }', {}, token);
const household = myHouseholds[0]?.household.id ?? await gql('mutation H($input: CreateHouseholdInput!) { createHousehold(input: $input) }', { input: { name: 'Demo kitchen', timezone: 'Africa/Cairo' } }, token).then(d => d.createHousehold);
const { inventory } = await gql('{ inventory(first: 50) { nodes { id } } }', {}, token, household);
if (inventory.nodes.length) { console.log(`Kitchen already has ${inventory.nodes.length} items; leaving it as is.`); process.exit(0); }

for (const [name, storageLocation, days, amount] of FOOD) {
  const { foods } = await gql('query F($search: String) { foods(first: 10, search: $search) { nodes { id name defaultUnit } } }', { search: name }, token, household);
  const food = foods.nodes.find(f => f.name.toLowerCase() === name);
  if (!food) { console.warn('Not in catalogue:', name); continue; }
  const expiry = days === null ? null : new Date(Date.now() + days * 864e5).toISOString().slice(0, 10) + 'T21:59:59.000Z';
  await gql('mutation S($input: InventoryStockInput!) { addStock(input: $input) { __typename } }', { input: {
    foodId: food.id, amount: String(amount), unit: food.defaultUnit, storageLocation, estimatedExpiryAt: expiry, idempotencyKey: randomUUID() } }, token, household);
  console.log('Added', name, '→', storageLocation);
}
