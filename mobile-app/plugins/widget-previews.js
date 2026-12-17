// Static launcher-picker examples. No account or live data is read.
// They mirror Ink.kt: one Hydration ring, the quick-add segments and concentric nutrition rings.
module.exports = function previews(put) {
  const ns='xmlns:android="http://schemas.android.com/apk/res/android"';
  function vector(key,w,h,paths) {
    put('res/drawable/sig_example_'+key+'.xml','<vector '+ns+' android:width="'+w+'dp" android:height="'+h+'dp" android:viewportWidth="'+w+'" android:viewportHeight="'+h+'">'+paths+'</vector>');
  }
  const path=(data,fill,stroke='#00000000',width=0,more='')=>'<path android:pathData="'+data+'" android:fillColor="'+fill+'" android:strokeColor="'+stroke+'" android:strokeWidth="'+width+'" android:strokeLineCap="round" '+more+'/>';
  const circle=(c,r)=>'M'+c+','+(c-r)+' A'+r+','+r+' 0,0 1,'+c+','+(c+r)+' A'+r+','+r+' 0,0 1,'+c+','+(c-r);
  vector('ring',88,88,path(circle(44,39.5),'#00000000','#33FFFFFF',9)+path(circle(44,39.5),'#00000000','#7FE3FF',9,'android:trimPathEnd="0.625"'));
  // Eight quick-add segments, five filled (1250 of 2000 ml at 250 ml).
  let seg='';
  for(let i=0;i<8;i++)seg+=path('M'+(i*20+3)+',3 H'+(i*20+15),'#00000000',i<5?'#7FE3FF':'#33FFFFFF',6);
  vector('bar',160,6,seg);
  // Energy outer, protein middle; fibre has no goal and therefore no ring.
  vector('rings',96,96,
    path(circle(48,43.5),'#00000000','@color/sig_track',9)+path(circle(48,43.5),'#00000000','@color/sig_energy',9,'android:trimPathEnd="0.62"')+
    path(circle(48,31.5),'#00000000','@color/sig_track',9)+path(circle(48,31.5),'#00000000','@color/sig_protein',9,'android:trimPathEnd="0.75"'));
};
