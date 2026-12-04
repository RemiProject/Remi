const base = process.env.EXPO_PUBLIC_API_URL?.trim();
if (!base) throw new Error('EXPO_PUBLIC_API_URL is required for Nutrition API contract verification.');
const url = new URL(base);
if (url.port === '3000') throw new Error('Legacy port-3000 backend is not a Bloom-compatible API.');
const query = '{ query:__type(name:"Query"){fields{name}} mutation:__type(name:"Mutation"){fields{name}} }';
const response = await fetch(new URL('/graphql', url), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) });
if (!response.ok) throw new Error(`Nutrition schema check failed with HTTP ${response.status}.`);
const payload = await response.json();
if (payload.errors?.length) throw new Error(payload.errors.map((error) => error.message).join('; '));
const queries = new Set(payload.data?.query?.fields?.map((field) => field.name));
const mutations = new Set(payload.data?.mutation?.fields?.map((field) => field.name));
const missing = ['dailyNutrition', 'hydrationDays', 'hydrationPreference', 'hydrationRecords', 'mealDiary', 'recipeSuggestions'].filter((name) => !queries.has(name))
  .concat(['logHydration', 'updateHydration', 'setHydrationPreference', 'updateDiaryMeal'].filter((name) => !mutations.has(name)));
if (missing.length) throw new Error(`Bloom Nutrition API is incompatible; missing: ${missing.join(', ')}.`);
console.log('Bloom Nutrition GraphQL contract verified.');
