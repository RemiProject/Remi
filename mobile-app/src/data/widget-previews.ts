// Android RemoteViews from PR #46. Sample day only, never account data.
export const previews = {
  light: {
    en: {
      Water: require('../../assets/signature-widgets/water-en-light.webp'),
      Shopping: require('../../assets/signature-widgets/shopping-en-light.webp'),
      Kitchen: require('../../assets/signature-widgets/kitchen-en-light.webp'),
      Meals: require('../../assets/signature-widgets/meals-en-light.webp'),
      Nutrition: require('../../assets/signature-widgets/nutrition-en-light.webp'),
    },
    ar: {
      Water: require('../../assets/signature-widgets/water-ar-light.webp'),
      Shopping: require('../../assets/signature-widgets/shopping-ar-light.webp'),
      Kitchen: require('../../assets/signature-widgets/kitchen-ar-light.webp'),
      Meals: require('../../assets/signature-widgets/meals-ar-light.webp'),
      Nutrition: require('../../assets/signature-widgets/nutrition-ar-light.webp'),
    },
  },
  dark: {
    en: {
      Water: require('../../assets/signature-widgets/water-en-dark.webp'),
      Shopping: require('../../assets/signature-widgets/shopping-en-dark.webp'),
      Kitchen: require('../../assets/signature-widgets/kitchen-en-dark.webp'),
      Meals: require('../../assets/signature-widgets/meals-en-dark.webp'),
      Nutrition: require('../../assets/signature-widgets/nutrition-en-dark.webp'),
    },
    ar: {
      Water: require('../../assets/signature-widgets/water-ar-dark.webp'),
      Shopping: require('../../assets/signature-widgets/shopping-ar-dark.webp'),
      Kitchen: require('../../assets/signature-widgets/kitchen-ar-dark.webp'),
      Meals: require('../../assets/signature-widgets/meals-ar-dark.webp'),
      Nutrition: require('../../assets/signature-widgets/nutrition-ar-dark.webp'),
    },
  },
} as const;
