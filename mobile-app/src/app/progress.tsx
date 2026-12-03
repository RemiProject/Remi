import BloomNutritionScreen from '@/screens/bloom-nutrition-screen';

/** Progress Studio opens the shared Nutrition experience on its Progress panel; the switch moves between panels in place. */
export default function ProgressRoute() {
  return <BloomNutritionScreen initial="progress" standalone />;
}
