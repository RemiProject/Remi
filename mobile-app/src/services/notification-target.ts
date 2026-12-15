export type Notice = {
  title:string; body:string; recipeId?:string|null; period?:string|null; portions?:string|null; id:string; householdId:string; type:string; estimated:boolean|null; sourceId:string|null;
  inventoryItemId:string|null; createdAt:string; readAt:string|null;
};
export const noticeFields='id title body recipeId period portions householdId type estimated sourceId inventoryItemId createdAt readAt';
export function notificationId(data:unknown) {
  const id=(data as {notificationId?:unknown})?.notificationId;
  return typeof id==='string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? id : null;
}
export const inbox={pathname:'/feature',params:{feature:'notifications'}} as const;
export function target(n:Notice) {
  switch(n.type){
    case 'EXPIRY_REVIEW': case 'LOW_STOCK': case 'EXPIRY_SOON': {
      const id=n.inventoryItemId??n.sourceId;
      return id ? {pathname:'/food/[id]',params:{id}} as const : '/kitchen';
    }
    case 'PURCHASE_RECEIVED': return '/kitchen';
    case 'HOUSEHOLD_INVITE': case 'MEMBER_CHANGED': return {pathname:'/feature',params:{feature:'household'}} as const;
    case 'ACCOUNT_SECURITY': return '/account-security';
    case 'MEAL_REMINDER': return n.recipeId && n.period ? {pathname:'/cooked-it',params:{id:n.recipeId,servings:n.portions??'',reminderId:n.id,period:n.period}} as const : '/plan';
    case 'HYDRATION_REMINDER': return '/hydration';
    case 'SHOPPING_REMINDER': return n.sourceId ? {pathname:'/feature',params:{feature:'shopping',focusList:n.sourceId}} as const : inbox;
    default: return inbox;
  }
}
