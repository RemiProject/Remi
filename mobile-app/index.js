import { AppRegistry } from 'react-native';
import { refreshWidgets } from './src/services/android-widgets';
import 'expo-router/entry';

AppRegistry.registerHeadlessTask('RemiWidget', () => refreshWidgets);
