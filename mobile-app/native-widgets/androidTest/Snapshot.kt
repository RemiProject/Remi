package com.remi.widgets.test

import android.app.Instrumentation
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import android.widget.FrameLayout
import com.remi.widgets.Bento
import org.json.JSONObject
import java.io.File
import java.util.TimeZone

/**
 * Visual QA: inflates the real RemoteViews with the framework's remote inflater
 * (the same allow-list a launcher host applies) at exact dp sizes and saves PNGs.
 * Sizes include the Samsung S948B 3×2 report (294×218 dp, shown at 0.833).
 */
object Snapshot {
    private val kinds=listOf("water","shopping","kitchen","meals","nutrition")
    val sizes=mapOf("compact" to (164 to 182),"medium" to (248 to 182),"samsung" to (294 to 218),"tall" to (248 to 270),"wide" to (330 to 182),"samsung3x3" to (294 to 340),"wideTall" to (396 to 340),"large" to (420 to 420))

    fun render(ins:Instrumentation,c:Context,out:File,variant:String,kinds:List<String> = Snapshot.kinds,sizes:Collection<String> = Snapshot.sizes.keys):Int {
        out.mkdirs()
        val measurements=File(out,"metrics.tsv")
        measurements.writeText("sample\tview\tpx\twidth\theight\tlines\tclipped\n")
        val link={_:Int,_:Boolean->PendingIntent.getBroadcast(c,0,Intent("qa.noop").setPackage(c.packageName),PendingIntent.FLAG_IMMUTABLE)}
        val zone=TimeZone.getDefault().id
        var count=0
        for(lang in listOf("en","ar"))for(dark in listOf(false,true)){
            val ar=lang=="ar"
            val state=Fixture.state(lang,if(dark)"dark" else "light",variant)
            val cards=state.getJSONObject("cards")
            for(kind in kinds)for(size in sizes){
                val (w,h)=Snapshot.sizes.getValue(size)
                val type=listOf("Water","Shopping","Kitchen","Meals","Nutrition")[Snapshot.kinds.indexOf(kind)]
                val op=state.optJSONObject("pending")?.takeIf{it.optString("type")==type}
                val details=state.getJSONObject("options").getBoolean("detail")
                var bitmap:Bitmap?=null
                ins.runOnMainSync {
                    val views=Bento(c,Snapshot.kinds.indexOf(kind),ar,w,h,dark,zone,false,link).render(cards.getJSONObject(type),false,"",op,details)
                    val d=c.resources.displayMetrics.density
                    val wp=(w*d).toInt(); val hp=(h*d).toInt()
                    val host=FrameLayout(c)
                    // Launchers inflate in a restricted package context; mirror that so the render cannot
                    // show anything (such as @font resources) a real host would drop.
                    val hostContext=c.createPackageContext(c.packageName,Context.CONTEXT_RESTRICTED)
                    val view=views.apply(hostContext,host)
                    if(variant=="full" && kind in listOf("shopping","kitchen","meals")){
                        // A launcher can recycle the same inflated hierarchy across both switches.
                        val visibleTitle=checkNotNull(view.contentDescription).toString()
                        val hiddenCard=Fixture.state(lang,if(dark)"dark" else "light","private")
                            .getJSONObject("cards").getJSONObject(type)
                        val hidden=Bento(c,Snapshot.kinds.indexOf(kind),ar,w,h,dark,zone,false,link)
                            .render(hiddenCard,false,"",null,false)
                        hidden.reapply(hostContext,view)
                        val suffix=if(ar)"التفاصيل مخفية" else "Details hidden"
                        check(view.contentDescription.toString()==visibleTitle+" · "+suffix)
                        views.reapply(hostContext,view)
                        check(view.contentDescription.toString()==visibleTitle)
                    }
                    host.addView(view,FrameLayout.LayoutParams(wp,hp))
                    host.measure(View.MeasureSpec.makeMeasureSpec(wp,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(hp,View.MeasureSpec.EXACTLY))
                    host.layout(0,0,wp,hp)
                    fun measure(child:View) {
                        if(child.visibility!=View.VISIBLE)return
                        if(child is TextView && child.id!=View.NO_ID && child.text.isNotEmpty()){
                            val l=child.layout
                            val clipped=l==null || l.height>child.height+1 || (0 until l.lineCount).any{ l.getEllipsisCount(it)>0 }
                            measurements.appendText(listOf(kind+"_"+size+"_"+lang+"_"+dark,c.resources.getResourceEntryName(child.id),
                                child.textSize,child.width,child.height,child.lineCount,clipped).joinToString("\t")+"\n")
                        }
                        if(child is ViewGroup)for(i in 0 until child.childCount)measure(child.getChildAt(i))
                    }
                    measure(view)
                    bitmap=Bitmap.createBitmap(wp,hp,Bitmap.Config.ARGB_8888).also{ host.draw(Canvas(it)) }
                }
                val name=listOf(variant,kind,size,lang,if(dark)"dark" else "light").joinToString("_")+".png"
                File(out,name).outputStream().use{ bitmap!!.compress(Bitmap.CompressFormat.PNG,100,it) }
                count++
            }
        }
        return count
    }
}
