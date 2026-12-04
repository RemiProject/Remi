import BloomNutritionScreen from '@/screens/bloom-nutrition-screen';

/** Remy's Garden opens the shared Nutrition experience on its Garden panel; the switch moves between panels in place. */
export default function GardenRoute() {
  return <BloomNutritionScreen initial="garden" standalone />;
}
