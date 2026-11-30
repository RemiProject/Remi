import { ConnectedPlannerScreen } from '@/screens/connected-planner-screen';

/**
 * Meal planning remains a stable /plan deep link, but lives in the root stack so opening it from
 * More or Home preserves the caller and gives the screen normal back behavior without a hidden tab slot.
 */
export default function PlanRoute() {
  return <ConnectedPlannerScreen />;
}
