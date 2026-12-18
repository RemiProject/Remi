package com.remi.widgets

import android.app.*
import android.app.job.*
import android.appwidget.*
import android.content.*
import android.net.Uri
import android.os.Bundle
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONObject
import java.security.KeyStore
import java.text.SimpleDateFormat
import java.util.*
import javax.crypto.*
import javax.crypto.spec.GCMParameterSpec

private const val ALIAS = "remi.launcher.v1"
private fun nonce() = UUID.randomUUID().toString()

object Tiles {
    private val types = listOf(Water::class.java, Shopping::class.java, Kitchen::class.java, Meals::class.java, Nutrition::class.java)
    private fun store(c: Context) = c.getSharedPreferences(ALIAS, Context.MODE_PRIVATE)
    // No account data in this file. Presentation never competes with a write's CAS.
    private fun style(c:Context)=c.getSharedPreferences("remi.widget.presentation",Context.MODE_PRIVATE)
    private val themes=setOf("system","light","dark")
    @Synchronized fun present(c:Context,language:String,theme:String,signedIn:Boolean) {
        if(language !in setOf("en","ar") || theme !in themes)return
        val prefs=style(c)
        val changed=prefs.getString("locale",null)!=language || prefs.getString("app",null)!=theme
        if(changed)prefs.edit().putString("locale",language).putString("app",theme).apply()
        val s=read(c)
        if(signedIn && !s.has("owner") && !s.has("noHome") && s.optString("access") !in setOf("disabled","noHome","unavailable","expired")){
            clear(c,"disabled")
        }else if(changed)render(c,s)
    }
    @Synchronized fun appearance(c:Context,value:String){
        if(value !in themes || style(c).getString("override",null)==value)return
        style(c).edit().putString("override",value).apply()
        render(c)
    }
    private var configuration:List<Any>?=null
    @Synchronized fun configurationChanged(c:Context,cfg:android.content.res.Configuration){
        val next=listOf(cfg.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK,
            cfg.densityDpi,cfg.fontScale,cfg.orientation,cfg.locales.toLanguageTags())
        if(next==configuration)return
        configuration=next
        // No mutation, token rotation or backend request on a presentation event.
        render(c)
    }
    private fun key(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        return KeyGenerator.getInstance("AES","AndroidKeyStore").apply {
            init(KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build())
        }.generateKey()
    }
    @Synchronized fun read(c: Context): JSONObject {
        try {
            val data = store(c).getString("state",null)
            if (data != null) {
                val bytes = Base64.decode(data,Base64.NO_WRAP)
                val cipher = Cipher.getInstance("AES/GCM/NoPadding")
                cipher.init(Cipher.DECRYPT_MODE,key(),GCMParameterSpec(128,bytes,0,12))
                val state = JSONObject(String(cipher.doFinal(bytes,12,bytes.size-12),Charsets.UTF_8))
                if (state.optInt("version")==1) {
                    style(c).getString("override",null)?.let{state.optJSONObject("options")?.put("appearance",it)}
                    return state
                }
            }
        } catch (_: Exception) { store(c).edit().clear().commit() }
        return JSONObject().put("version",1).put("rev","empty").put("generation","none")
    }
    // The storage revision protects the entire encrypted document. Intent revisions
    // protect individual card types so a Water write cannot invalidate Shopping.
    private fun operation(s:JSONObject,type:String):JSONObject? {
        val op=s.optJSONObject("pending") ?: s.optJSONObject("failure") ?: return null
        return op.takeIf { it.optString("type",if(it.optString("cmd")=="check") "Shopping" else "Water")==type }
    }
    private fun signature(c:Context,s:JSONObject,type:String):List<Any?> {
        val prefs=s.optJSONObject("options")
        val visible=prefs?.optBoolean("visible")==true && (type!="Nutrition" || prefs.optBoolean("nutrition"))
        val card=if(visible && current(s))s.optJSONObject("cards")?.optJSONObject(type) else null
        val local=if(visible)operation(s,type) else null
        return listOf(s.optString("generation"),s.optString("owner"),s.optString("home"),
            s.optString("day"),s.optString("zone"),s.optBoolean("noHome"),s.optString("access"),visible,
            card?.toString(),local?.toString(),card==null && s.has("at"),
            card==null && s.optBoolean("offline"),card==null && s.optBoolean("error"))
    }
    fun timing(event:String,start:Long) {
        if(APP_NAMESPACE.BuildConfig.DEBUG)android.util.Log.i("RemiWidgetTime",event+"="+(System.currentTimeMillis()-start))
    }
    @Synchronized fun save(c: Context, state: JSONObject, expected: String): Boolean {
        val old=read(c)
        if(old.optString("rev")!=expected) return false
        val bindings=JSONObject()
        val changed=mutableSetOf<String>()
        for(type in types.map{it.simpleName}){
            val token=old.optJSONObject("bindings")?.optString(type)
            // Refresh a card that could still be on the launcher after the hour boundary.
            val expired=old.has("at") && !current(old) && !old.optBoolean("expired")
            if(token.isNullOrEmpty() || expired || signature(c,old,type)!=signature(c,state,type)){
                changed.add(type)
                bindings.put(type,nonce())
            }else bindings.put(type,token)
        }
        state.put("expired",state.has("at") && !current(state))
        state.put("bindings",bindings).put("rev",nonce())
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE,key())
        val data = cipher.iv + cipher.doFinal(state.toString().toByteArray(Charsets.UTF_8))
        if (!store(c).edit().putString("state",Base64.encodeToString(data,Base64.NO_WRAP)).commit()) return false
        android.os.Handler(android.os.Looper.getMainLooper()).post { Motion.render(c) }
        if(changed.isNotEmpty()) render(c,state,changed)
        val was=old.optJSONObject("pending")
        if(was!=null && !state.has("pending") && state.optString("result")=="confirmed" &&
            was.optString("generation")==state.optString("generation")){
            timing("confirmed",was.optLong("attempt",was.optLong("time")))
        }
        return true
    }
    @Synchronized fun clear(c: Context,reason:String="signedOut") {
        android.os.Handler(android.os.Looper.getMainLooper()).post { Motion.reset(c) }
        style(c).edit().remove("override").apply()
        store(c).edit().clear().commit()
        val blank=read(c).put("generation",nonce()).put("access",reason)
        try { save(c,blank,"empty") } catch (_: Exception) { render(c,blank) }
    }
    private const val JOB=23031
    private var running=false
    private var again=false
    private var directAgain=false
    @Synchronized fun enqueue(c:Context,direct:Boolean=false) {
        val scheduler=c.getSystemService(JobScheduler::class.java)
        if(running){
            again=true
            directAgain=directAgain || direct
            return
        }
        // Scheduling the same ID again stops a running job. Reuse the pending
        // delivery instead, including a system retry with backoff.
        if(scheduler.getPendingJob(JOB)!=null)return
        fun submit(expedited:Boolean):Boolean {
            val extras=android.os.PersistableBundle().apply{
                putLong("scheduled",android.os.SystemClock.elapsedRealtime())
            }
            val builder=JobInfo.Builder(JOB,ComponentName(c,WidgetJob::class.java))
                .setExtras(extras)
                .setBackoffCriteria(10000L,JobInfo.BACKOFF_POLICY_EXPONENTIAL)
            if(expedited && android.os.Build.VERSION.SDK_INT>=31)builder.setExpedited(true)
            else builder.setOverrideDeadline(0)
            return try {
                scheduler.schedule(builder.build())==JobScheduler.RESULT_SUCCESS
            }catch(_:IllegalStateException){false}
        }
        if(direct && android.os.Build.VERSION.SDK_INT>=31 && submit(true))return
        if(!submit(false))interrupted(c)
    }
    @Synchronized fun started(c:Context,params:JobParameters){
        running=true
        val op=read(c).optJSONObject("pending")
        if(op!=null){
            timing("attempt_age",op.optLong("attempt",op.optLong("time")))
            if(APP_NAMESPACE.BuildConfig.DEBUG){
                val delay=android.os.SystemClock.elapsedRealtime()-params.extras.getLong("scheduled")
                val expedited=android.os.Build.VERSION.SDK_INT>=31 && params.isExpeditedJob
                android.util.Log.i("RemiWidgetTime",(if(expedited)"expedited" else "ordinary")+"="+delay)
            }
        }
    }
    @Synchronized fun finished(c:Context,stopped:Boolean) {
        running=false
        val more=again
        val direct=directAgain
        again=false
        directAgain=false
        if(stopped || !more)interrupted(c)
        if(more && !stopped)android.os.Handler(c.mainLooper).post { enqueue(c,direct) }
    }
    // Process death loses the in-memory task. Never keep its executing marker on relaunch.
    @Synchronized fun recover(c:Context){
        if(!running && store(c).contains("state"))interrupted(c)
    }
    private fun interrupted(c:Context){
        val s=read(c)
        val op=s.optJSONObject("pending") ?:return
        if(op.optString("phase","executing")=="executing"){
            op.put("phase","ambiguous")
            save(c,s,s.getString("rev"))
        }
    }
    private fun current(s: JSONObject): Boolean {
        val zone = TimeZone.getTimeZone(s.optString("zone","UTC"))
        val day=SimpleDateFormat("yyyy-MM-dd",Locale.US).apply { timeZone=zone }.format(Date())
        return day==s.optString("day") && System.currentTimeMillis()-s.optLong("at") in 0L..3600000L
    }
    @Synchronized fun render(c:Context, s:JSONObject=read(c),changed:Set<String>?=null,ids:IntArray?=null) {
        val start=System.currentTimeMillis()
        val manager=AppWidgetManager.getInstance(c)
        val prefs=style(c)
        android.os.Handler(android.os.Looper.getMainLooper()).post { Motion.render(c) }
        val language=prefs.getString("locale",s.optString("locale",Locale.getDefault().language))
        val ar=language=="ar"
        val cards=if(s.has("alternate") && language!=s.optString("locale"))s.optJSONObject("alternate") else s.optJSONObject("cards")
        val appearance=prefs.getString("override",null) ?: s.optJSONObject("options")?.optString("appearance","")?.takeIf{it in themes}
            ?: prefs.getString("app","system")
        fun t(en:String,arabic:String)=if(ar) arabic else en
        for((idx,type) in types.withIndex()) {
            if(changed!=null && type.simpleName !in changed)continue
            for(id in manager.getAppWidgetIds(ComponentName(c,type))) {
            if(ids!=null && id !in ids)continue
            val opts=manager.getAppWidgetOptions(id)
            val landscape=c.resources.configuration.orientation==android.content.res.Configuration.ORIENTATION_LANDSCAPE
            val width=opts.getInt(if(landscape)AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH else AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,180)
            val height=opts.getInt(if(landscape)AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT else AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,140)
            val local=operation(s,type.simpleName)
            val enabled=s.optJSONObject("options")?.optBoolean("visible")==true
            val privateMode=!enabled || idx==4 && s.optJSONObject("options")?.optBoolean("nutrition")!=true
            val card=if(!privateMode && current(s)) cards?.optJSONObject(type.simpleName) else null
            val fallback=when {
                s.optBoolean("noHome") || s.optString("access")=="noHome"->t("Choose a household","اختر منزلًا")
                s.optString("access")=="disabled"->t("Widgets hidden · Settings","الأدوات مخفية · الإعدادات")
                s.optString("access")=="expired"->t("Session expired · Sign in","انتهت الجلسة · سجّل الدخول")
                s.optString("access")=="unavailable"->t("Temporarily unavailable","غير متاح مؤقتًا")
                !s.has("owner")->t("Sign in to Remi","سجّل الدخول")
                !enabled->t("Widgets hidden · Settings","الأدوات مخفية · الإعدادات")
                privateMode->t("Nutrition hidden · Settings","التغذية مخفية · الإعدادات")
                s.optBoolean("offline")->t("Offline","غير متصل")
                s.has("error")->t("Temporarily unavailable","غير متاح مؤقتًا")
                s.has("at")->t("Out of date","بيانات قديمة")
                else->t("Updating…","جارٍ التحديث…")
            }
            fun link(slot:Int,action:Boolean):PendingIntent {
                val uri=Uri.parse("remi-v4://widget-open?r="+(s.optJSONObject("bindings")?.optString(type.simpleName)?:s.getString("rev"))+"&w="+id+"&i="+slot)
                val flags=PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                if(action) return PendingIntent.getBroadcast(c,id,Intent(c,Action::class.java).setData(uri),flags)
                return PendingIntent.getActivity(c,id,Intent(Intent.ACTION_VIEW,uri)
                    .setClassName(c.packageName,c.packageName+".MainActivity")
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),flags)
            }
            val dark=when(appearance){
                "light"->false
                "dark"->true
                else->c.resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK == android.content.res.Configuration.UI_MODE_NIGHT_YES
            }
            val retry=!privateMode && s.has("owner") && card==null && (s.has("at") || s.has("error"))
            val message=when {
                retry->fallback+t(" · Retry"," · أعد المحاولة")
                else->fallback
            }
            val v=Bento(c,idx,ar,width,height,dark,s.optString("zone"),appearance=="system",::link)
                .render(card,retry,message,if(privateMode)null else local,s.optJSONObject("options")?.optBoolean("detail")==true)
            manager.updateAppWidget(id,v)
            }
        }
        timing("render_"+(changed?.joinToString("_")?:"host"),start)
    }
    fun kind(c:Context,id:Int):String? {
        val provider=AppWidgetManager.getInstance(c).getAppWidgetInfo(id)?.provider ?: return null
        return types.firstOrNull { provider==ComponentName(c,it) }?.simpleName
    }
    private fun busy(c:Context,state:JSONObject) {
        val ar=style(c).getString("locale",state.optString("locale"))=="ar"
        val label=if(ar)"انتظر اكتمال الحفظ ثم اضغط مجددًا" else "Wait for this save, then tap again"
        android.widget.Toast.makeText(c,label,android.widget.Toast.LENGTH_SHORT).show()
    }
    @Synchronized fun action(c:Context, uri:Uri, accepted:(String)->Unit) {
        val start=System.currentTimeMillis()
        val state=read(c)
        val widget=uri.getQueryParameter("w")?.toIntOrNull() ?: return
        val type=kind(c,widget) ?:run {
            if(APP_NAMESPACE.BuildConfig.DEBUG)android.util.Log.i("RemiWidgetTime","removed_instance=1")
            return
        }
        val token=state.optJSONObject("bindings")?.optString(type) ?:return
        if(uri.scheme!="remi-v4" || uri.host!="widget-open" || uri.getQueryParameter("r")!=token || token.isBlank()){
            if(APP_NAMESPACE.BuildConfig.DEBUG)android.util.Log.i("RemiWidgetTime","stale_binding=1")
            return
        }
        val slot=uri.getQueryParameter("i")?.toIntOrNull() ?: return
        val options=state.optJSONObject("options") ?:return
        if(!options.optBoolean("visible"))return
        val pending=state.optJSONObject("pending")
        if(slot==-2){
            // Dedicated retry intent can never mint a new mutation.
            if(pending!=null){
                if(operation(state,type)==null)return
                if(pending.optString("phase")=="executing"){
                    if(running || start-pending.optLong("attempt",pending.optLong("time")) in 0L..11999L){
                        busy(c,state)
                        if(!running)enqueue(c,true)
                        return
                    }
                    // Keep Android's backoff and the original operation. A foreground
                    // refresh may reconcile through the same guarded JS path.
                    pending.put("phase","ambiguous")
                    if(save(c,state,state.getString("rev")))enqueue(c,true)
                    return
                }
                val deferred=c.getSystemService(JobScheduler::class.java).getPendingJob(JOB)!=null
                pending.put("phase",if(deferred)"ambiguous" else "executing").put("attempt",start)
                if(deferred){
                    val msg=if(style(c).getString("locale",state.optString("locale"))=="ar")"إعادة المحاولة معلّقة. افتح ريمي للتحقق" else "Retry pending. Open Remi to check"
                    android.widget.Toast.makeText(c,msg,android.widget.Toast.LENGTH_LONG).show()
                }
                if(!save(c,state,state.getString("rev")))return
            }
        }else {
            if(slot !in 0..5)return
            if(pending!=null){
                busy(c,state)
                return
            }
            if(!current(state)){render(c,state); enqueue(c);return}
            val row=state.optJSONObject("cards")?.optJSONObject(type)?.optJSONArray("rows")?.optJSONObject(slot)?:return
            val command=row.optString("cmd")
            if(!(type=="Water" && command in listOf("drink","undo") || type=="Shopping" && command=="check" && options.optBoolean("detail"))) return
            val op=JSONObject(row.toString()).put("key",nonce()).put("time",start).put("day",state.getString("day"))
                .put("type",type).put("widget",widget).put("slot",slot).put("phase","executing")
                .put("generation",state.getString("generation")).put("owner",state.getString("owner")).put("home",state.getString("home"))
            op.remove("label")
            op.remove("food")
            op.remove("qty")
            state.remove("failure")
            state.put("pending",op)
            if(!save(c,state,state.getString("rev")))return
        }
        timing("receive",start)
        enqueue(c,true)
        if(!running) accepted(state.getJSONObject("pending").getString("key"))
    }

    // A queued job may be delayed by Android. Never revive superseded,
    // offline, already running or resolved work from a launcher broadcast.
    @Synchronized fun awaitingDispatch(c:Context,key:String):Boolean {
        if(running) return false
        val op=read(c).optJSONObject("pending") ?: return false
        return op.optString("key")==key && op.optString("phase")=="executing"
    }
}

class Action: BroadcastReceiver() {
    override fun onReceive(c:Context,intent:Intent) {
        val uri=intent.data ?: return
        Tiles.action(c,uri) { key ->
            val result=goAsync() ?: return@action
            DispatchGuard(c.applicationContext,key,result).watch()
        }
    }
}
open class RemiProvider: AppWidgetProvider() {
    override fun onUpdate(c:Context,m:AppWidgetManager,ids:IntArray) { Tiles.render(c,ids=ids); Tiles.enqueue(c) }
    override fun onAppWidgetOptionsChanged(c:Context,m:AppWidgetManager,id:Int,opts:Bundle) { Tiles.render(c,ids=intArrayOf(id)) }
    override fun onReceive(c:Context,intent:Intent) {
        super.onReceive(c,intent)
        if(intent.action==Intent.ACTION_LOCALE_CHANGED && this is Water) Tiles.render(c)
        if(this is Water && intent.action in listOf(Intent.ACTION_DATE_CHANGED,Intent.ACTION_TIME_CHANGED,Intent.ACTION_TIMEZONE_CHANGED,Intent.ACTION_BOOT_COMPLETED)){
            Tiles.render(c)
            Tiles.enqueue(c)
        }
    }
}
class Water:RemiProvider()
class Shopping:RemiProvider()
class Kitchen:RemiProvider()
class Meals:RemiProvider()
class Nutrition:RemiProvider()
