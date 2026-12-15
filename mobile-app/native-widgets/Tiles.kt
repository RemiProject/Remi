package com.remi.widgets

import APP_NAMESPACE.R
import android.app.*
import android.app.job.*
import android.appwidget.*
import android.content.*
import android.graphics.*
import android.net.Uri
import android.os.Bundle
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.security.KeyStore
import java.text.SimpleDateFormat
import java.util.*
import javax.crypto.*
import javax.crypto.spec.GCMParameterSpec

private const val ALIAS = "remi.launcher.v1"
private fun nonce() = UUID.randomUUID().toString()

// There is a single process, including the JobService. Every commit replaces
// the render nonce, making older intents and outstanding responses inert.
object Tiles {
    private val types = listOf(Water::class.java, Shopping::class.java, Kitchen::class.java, Meals::class.java, Nutrition::class.java)
    private val buttons = intArrayOf(R.id.widget_button0,R.id.widget_button1,R.id.widget_button2,R.id.widget_button3)
    private fun store(c: Context) = c.getSharedPreferences(ALIAS, Context.MODE_PRIVATE)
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
                if (state.optInt("version")==1) return state
            }
        } catch (_: Exception) { store(c).edit().clear().commit() }
        return JSONObject().put("version",1).put("rev","empty").put("generation","none")
    }
    @Synchronized fun save(c: Context, state: JSONObject, expected: String): Boolean {
        if (read(c).optString("rev") != expected) return false
        state.put("rev",nonce())
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE,key())
        val data = cipher.iv + cipher.doFinal(state.toString().toByteArray(Charsets.UTF_8))
        if (!store(c).edit().putString("state",Base64.encodeToString(data,Base64.NO_WRAP)).commit()) return false
        render(c,state)
        return true
    }
    @Synchronized fun clear(c: Context) {
        store(c).edit().clear().commit()
        val blank=read(c).put("generation",nonce())
        try { save(c,blank,"empty") } catch (_: Exception) { render(c,blank) }
    }
    fun enqueue(c: Context) {
        val scheduler=c.getSystemService(JobScheduler::class.java)
        scheduler.schedule(JobInfo.Builder(23031,ComponentName(c,WidgetJob::class.java))
            .setOverrideDeadline(0).build())
    }
    private fun current(s: JSONObject): Boolean {
        val zone = TimeZone.getTimeZone(s.optString("zone","UTC"))
        val day=SimpleDateFormat("yyyy-MM-dd",Locale.US).apply { timeZone=zone }.format(Date())
        return day==s.optString("day") && System.currentTimeMillis()-s.optLong("at") in 0L..3600000L
    }
    @Synchronized fun render(c:Context, s:JSONObject=read(c)) {
        val manager=AppWidgetManager.getInstance(c)
        val ar=s.optString("locale",Locale.getDefault().language)=="ar"
        fun t(en:String,arabic:String)=if(ar) arabic else en
        for((idx,type) in types.withIndex()) for(id in manager.getAppWidgetIds(ComponentName(c,type))) {
            val opts=manager.getAppWidgetOptions(id)
            val width=opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,180)
            val height=opts.getInt(if(c.resources.configuration.orientation==2) AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT else AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,140)
            val pending=s.has("pending")
            val enabled=s.optJSONObject("options")?.optBoolean("visible")==true
            val privateMode=!enabled || idx==4 && s.optJSONObject("options")?.optBoolean("nutrition")!=true
            val card=if(!privateMode && current(s) && !s.has("error")) s.optJSONObject("cards")?.optJSONObject(type.simpleName) else null
            val fallback=when {
                s.optBoolean("noHome")->t("Choose a household","اختر منزلًا")
                !s.has("owner")->t("Sign in to Remi","سجّل الدخول")
                privateMode->t("Hidden","المعلومات مخفية")
                s.optBoolean("offline")->t("Offline","غير متصل")
                s.has("error")->t("Update failed","تعذّر التحديث")
                s.has("at")->t("Out of date","بيانات قديمة")
                else->t("Updating…","جارٍ التحديث…")
            }
            fun link(slot:Int,action:Boolean):PendingIntent {
                val uri=Uri.parse("remi-v4://widget-open?r="+s.getString("rev")+"&w="+id+"&i="+slot)
                val flags=PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                if(action) return PendingIntent.getBroadcast(c,id,Intent(c,Action::class.java).setData(uri),flags)
                return PendingIntent.getActivity(c,id,Intent(Intent.ACTION_VIEW,uri)
                    .setClassName(c.packageName,c.packageName+".MainActivity")
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),flags)
            }
            val dark=when(s.optJSONObject("options")?.optString("appearance")){
                "light"->false
                "dark"->true
                else->c.resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK == android.content.res.Configuration.UI_MODE_NIGHT_YES
            }
            val retry=!privateMode && s.has("owner") && card==null && (s.has("at") || s.has("error"))
            val operation=when(s.optJSONObject("pending")?.optString("cmd")){
                "drink"->t("Water log pending","تسجيل الماء معلّق")
                "undo"->t("Undo pending","التراجع معلّق")
                else->t("List update pending","تعديل القائمة معلّق")
            }
            val message=when {
                privateMode && s.has("owner")->t("Private · Settings","خاص · الإعدادات")
                pending->(if(s.optBoolean("offline")) t("Offline · ","غير متصل · ") else "")+operation+t(" · Retry"," · أعد المحاولة")
                retry->fallback+t(" · Retry"," · أعد المحاولة")
                else->fallback
            }
            val v=Bento(c,idx,ar,width,height,dark,s.optString("zone"),::link)
                .render(card,pending && !privateMode || retry,message)
            manager.updateAppWidget(id,v)
        }
    }
    fun kind(c:Context,id:Int):String? {
        val provider=AppWidgetManager.getInstance(c).getAppWidgetInfo(id)?.provider ?: return null
        return types.firstOrNull { provider==ComponentName(c,it) }?.simpleName
    }
    @Synchronized fun action(c:Context, uri:Uri) {
        val state=read(c)
        if (uri.scheme!="remi-v4" || uri.host!="widget-open" || uri.getQueryParameter("r")!=state.optString("rev")) return
        val type=kind(c,uri.getQueryParameter("w")?.toIntOrNull() ?: return) ?: return
        val slot=uri.getQueryParameter("i")?.toIntOrNull() ?: return
        if(slot !in 0..5 || state.optJSONObject("options")?.optBoolean("visible")!=true) return
        val row=state.optJSONObject("cards")?.optJSONObject(type)?.optJSONArray("rows")?.optJSONObject(slot)
        if(!state.has("pending") && !state.has("error") && current(state) && row!=null) {
            val command=row.optString("cmd")
            if(!(type=="Water" && command in listOf("drink","undo") || type=="Shopping" && command=="check")) return
            val op=JSONObject(row.toString()).put("key",nonce()).put("time",System.currentTimeMillis()).put("day",state.getString("day"))
            op.remove("label")
            state.put("pending",op)
            if(!save(c,state,state.getString("rev"))) return
        }
        enqueue(c)
    }
}

class Action: BroadcastReceiver() {
    override fun onReceive(c:Context,intent:Intent) { intent.data?.let { Tiles.action(c,it) } }
}
open class RemiProvider: AppWidgetProvider() {
    override fun onUpdate(c:Context,m:AppWidgetManager,ids:IntArray) { Tiles.render(c); Tiles.enqueue(c) }
    override fun onAppWidgetOptionsChanged(c:Context,m:AppWidgetManager,id:Int,opts:Bundle) { Tiles.render(c) }
    override fun onReceive(c:Context,intent:Intent) {
        super.onReceive(c,intent)
        if(intent.action in listOf(Intent.ACTION_DATE_CHANGED,Intent.ACTION_TIME_CHANGED,Intent.ACTION_TIMEZONE_CHANGED,Intent.ACTION_LOCALE_CHANGED,Intent.ACTION_BOOT_COMPLETED)){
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
