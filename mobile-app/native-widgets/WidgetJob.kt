package com.remi.widgets

import android.app.job.*
import com.facebook.react.*
import com.facebook.react.bridge.*
import com.facebook.react.jstasks.*
import com.facebook.react.uimanager.ViewManager
import java.util.UUID
import org.json.JSONObject

class RemiWidgetPackage:ReactPackage {
    override fun createNativeModules(context:ReactApplicationContext):List<NativeModule> = listOf(WidgetModule(context),HealthModule(context))
    override fun createViewManagers(context:ReactApplicationContext):List<ViewManager<*,*>> = emptyList()
}
class WidgetModule(private val c:ReactApplicationContext):ReactContextBaseJavaModule(c) {
    override fun getName()="RemiTiles"
    @ReactMethod(isBlockingSynchronousMethod=true) fun pin(name:String):Boolean {
        if(android.os.Build.VERSION.SDK_INT<26) return false
        val type=listOf(Water::class.java,Shopping::class.java,Kitchen::class.java,Meals::class.java,Nutrition::class.java,ActivityTile::class.java).firstOrNull { it.simpleName==name } ?: return false
        val mgr=android.appwidget.AppWidgetManager.getInstance(c)
        return mgr.isRequestPinAppWidgetSupported && mgr.requestPinAppWidget(android.content.ComponentName(c,type),null,null)
    }
    @ReactMethod(isBlockingSynchronousMethod=true) fun reset(reason:String):Boolean { Tiles.clear(c,reason);return true }
    @ReactMethod fun present(language:String,theme:String,signedIn:Boolean)=Tiles.present(c,language,theme,signedIn)
    @ReactMethod(isBlockingSynchronousMethod=true) fun appearance(value:String):Boolean { Tiles.appearance(c,value);return true }
    @ReactMethod fun duration(stage:String,ms:Double){
        if(APP_NAMESPACE.BuildConfig.DEBUG && stage in listOf("auth","preflight","mutation","refresh","js_start","identity_network","projection"))
            android.util.Log.i("RemiWidgetTime",stage+"="+ms.toLong())
    }
    @ReactMethod(isBlockingSynchronousMethod=true) fun read():String=Tiles.read(c).toString()
    @ReactMethod(isBlockingSynchronousMethod=true) fun save(value:String,expected:String):Boolean=Tiles.save(c,JSONObject(value),expected)
    @ReactMethod(isBlockingSynchronousMethod=true) fun clear():Boolean { Tiles.clear(c); return true }
    @ReactMethod(isBlockingSynchronousMethod=true) fun kind(id:Int):String? {
        val provider=android.appwidget.AppWidgetManager.getInstance(c).getAppWidgetInfo(id)?.provider
        return if(provider==android.content.ComponentName(c,ActivityTile::class.java)) "ActivityTile" else Tiles.kind(c,id)
    }
    @ReactMethod(isBlockingSynchronousMethod=true) fun generation():String=UUID.randomUUID().toString()
}

// A finite Android job hosts a headless task in the same React runtime as the
// foreground application. It never reads or duplicates session credentials.
class WidgetJob:JobService(), HeadlessJsTaskEventListener {
    private var active:JobParameters?=null
    private val main=android.os.Handler(android.os.Looper.getMainLooper())
    private var waitingHost:ReactHost?=null
    private var listener:ReactInstanceEventListener?=null
    private fun detach(){
        listener?.let { waitingHost?.removeReactInstanceEventListener(it) }
        listener=null
        waitingHost=null
        main.removeCallbacks(startTimeout)
    }
    // Bound context initialization too. The headless timeout only starts after this step.
    private val startTimeout=Runnable {
        val job=active ?:return@Runnable
        detach()
        active=null
        Tiles.finished(this,true)
        jobFinished(job,false)
    }
    private var began=0L
    private var cold=false
    private var taskId=-1
    private var tasks:HeadlessJsTaskContext?=null
    private fun runTask(ctx:ReactContext,job:JobParameters) {
        if(active!==job) return
        detach()
        Tiles.timing(if(cold)"runtime_cold" else "runtime_warm",began)
        val t=HeadlessJsTaskContext.getInstance(ctx)
        tasks=t
        t.addTaskEventListener(this)
        val input=Arguments.createMap().apply{putDouble("dispatched",System.currentTimeMillis().toDouble())}
        taskId=t.startTask(HeadlessJsTaskConfig("RemiWidget",input,45000,true))
    }
    override fun onStartJob(params:JobParameters):Boolean {
        began=System.currentTimeMillis()
        Tiles.started(this,params)
        active=params
        val host=(application as ReactApplication).reactHost ?:run { Tiles.finished(this,true); active=null;return false }
        val ctx=host.currentReactContext
        cold=ctx==null
        if(ctx!=null) runTask(ctx,params) else {
            waitingHost=host
            listener=object:ReactInstanceEventListener{
                override fun onReactContextInitialized(context:ReactContext) {
                    main.post { runTask(context,params) }
                }
            }
            host.addReactInstanceEventListener(listener!!)
            main.postDelayed(startTimeout,30000)
            host.start()
        }
        return true
    }
    override fun onStopJob(params:JobParameters):Boolean {
        if(active?.jobId!=params.jobId)return false
        if(APP_NAMESPACE.BuildConfig.DEBUG && android.os.Build.VERSION.SDK_INT>=31)
            android.util.Log.i("RemiWidgetTime","stop_reason="+params.stopReason)
        detach()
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

// Bound the user-initiated broadcast independently of JobScheduler. Keep
// the durable job for process death. Both paths use the same JS single-flight
// queue, encrypted pending key and guarded mutation, never a second tap.
internal class DispatchGuard(
    private val app:android.content.Context,
    private val key:String,
    private val result:android.content.BroadcastReceiver.PendingResult
):HeadlessJsTaskEventListener {
    private val main=android.os.Handler(android.os.Looper.getMainLooper())
    private var host:ReactHost?=null
    private var listener:ReactInstanceEventListener?=null
    private var tasks:HeadlessJsTaskContext?=null
    private var id=-1
    private var done=false

    fun watch(){
        main.postDelayed({ finish() }, 8000)
        main.postDelayed({
            if(!done) try { checkDispatch() } catch (_:RuntimeException) { finish() }
        }, 1200)
    }
    private fun checkDispatch(){
        if(!Tiles.awaitingDispatch(app,key)) return finish()
        val h=(app as ReactApplication).reactHost ?: return finish()
        host=h
        val ready=object:ReactInstanceEventListener{
            override fun onReactContextInitialized(context:ReactContext) {
                main.post { dispatch(context) }
            }
        }
        listener=ready
        h.addReactInstanceEventListener(ready)
        val ctx=h.currentReactContext
        if(ctx!=null) dispatch(ctx) else h.start()
    }
    private fun dispatch(ctx:ReactContext){
        if(done || id!=-1) return
        try {
            if(!Tiles.awaitingDispatch(app,key)) return finish()
            val t=HeadlessJsTaskContext.getInstance(ctx)
            tasks=t
            t.addTaskEventListener(this)
            if(APP_NAMESPACE.BuildConfig.DEBUG)android.util.Log.i("RemiWidgetTime","dispatch_guard=1")
            val data=Arguments.createMap().apply{putDouble("dispatched",System.currentTimeMillis().toDouble())}
            id=t.startTask(HeadlessJsTaskConfig("RemiWidget",data,45000,true))
        } catch (_:RuntimeException){ finish() }
    }
    private fun finish(){
        if(done)return
        done=true
        main.removeCallbacksAndMessages(null)
        listener?.let {host?.removeReactInstanceEventListener(it)}
        tasks?.removeTaskEventListener(this)
        result.finish()
    }
    override fun onHeadlessJsTaskStart(taskId:Int) {}
    override fun onHeadlessJsTaskFinish(taskId:Int) { if(taskId==id) finish() }
}
