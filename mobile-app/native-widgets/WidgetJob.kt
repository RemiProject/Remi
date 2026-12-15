package com.remi.widgets

import android.app.job.*
import com.facebook.react.*
import com.facebook.react.bridge.*
import com.facebook.react.jstasks.*
import com.facebook.react.uimanager.ViewManager
import java.util.UUID
import org.json.JSONObject

class RemiWidgetPackage:ReactPackage {
    override fun createNativeModules(context:ReactApplicationContext):List<NativeModule> = listOf(WidgetModule(context))
    override fun createViewManagers(context:ReactApplicationContext):List<ViewManager<*,*>> = emptyList()
}
class WidgetModule(private val c:ReactApplicationContext):ReactContextBaseJavaModule(c) {
    override fun getName()="RemiTiles"
    @ReactMethod(isBlockingSynchronousMethod=true) fun pin(name:String):Boolean {
        if(android.os.Build.VERSION.SDK_INT<26) return false
        val type=listOf(Water::class.java,Shopping::class.java,Kitchen::class.java,Meals::class.java,Nutrition::class.java).firstOrNull { it.simpleName==name } ?: return false
        val mgr=android.appwidget.AppWidgetManager.getInstance(c)
        return mgr.isRequestPinAppWidgetSupported && mgr.requestPinAppWidget(android.content.ComponentName(c,type),null,null)
    }
    @ReactMethod fun duration(stage:String,ms:Double){
        if(APP_NAMESPACE.BuildConfig.DEBUG && stage in listOf("auth","preflight","mutation","refresh"))
            android.util.Log.i("RemiWidgetTime",stage+"="+ms.toLong())
    }
    @ReactMethod(isBlockingSynchronousMethod=true) fun read():String=Tiles.read(c).toString()
    @ReactMethod(isBlockingSynchronousMethod=true) fun save(value:String,expected:String):Boolean=Tiles.save(c,JSONObject(value),expected)
    @ReactMethod(isBlockingSynchronousMethod=true) fun clear():Boolean { Tiles.clear(c); return true }
    @ReactMethod(isBlockingSynchronousMethod=true) fun kind(id:Int):String?=Tiles.kind(c,id)
    @ReactMethod(isBlockingSynchronousMethod=true) fun generation():String=UUID.randomUUID().toString()
}

// A finite Android job hosts a headless task in the same React runtime as the
// foreground application. It never reads or duplicates session credentials.
class WidgetJob:JobService(), HeadlessJsTaskEventListener {
    private var active:JobParameters?=null
    private var began=0L
    private var cold=false
    private var taskId=-1
    private var tasks:HeadlessJsTaskContext?=null
    private fun runTask(ctx:ReactContext,job:JobParameters) {
        if(active!==job) return
        Tiles.timing(if(cold)"runtime_cold" else "runtime_warm",began)
        val t=HeadlessJsTaskContext.getInstance(ctx)
        tasks=t
        t.addTaskEventListener(this)
        taskId=t.startTask(HeadlessJsTaskConfig("RemiWidget",Arguments.createMap(),45000,true))
    }
    override fun onStartJob(params:JobParameters):Boolean {
        began=System.currentTimeMillis()
        Tiles.started(this,params)
        active=params
        val host=(application as ReactApplication).reactHost ?:run { Tiles.finished(this,true); active=null;return false }
        val ctx=host.currentReactContext
        cold=ctx==null
        if(ctx!=null) runTask(ctx,params) else {
            host.addReactInstanceEventListener(object:ReactInstanceEventListener{
                override fun onReactContextInitialized(context:ReactContext) {
                    host.removeReactInstanceEventListener(this)
                    android.os.Handler(mainLooper).post { runTask(context,params) }
                }
            })
            host.start()
        }
        return true
    }
    override fun onStopJob(params:JobParameters):Boolean {
        if(active?.jobId!=params.jobId)return false
        if(APP_NAMESPACE.BuildConfig.DEBUG && android.os.Build.VERSION.SDK_INT>=31)
            android.util.Log.i("RemiWidgetTime","stop_reason="+params.stopReason)
        tasks?.removeTaskEventListener(this)
        active=null
        Tiles.finished(this,true)
        return Tiles.read(this).has("pending")
    }
    override fun onHeadlessJsTaskStart(taskId:Int) {}
    override fun onHeadlessJsTaskFinish(taskId:Int) {
        if(taskId==this.taskId) {
            tasks?.removeTaskEventListener(this)
            Tiles.finished(this,false)
            active?.let { jobFinished(it,false) }
            active=null
        }
    }
}
