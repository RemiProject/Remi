import { AppRegistry } from 'react-native';
import { refreshWidgets, widgetStarted } from './src/services/android-widgets';
import 'expo-router/entry';

// Job data is not a locale. Keep the last language selected in Remi.
AppRegistry.registerHeadlessTask('RemiWidget', () => input => {
  if (Number.isFinite(input?.dispatched)) widgetStarted(input.dispatched);
  return refreshWidgets();
});
