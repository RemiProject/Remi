import { describe, expect, it } from 'vitest';
import { preview, type PreviewSource } from '@/modules/notifications/application/preview.js';

const sample: PreviewSource = {id:'opaque-id',language:'en',kind:'LOW_STOCK',food:'whole milk',quantity:'350.000',unit:'MILLILITER',
  period:'LUNCH',recipe:'Chicken and rice',servings:'2',needed:3,days:2,estimated:false,leftHome:false};
const render = (fields:Partial<PreviewSource>) => preview({...sample,detailed:true,...fields});
const kinds: PreviewSource['kind'][] = ['EXPIRY_SOON','EXPIRY_REVIEW','LOW_STOCK','MEAL_REMINDER','SHOPPING_REMINDER','HYDRATION_REMINDER',
  'SAFETY_REVIEW','RECOMMENDATION_READY','MEMBER_CHANGED','HOUSEHOLD_INVITE','PURCHASE_RECEIVED','ACCOUNT_SECURITY'];

describe('Notification previews', () => {
  for (const language of ['en','ar']) {
    it.each(kinds)('defaults to private, localized '+language+' copy for %s', kind => {
      const result=preview({...sample,language,kind});
      expect(result).toEqual(render({language,kind,detailed:false}));
      for(const field of [result.title,result.body]){
        expect(field).toMatch(language==='ar'?/[ء-ي]/:/[a-z]/);
        expect(field).not.toMatch(/milk|Chicken|opaque|\d|[٠-٩]|open the app/i);
      }
      if(!['LOW_STOCK','MEAL_REMINDER','SHOPPING_REMINDER','EXPIRY_SOON','EXPIRY_REVIEW','MEMBER_CHANGED'].includes(kind))
        expect(render({language,kind})).toEqual(result);
    });
  }
  it('uses the recorded or estimated date and respects calendar boundaries',()=>{
    expect(render({kind:'EXPIRY_SOON'}).title).toContain('Recorded expiry date in 2 days');
    expect(render({kind:'EXPIRY_SOON',estimated:true,days:1}).title).toContain('Estimated storage date tomorrow');
    expect(render({kind:'EXPIRY_REVIEW',estimated:true}).title).toContain('has passed');
    expect(render({kind:'EXPIRY_SOON',language:'ar'}).title).toContain('بعد يومين');
    expect(render({kind:'EXPIRY_SOON',days:0}).title).toContain('today');
  });
  it.each([['GRAM','350 g'],['KILOGRAM','350 kg'],['MILLILITER','350 ml'],['LITER','350 L'],['PIECE','350 pieces']])('preserves %s', (unit,value)=>{
    expect(render({unit}).body).toContain(value);
  });
  it('does not invent missing fields or interpolate unsafe labels',()=>{
    expect(render({quantity:null,food:'owner@example.com'}).body).not.toContain('0');
    expect(render({quantity:null,food:'owner@example.com'}).title).not.toContain('@');
    expect(render({kind:'MEAL_REMINDER',recipe:null,servings:null}).body).not.toContain('serving');
    expect(render({kind:'MEAL_REMINDER',recipe:'A\n1234'}).body).toBe('2 servings');
    expect(render({kind:'SHOPPING_REMINDER',needed:null}).body).not.toMatch(/\d/);
  });
  it('inflects counts and identifies a planned meal',()=>{
    expect(render({kind:'SHOPPING_REMINDER',needed:1}).body).toBe('1 item left to buy.');
    expect(render({kind:'SHOPPING_REMINDER',language:'ar',needed:2}).body).toContain('صنفان');
    expect(render({kind:'MEAL_REMINDER'})).toEqual({title:'Time for lunch',body:'Chicken and rice — 2 servings'});
    expect(render({kind:'MEAL_REMINDER',language:'ar'}).body).toContain('حصتان');
  });
});
