package com.remi.widgets.test

import android.app.Activity
import android.app.Instrumentation
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.net.Uri
import android.os.Bundle
import android.os.SystemClock
import com.remi.widgets.Action
import com.remi.widgets.Tiles
import com.remi.widgets.Water
import java.io.File

/**
 * Separate, same-signed androidTest APK. Never part of the app manifest.
 * A matching immutable system PendingIntent must already exist for the
 * installed launcher instance before a capture is accepted.
 */
class WidgetReplay : Instrumentation() {
    private var mode=""
    private var instance=0
    override fun onCreate(args:Bundle?) {
        super.onCreate(args)
        mode=args?.getString("mode").orEmpty()
        instance=args?.getString("instance")?.toIntOrNull()?:0
        start()
    }
    override fun onStart() {
        val c=targetContext
        val out=Bundle()
        try {
            check(c.packageName=="com.remi.cookbook.v4.phasezero")
            check(c.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0)
            val saved=File(c.noBackupFilesDir,"qa-widget-replay")
            val before=Tiles.read(c)
            fun await(seconds:Int,predicate:()->Boolean){
                val end=SystemClock.elapsedRealtime()+seconds*1000L
                while(!predicate()){
                    check(SystemClock.elapsedRealtime()<end)
                    SystemClock.sleep(60)
                }
            }
            when(mode){
                "capture","twice"->{
                    val ids=AppWidgetManager.getInstance(c).getAppWidgetIds(ComponentName(c,Water::class.java))
                    val id=ids[instance]
                    check(before.getJSONObject("options").getBoolean("visible") && !before.has("pending"))
                    val token=before.getJSONObject("bindings").getString("Water")
                    val intent=Intent(c,Action::class.java).setData(Uri.parse("remi-v4://widget-open?r="+token+"&w="+id+"&i=0"))
                    val existing=checkNotNull(PendingIntent.getBroadcast(c,id,intent,PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE))
                    // The launcher action has no extras. Keep its exact component and URI
                    // privately for replay after Android drops the old PendingIntent.
                    saved.writeText(intent.toUri(Intent.URI_INTENT_SCHEME))
                    if(mode=="twice"){
                        existing.send()
                        await(4){Tiles.read(c).has("pending")}
                        val key=Tiles.read(c).getJSONObject("pending").getString("key")
                        existing.send()
                        SystemClock.sleep(180)
                        val active=Tiles.read(c).optJSONObject("pending")
                        check(active==null || active.getString("key")==key)
                        await(30){
                            val op=Tiles.read(c).optJSONObject("pending")
                            op==null || op.optString("phase")!="executing"
                        }
                        out.putString("operation",Tiles.read(c).optJSONObject("pending")?.optString("phase")?:Tiles.read(c).optString("result"))
                    }
                }
                "replay"->{
                    val intent=Intent.parseUri(saved.readText(),Intent.URI_INTENT_SCHEME)
                    check(intent.component==ComponentName(c,Action::class.java) && intent.data?.host=="widget-open")
                    check(intent.data?.getQueryParameter("r")!=before.optJSONObject("bindings")?.optString("Water") ||
                        Tiles.kind(c,intent.data!!.getQueryParameter("w")!!.toInt())==null)
                    val oldKey=before.optJSONObject("pending")?.optString("key")
                    c.sendBroadcast(intent)
                    SystemClock.sleep(1200)
                    val after=Tiles.read(c)
                    check(after.optJSONObject("pending")?.optString("key")==oldKey)
                    check(after.optString("undo")==before.optString("undo"))
                }
                "clear"->check(!saved.exists() || saved.delete())
                else->error("unknown test mode")
            }
            out.putString("probe",mode)
            finish(Activity.RESULT_OK,out)
        }catch(e:Exception){
            out.putString("failure",e.javaClass.simpleName)
            finish(Activity.RESULT_CANCELED,out)
        }
    }
}
