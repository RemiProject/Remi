package com.remi.widgets

import android.appwidget.*
import android.app.PendingIntent
import android.content.*
import android.content.res.Configuration
import android.health.connect.*
import android.health.connect.datatypes.*
import android.net.Uri
import android.os.*
import android.widget.RemoteViews
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.PermissionAwareActivity
import java.time.*
import java.util.Locale
import org.json.*
import APP_NAMESPACE.R
import kotlinx.coroutines.launch

private val permissions = listOf("STEPS","DISTANCE","ACTIVE_CALORIES_BURNED").map { "android.permission.health.READ_"+it }
private fun Context.grants() = permissions.map { Build.VERSION.SDK_INT>=34 && checkSelfPermission(it)==0 }
private fun Context.supported() = Build.VERSION.SDK_INT>=34 && getSystemService(HealthConnectManager::class.java)!=null

private const val BG="android.permission.health.READ_HEALTH_DATA_IN_BACKGROUND"
private fun Context.backgroundSupported()=supported() && (Build.VERSION.SDK_INT>=35 || android.os.ext.SdkExtensions.getExtensionVersion(34)>=13)
private fun Context.backgroundAllowed()=backgroundSupported() && checkSelfPermission(BG)==0

// Only one in-memory day. Never serialize health readings into a widget action or a Remi request.
object Motion {
    var day:JSONObject?=null
    var epoch=0L
    var account=""
    var enabled=false
    var visible=false
    var background=false
    var strideCm=0.0
    var allowed=listOf(false,false,false)
    fun reset(c:Context) {
        epoch++
        day=null
        enabled=false
        visible=false
        background=false
        strideCm=0.0
        account=""
        render(c)
    }
    fun render(c:Context){
        val s=Tiles.read(c)
        val prefs=c.getSharedPreferences("remi.widget.presentation",0)
        val ar=prefs.getString("locale",Locale.getDefault().language)=="ar"
        val locale=if(ar) Locale.forLanguageTag("ar-EG") else Locale.ENGLISH
        fun t(en:String,arabic:String)=if(ar) arabic else en
        val theme=prefs.getString("override",null)?:s.optJSONObject("options")?.optString("appearance")?:prefs.getString("app","system")
        val dark=theme=="dark" || (theme!="light" && c.resources.configuration.uiMode and 48 == 32)
        val mgr=AppWidgetManager.getInstance(c)
        val grants=c.grants()
        val show=enabled && visible && account.isNotEmpty() && s.optString("owner").endsWith("|"+account) &&
            s.optJSONObject("options")?.optBoolean("visible")==true && s.optString("access").isBlank()
        if(!show || grants!=allowed || day?.optString("date")!=LocalDate.now().toString() ||
            day?.optString("zone")!=ZoneId.systemDefault().id) day=null
        val data=day
        val age=System.currentTimeMillis()-(data?.optLong("time")?:0L)
        val status=when {
            !c.supported()->t("Unavailable","غير متاح")
            s.optString("access")=="signedOut"->t("Sign in","سجل الدخول")
            !show->t("Private · Open","خاص · افتح")
            grants.none{it}->t("Allow access","اسمح بالوصول")
            data==null->t("Tap to refresh","اضغط للتحديث")
            age !in 0..1800000->t("Stale · Refresh","قديم · تحديث")
            (0..2).all{data.isNull("v"+it)}->t("No records","لا سجلات")
            else->java.text.SimpleDateFormat("HH:mm",locale).format(java.util.Date(data.getLong("time")))
        }
        for(id in mgr.getAppWidgetIds(ComponentName(c,ActivityTile::class.java))){
            // The embedded host retains widget-open when a restored task receives onNewIntent.
            val open=Intent(Intent.ACTION_VIEW,Uri.parse("remi-v4://widget-open?r=activity&w="+id+"&i=-1"),c,APP_NAMESPACE.MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            val opts=mgr.getAppWidgetOptions(id)
            val landscape=c.resources.configuration.orientation==Configuration.ORIENTATION_LANDSCAPE
            val h=opts.getInt(if(landscape)"appWidgetMinHeight" else "appWidgetMaxHeight")
            val w=opts.getInt(if(landscape)"appWidgetMaxWidth" else "appWidgetMinWidth")
            val wide=w>=275 && h<230
            val v=RemoteViews(c.packageName,if(wide) R.layout.motion_wide else R.layout.motion)
            v.setInt(R.id.motion_root,"setBackgroundResource",if(dark) R.drawable.motion_dark else R.drawable.motion_light)
            v.setTextViewText(R.id.motion_title,t("Activity","النشاط")+" · "+status)
            v.setTextColor(R.id.motion_title,if(dark) -1 else 0xff182044.toInt())
            val labels=listOf(t("steps","خطوة"),t("km","كم"),t("active kcal","سعرة نشطة"))
            val colors=if(dark) listOf(0xff91baff,0xff60e7be,0xffffb56b) else listOf(0xff2448bb,0xff006749,0xff993705)
            for((i,key) in listOf(R.id.motion_a,R.id.motion_b,R.id.motion_c).withIndex()){
                val measured=data?.optDouble("v"+i)
                val estimated=i==1 && data!=null && measured?.isFinite()!=true && !data.optBoolean("error1") &&
                    strideCm>0 && grants[0] && data.optDouble("v0").isFinite()
                val x=if(estimated) data!!.getDouble("v0")*strideCm/100000.0 else measured
                val n=if(!estimated && show && i<grants.size && !grants[i]) t("Locked","مقفل") else if(x==null || !x.isFinite()) "—" else java.text.NumberFormat.getInstance(locale).apply{maximumFractionDigits=if(i==1)2 else 0}.format(x)
                v.setTextViewText(key,(if(estimated)t("Est. ","تقدير ") else "")+n+(if(wide || h>=230)"\n" else " ")+labels[i])
                v.setTextColor(key,colors[i].toInt())
                val size=when { wide->19;h>=230 && w>=200->if(i==0)34 else 23; i==0->21;else->15 }
                v.setTextViewTextSize(key,android.util.TypedValue.COMPLEX_UNIT_SP,size.toFloat())
            }
            v.setOnClickPendingIntent(R.id.motion_root,PendingIntent.getActivity(c,id,open,PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
            mgr.updateAppWidget(id,v)
        }
    }
}

class ActivityTile:AppWidgetProvider(){
    override fun onReceive(c:Context,intent:Intent){
        Motion.render(c)
        // Periodic launcher delivery is opportunistic. Never wake a signed-out process to read health records.
        if(intent.action!=AppWidgetManager.ACTION_APPWIDGET_UPDATE || !Motion.enabled || !Motion.visible ||
            !Motion.background || !c.backgroundAllowed() || c.grants().none{it})return
        val s=Tiles.read(c)
        if(!s.optString("owner").endsWith("|"+Motion.account) || s.optJSONObject("options")?.optBoolean("visible")!=true ||
            s.optString("access").isNotBlank())return
        val ticket=Motion.epoch
        val grants=c.grants()
        val pending=goAsync()
        kotlinx.coroutines.MainScope().launch {
            try{
                val next=kotlinx.coroutines.withTimeout(6500){HealthReader.rows(c,1,grants)}
                if(ticket==Motion.epoch && grants==c.grants() && c.backgroundAllowed()){
                    Motion.day=next.getJSONObject(0)
                    Motion.allowed=grants
                }
            }catch(_:Exception){ /* Retain only a still-authorized same-day snapshot. */ }
            finally{try{Motion.render(c)}finally{pending.finish()}}
        }
    }
}

// Platform integration on Android 14+. Use typed aggregates, never sum sources or join overlapping intervals.
@android.annotation.TargetApi(34)
private object HealthReader {
    suspend fun rows(c:Context,days:Int,permissions:List<Boolean>):JSONArray {
        val manager=c.getSystemService(HealthConnectManager::class.java)?:error("health")
        val now=Instant.now()
        val zone=ZoneId.systemDefault()
        val today=LocalDate.ofInstant(now,zone)
        val result=JSONArray()
        run {
            val date=today
            val start=date.atStartOfDay(zone).toInstant()
            val end=minOf(now,date.plusDays(1).atStartOfDay(zone).toInstant())
            val row=JSONObject().put("date",date.toString()).put("zone",zone.id).put("time",now.toEpochMilli())
            if(start<end){
                val range=TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build()
                suspend fun <T:Any> read(index:Int,metric:AggregationType<T>):T? = kotlinx.coroutines.suspendCancellableCoroutine { cont ->
                    val query=AggregateRecordsRequest.Builder<T>(range).addAggregationType(metric).build()
                    manager.aggregate(query,c.mainExecutor,object:OutcomeReceiver<AggregateRecordsResponse<T>,HealthConnectException>{
                        override fun onResult(value:AggregateRecordsResponse<T>){
                            if(!cont.isActive)return
                            cont.resumeWith(runCatching {
                            val amount=value.get(metric)
                            if(amount!=null){
                                val sources=value.getDataOrigins(metric).orEmpty().map { it.packageName }.distinct().sorted()
                                row.put("sources"+index,JSONArray(sources))
                            }
                            amount
                            })
                        }
                        override fun onError(error:HealthConnectException){ cont.resumeWith(Result.failure(error)) }
                    })
                }
                suspend fun capture(i:Int,fn:suspend ()->Number?){
                    if(permissions[i])try{
                        val reading=kotlinx.coroutines.withTimeoutOrNull(1900){Pair(true,fn())}
                        if(reading==null)row.put("error"+i,true) else row.put("v"+i,reading.second)
                    }catch(e:kotlinx.coroutines.CancellationException){throw e}
                    catch(_:Exception){row.put("error"+i,true)}
                }
                capture(0){read(0,StepsRecord.STEPS_COUNT_TOTAL)}
                capture(1){read(1,DistanceRecord.DISTANCE_TOTAL)?.inMeters?.div(1000.0)}
                capture(2){read(2,ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL)?.inCalories?.div(1000.0)}
            }
            result.put(row)
        }
        if(days>1){
            // Closed days use calendar periods so DST changes do not shift the buckets.
            val first=today.minusDays((days-1).toLong())
            val range=LocalTimeRangeFilter.Builder().setStartTime(first.atStartOfDay())
                .setEndTime(today.atStartOfDay()).build()
            for(offset in 1 until days){
                result.put(JSONObject().put("date",today.minusDays(offset.toLong()).toString())
                    .put("zone",zone.id).put("time",now.toEpochMilli()))
            }
            suspend fun <T:Any> history(i:Int,metric:AggregationType<T>,convert:(T)->Number){
                if(!permissions[i])return
                try{
                    val groups=kotlinx.coroutines.withTimeoutOrNull(3200){
                        kotlinx.coroutines.suspendCancellableCoroutine<List<AggregateRecordsGroupedByPeriodResponse<T>>> { cont ->
                            val query=AggregateRecordsRequest.Builder<T>(range).addAggregationType(metric).build()
                            manager.aggregateGroupByPeriod(query,Period.ofDays(1),c.mainExecutor,
                                object:OutcomeReceiver<List<AggregateRecordsGroupedByPeriodResponse<T>>,HealthConnectException>{
                                    override fun onResult(value:List<AggregateRecordsGroupedByPeriodResponse<T>>){
                                        if(cont.isActive)cont.resumeWith(Result.success(value))
                                    }
                                    override fun onError(error:HealthConnectException){
                                        if(cont.isActive)cont.resumeWith(Result.failure(error))
                                    }
                                })
                        }
                    } ?: error("history timeout")
                    for(group in groups){
                        val offset=(today.toEpochDay()-group.startTime.toLocalDate().toEpochDay()).toInt()
                        if(offset !in 1 until days)continue
                        val amount=group.get(metric) ?: continue
                        val row=result.getJSONObject(offset)
                        row.put("v"+i,convert(amount))
                        val origins=group.getDataOrigins(metric).orEmpty().map { it.packageName }.distinct().sorted()
                        row.put("sources"+i,JSONArray(origins))
                    }
                }catch(e:kotlinx.coroutines.CancellationException){throw e}
                catch(_:Exception){
                    for(offset in 1 until days)result.getJSONObject(offset).apply {
                        remove("v"+i)
                        remove("sources"+i)
                        put("error"+i,true)
                    }
                }
            }
            history(0,StepsRecord.STEPS_COUNT_TOTAL){it}
            history(1,DistanceRecord.DISTANCE_TOTAL){it.inMeters/1000.0}
            history(2,ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL){it.inCalories/1000.0}
        }
        check(zone==ZoneId.systemDefault() && today==LocalDate.now())
        return result
    }
}

class HealthModule(private val c:ReactApplicationContext):ReactContextBaseJavaModule(c){
    override fun getName()="RemiHealth"
    @ReactMethod fun request(background:Boolean,p:Promise){
        c.runOnUiQueueThread {
            val a=c.currentActivity as? PermissionAwareActivity
            if(!c.supported() || a==null){p.resolve(false);return@runOnUiQueueThread}
            if(background && !c.backgroundSupported()){p.resolve(false);return@runOnUiQueueThread}
            try{a.requestPermissions(if(background)arrayOf(BG) else permissions.toTypedArray(),9241){_,_,_->p.resolve(true); true}}
            catch(_:Exception){p.resolve(false)}
        }
    }
    @ReactMethod fun settings(){
        try{c.startActivity(Intent("android.health.connect.action.HEALTH_HOME_SETTINGS").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))}
        catch(_:Exception){c.startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+c.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))}
    }
    @ReactMethod fun clearHealth(){ c.runOnUiQueueThread {Motion.reset(c)} }
    @ReactMethod fun query(user:String,connected:Boolean,widget:Boolean,background:Boolean,stride:Double,days:Int,p:Promise){
        kotlinx.coroutines.MainScope().launch {
            if(Motion.account!=user || !connected || Motion.visible!=widget) Motion.reset(c)
            val ticket=++Motion.epoch
            val granted=c.grants()
            Motion.account=user
            Motion.enabled=connected
            Motion.visible=widget
            Motion.strideCm=if(stride>0 && stride<=300)stride else 0.0
            Motion.background=background && c.backgroundAllowed()
            Motion.render(c)
            val data=JSONObject().put("supported",c.supported()).put("allowed",JSONArray(granted))
                .put("backgroundSupported",c.backgroundSupported()).put("background",Motion.background)
                .put("nativeSteps",Build.VERSION.SDK_INT>=34 && android.os.ext.SdkExtensions.getExtensionVersion(34)>=20)
            try{
                if(connected && c.supported() && granted.any{it}){
                    val daysRead=kotlinx.coroutines.withTimeout(20000){HealthReader.rows(c,days.coerceIn(1,30),granted)}
                    check(ticket==Motion.epoch && c.grants()==granted)
                    Motion.day=daysRead.getJSONObject(0)
                    Motion.allowed=granted
                    data.put("rows",daysRead)
                    Motion.render(c)
                }
                p.resolve(data.toString())
            }catch(_:Exception){
                if(ticket==Motion.epoch){Motion.day=null;Motion.render(c)}
                p.reject("ACTIVITY","Refresh required")
            }
        }
    }
}

// Privacy information is reachable before sign-in and contains no personal data.
class HealthNotice:android.app.Activity(){
    override fun onCreate(b:Bundle?){
        super.onCreate(b)
        setContentView(android.widget.TextView(this).apply{
            setPadding(48,90,48,32);textSize=18f
            text=if(Locale.getDefault().language=="ar") "نشاط ريمي\n\nنقرأ الخطوات والمسافة والسعرات النشطة من Health Connect على جهازك فقط. لا نشاركها مع الأسرة أو الخادم. يمكنك إخفاء الأداة وسحب الأذونات من إعدادات Health Connect."
            else "Remi Activity\n\nWith your permission Remi reads steps, distance and active calories from Health Connect on this device. No health readings are sent to the server or household. Home visibility is optional. Disconnect in Activity and revoke permissions in Health Connect settings."
        })
    }
}
