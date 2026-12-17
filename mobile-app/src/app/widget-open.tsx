import { useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { openWidget } from '@/services/android-widgets';
import { useAuth } from '@/providers/auth-provider';

export default function WidgetOpen(){
  const {r,w,i}=useLocalSearchParams<{r:string;w:string;i:string}>();
  const {ready,user}=useAuth();
  useEffect(()=>{
    if(!ready || !user) return;
    let live=true;
    void openWidget(r,Number(w),Number(i)).then(route=>{if(live)router.replace(route??'/widgets');})
      .catch(()=>{if(live)router.replace('/widgets');});
    return ()=>{live=false;};
  },[r,w,i,ready,user]);
  return null;
}
