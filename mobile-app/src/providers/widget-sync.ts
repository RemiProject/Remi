import { useEffect } from 'react';
import { AppState } from 'react-native';
import { subscribeHouseholdSelection } from '@/services/active-household-service';
import { refreshWidgets } from '@/services/android-widgets';
import { tiles } from '@/services/widget-bridge';
import { connectivity } from '@/services/connectivity';
import { useLanguage } from './language-provider';
import { useAuth } from './auth-provider';

export function useWidgetSync(){
  const {user,ready}=useAuth();
  const {language,ready:localized}=useLanguage();
  const owner=user?.id;
  useEffect(()=>{
    if(!tiles || !ready || !localized || !owner) return;
    const refresh=()=>{void refreshWidgets(language);};
    let timer=setTimeout(refresh,2200);
    const later=()=>{clearTimeout(timer);timer=setTimeout(refresh,2200);};
    const foreground=AppState.addEventListener('change',state=>{if(state==='active')later();});
    const online=connectivity.subscribe(()=>{if(!connectivity.isOffline())later();});
    const selection=subscribeHouseholdSelection(()=>{tiles?.clear();later();});
    return ()=>{clearTimeout(timer);foreground.remove();online();selection();};
  },[owner,ready,localized,language]);
}
