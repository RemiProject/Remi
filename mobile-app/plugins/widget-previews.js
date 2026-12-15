// Static system picker examples. No account or live data is read.
module.exports = function previews(put) {
  const ns='xmlns:android="http://schemas.android.com/apk/res/android"';
  function vector(key,w,h,paths) {
    put('res/drawable/sig_example_'+key+'.xml','<vector '+ns+' android:width="'+w+'dp" android:height="'+h+'dp" android:viewportWidth="'+w+'" android:viewportHeight="'+h+'">'+paths+'</vector>');
  }
  const path=(data,fill,stroke='#00000000',width=0,more='')=>'<path android:pathData="'+data+'" android:fillColor="'+fill+'" android:strokeColor="'+stroke+'" android:strokeWidth="'+width+'" android:strokeLineCap="round" '+more+'/>';
  vector('glass',88,134,
    path('M8,15 Q44,0 80,15 L70,117 Q44,131 18,117 Z','#33CDE4FF','#C5E4EDFF',1.6)+
    path('M15,77 Q40,84 73,77 L69,115 Q44,125 19,115 Z','#20B4FF')+
    path('M15,77 Q40,69 73,77 Q40,87 15,77 Z','#95F5FD')+
    path('M8,15 C8,6 80,6 80,15 C80,24 8,24 8,15 Z M14,26 L18,67','#00000000','#FAFFFFFF',1.6));
  vector('bar',150,7,path('M4,3.5 H146','#00000000','#48FFFFFF',7)+path('M4,3.5 H56','#00000000','#67F4FF',7));
  const ring='M40,4 A36,36 0,0 1,40 76 A36,36 0,0 1,40 4';
  for(const [i,fraction] of [0.62,0.75,0.5].entries()){
    vector('ring'+i,80,80,path(ring,'#00000000','@color/sig_track',6)+path(ring,'#00000000','@color/sig_'+['energy','protein','fibre'][i],6,'android:trimPathEnd="'+fraction+'"'));
  }
};
