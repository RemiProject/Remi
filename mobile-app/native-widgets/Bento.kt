package com.remi.widgets

import APP_NAMESPACE.R
import android.app.PendingIntent
import android.content.Context
import android.graphics.*
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import org.json.JSONArray
import java.text.NumberFormat
import java.util.*
import kotlin.math.roundToInt

internal class Bento(
    private val c:Context, private val kind:Int, private val ar:Boolean,
    private val width:Int, private val height:Int, private val dark:Boolean,
    private val zone:String, private val system:Boolean, private val link:(Int,Boolean)->PendingIntent
) {
    // The dial gets 1/1.53 of the width left after the outer insets.
    private val scale=c.resources.configuration.fontScale
    private val dialWidth=(width-32)/1.53
    private val compact=when(kind){
        0 -> dialWidth < 52 + 84 * scale.coerceAtLeast(1f)
        4 -> width < 245 || scale>1.25 && width<300
        else -> width < 224 || scale>1.25 && width<300
    }
    private val locale=if(ar) Locale.forLanguageTag("ar-EG") else Locale.US
    private fun t(en:String,arabic:String)=if(ar) arabic else en
    private fun n(v:Number)=NumberFormat.getInstance(locale).apply { isGroupingUsed=false }.format(v)
    private val title=listOf(t("Hydration","شرب الماء"),t("Shopping","التسوق"),t("Kitchen","المطبخ"),t("Today’s meals","وجبات اليوم"),t("Nutrition","التغذية"))[kind]
    private lateinit var v:RemoteViews
    private fun show(id:Int,visible:Boolean) { v.setViewVisibility(id,if(visible) View.VISIBLE else View.GONE) }
    private fun text(id:Int,value:String,size:Int=0) {
        v.setTextViewText(id,value)
        if(size>0) v.setTextViewTextSize(id,TypedValue.COMPLEX_UNIT_SP,size.toFloat())
    }
    private fun bind(id:Int,slot:Int,action:Boolean=false,label:String?=null) {
        v.setOnClickPendingIntent(id,link(slot,action))
        if(label!=null) v.setContentDescription(id,label)
    }
    private fun resource(type:String,name:String)=c.resources.getIdentifier(name,type,c.packageName)
    private fun id(key:String)=resource("id","widget_"+key)
    private val suffix=if(dark)"_dark" else ""
    private fun color(key:String)=c.getColor(resource("color","sig_"+key+suffix))
    private fun icon(key:String)=resource("drawable","sig_"+key+"_icon"+suffix)
    private val short=height<186 || c.resources.configuration.fontScale>1.15
    private val key=listOf("water","shopping","kitchen","meals","nutrition")[kind]
    private fun layout(name:String)=RemoteViews(c.packageName,resource("layout",name+if(system)"_system" else suffix)).also {
        it.setInt(R.id.widget_root,"setLayoutDirection",if(ar) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR)
    }

    fun render(card:JSONObject?,retry:Boolean,message:String,op:JSONObject?,details:Boolean):RemoteViews {
        val rows=card?.optJSONArray("rows")?:JSONArray()
        val empty=card!=null && when(kind){
            1->!card.has("total") && rows.length()==0
            2->(0..1).all { rows.optJSONObject(it)?.optInt("count")==0 }
            3->rows.optJSONObject(0)?.optString("route")!="meal"
            4->!card.has("metrics")
            else->false
        }
        if(card==null || empty && kind!=2){
            v=layout("idle_"+key)
            text(R.id.widget_name,title)
            text(R.id.widget_value,if(empty && !retry)card!!.optString("value") else message)
            bind(R.id.widget_top,if(retry)-2 else -1,retry)
            return v
        }
        v=layout(if(!compact)"bento_"+key else if(kind==0)"bento_compact" else "bento_"+key+"_small")
        text(R.id.widget_name,title,if(compact)14 else 16)
        show(R.id.widget_icon,!compact || width>=184)
        bind(R.id.widget_root,-1)
        if(ar && kind>=3)v.setImageViewResource(id("arrow"),icon("back"))
        if(kind==1 || kind==2) {
            val slot=(0 until rows.length()).firstOrNull {rows.getJSONObject(it).has("route") && rows.getJSONObject(it).optString("route") in listOf("addItem","add","shopping","settings")}
            show(R.id.widget_add,slot!=null)
            if(slot!=null)bind(R.id.widget_add,slot,false,rows.getJSONObject(slot).getString("label"))
        }
        if(!details && kind in 1..3){
            val privateLabel=t("Details hidden","التفاصيل مخفية")
            text(R.id.widget_name,title+" · "+privateLabel,if(compact)12 else 14)
            v.setContentDescription(R.id.widget_top,title+" · "+privateLabel)
        }
        when(kind){
            0->water(card,rows)
            1->shopping(card,rows)
            2->kitchen(rows,empty)
            3->meals(rows)
            4->nutrition(card)
        }
        if(op!=null)annotate(op,rows)
        return v
    }

    // A pending write never chooses a different layout. Retain all confirmed numbers.
    private fun annotate(op:JSONObject,rows:JSONArray) {
        val phase=op.optString("phase","ambiguous")
        val retry=phase in listOf("waiting","ambiguous","retryable")
        val label=when(phase) {
            "executing"->t("Pending","قيد الانتظار")
            "waiting"->t("Offline · Retry","أعد المحاولة")
            "terminal"->t("Not saved","لم يُحفظ")
            else->t("Retry","أعد المحاولة")
        }
        val description=when(phase){
            "executing"->t("Pending. Tap to check or retry","قيد الانتظار. اضغط للتحقق أو إعادة المحاولة")
            "waiting"->t("Waiting for connection · Retry","في انتظار الاتصال · أعد المحاولة")
            "retryable","ambiguous"->t("Couldn’t confirm · Retry","تعذّر التأكيد · أعد المحاولة")
            else->label
        }
        if(kind==0){
            val undo=op.optString("cmd")=="undo"
            text(R.id.widget_amount,if(phase=="executing")t("Pending · Retry","انتظار · إعادة") else label,if(width<185 || scale>1.2)10 else 12)
            bind(R.id.widget_drink,if(phase=="terminal")-1 else -2,phase!="terminal",description)
            if(undo)bind(R.id.widget_undo,if(retry || phase=="executing")-2 else -1,phase!="terminal",description)
        }else if(kind==1){
            val slots=(0 until rows.length()).filter{rows.getJSONObject(it).has("cmd")}
            val i=slots.indexOfFirst{rows.getJSONObject(it).optString("id")==op.optString("id")}
            if(i !in 0..3)return
            val sub=id("sub"+i)
            show(sub,true)
            text(sub,label,11)
            bind(id("line"+i),if(phase=="terminal")-1 else -2,phase!="terminal",description)
        }
    }

    private fun water(card:JSONObject,rows:JSONArray){
        val total=card.optInt("total")
        val goal=card.optInt("goal")
        val amount=rows.getJSONObject(0).getInt("amount")
        val ml=t("ml","مل")
        val liter=t("L","لتر")
        fun litres(a:Int)=a>=1000 && a%10==0
        fun number(a:Int)=if(litres(a)) n(a/1000.0) else n(a)
        fun unit(a:Int)=if(litres(a))liter else ml
        val value=number(total)
        text(R.id.widget_metric,value,if(short || compact || value.length>4)28 else 37)
        text(R.id.widget_unit,unit(total))
        text(R.id.widget_goal,if(goal>0)t("of ","من ")+number(goal)+" "+unit(goal) else t("Set a goal","حدّد هدفًا"))
        show(R.id.widget_goal,!short || goal<=0)
        show(R.id.widget_gap,!short)
        show(R.id.widget_progress,goal>0)
        val progress=if(goal>0) total.toDouble()/goal else -1.0
        if(goal>0){
            text(R.id.widget_ratio,n((progress*100).roundToInt())+t("%","٪"))
            v.setImageViewBitmap(R.id.widget_bar,Ink.bar(progress,ar))
        }
        if(!compact){
            v.setImageViewBitmap(R.id.widget_glass,Ink.glass(progress))
        }
        show(R.id.widget_undo,rows.length()>1)
        if(rows.length()>1)bind(R.id.widget_undo,1,true,rows.getJSONObject(1).getString("label"))
        val label="+"+n(amount)+" "+ml
        text(R.id.widget_amount,label,if(compact && (width<188 || scale>1.25))11 else 14)
        bind(R.id.widget_drink,0,true,t("Add ","أضف ")+n(amount)+" "+ml)
    }

    private fun shopping(card:JSONObject,rows:JSONArray){
        val slots=(0 until rows.length()).filter {rows.getJSONObject(it).has("cmd")}
        val count=card.optInt("total")
        val available=height-20-48-(36*scale).roundToInt()
        val rowHeight=maxOf(48,(38*scale).roundToInt())
        val limit=((available-if(slots.size*rowHeight>available) (16*scale).roundToInt() else 0)/rowHeight).coerceIn(1,4)
        text(R.id.widget_metric,if(card.has("total"))n(count) else "",if(short)24 else 31)
        val remaining=if(count==0)t("left · All done","متبقية · تم التسوق") else t("left to buy","متبقية")
        text(R.id.widget_left,if(card.has("total"))remaining else card.optString("value"),if(compact)11 else 13)
        if(slots.isEmpty()) {
            show(R.id.widget_rows,false)
            v.setViewPadding(R.id.widget_total,0,((height-110).coerceAtLeast(0)*c.resources.displayMetrics.density/2).toInt(),0,0)
        }
        val hidden=count-slots.take(limit).count{rows.getJSONObject(it).optString("status")=="PURCHASED"}
        show(R.id.widget_more,hidden>0 && slots.isNotEmpty())
        text(R.id.widget_more,"+"+n(hidden)+t(" more"," إضافية"))
        for(i in 0..3){
            val line=id("line"+i)
            show(line,i<slots.size && i<limit)
            if(i>=slots.size || i>=limit) continue
            val slot=slots[i]
            val row=rows.getJSONObject(slot)
            val done=row.optString("status")=="NEEDED"
            val label=id("label"+i)
            text(label,row.optString("food"),if(compact)13 else 14)
            v.setInt(label,"setPaintFlags",Paint.ANTI_ALIAS_FLAG or if(done) Paint.STRIKE_THRU_TEXT_FLAG else 0)
            // System layouts are re-inflated by the launcher on a theme change.
            // A literal RemoteViews color would override the new XML palette.
            if(!system) v.setTextColor(label,color(if(done)"subtle" else "text"))
            text(id("sub"+i),row.optString("qty"))
            show(id("sub"+i),width>=205 && row.optString("qty").length<=12)
            show(id("mark"+i),!done)
            show(id("tick"+i),done)
            val action=if(done)t("Uncheck ","إلغاء تحديد ") else t("Check ","تحديد ")
            bind(line,slot,true,action+row.optString("food")+" "+row.optString("qty"))
        }
    }

    private fun kitchen(rows:JSONArray,empty:Boolean){
        show(id("divider"),!empty)
        for(i in 0..1){
            val row=rows.getJSONObject(i)
            val count=row.optInt("count")
            show(id("line"+i),!empty || i==0)
            text(id("count"+i),n(count),if(compact || short)25 else if(ar)30 else 36)
            show(id("count"+i),!empty)
            val label=if(empty)t("No items to review","لا أصناف للمراجعة") else if(i==0)t("Expiry","الصلاحية") else t("Low stock","مخزون قليل")
            text(id("label"+i),label,if(compact || ar)13 else 14)
            val info=row.optString("summary")
            val source=info.split(" · ").getOrNull(1).orEmpty()
            val sub=if(i==0 && count>0)listOf(source,row.optString("food")).filter{it.isNotEmpty()}.joinToString(if(compact)" · " else "\n") else info
            text(id("sub"+i),sub,if(compact || ar)11 else 12)
            show(id("sub"+i),!empty && (!compact || !short && sub.isNotBlank()))
            if(!compact){
                val glyph=!short && (!ar || height>=248)
                show(id("mark"+i),glyph)
                show(id("gap"+i),glyph)
            }
            bind(id("line"+i),i,false,if(empty)label else row.getString("label")+" "+info)
        }
    }

    private fun meals(rows:JSONArray){
        val hour=Calendar.getInstance(TimeZone.getTimeZone(zone)).get(Calendar.HOUR_OF_DAY)
        val periods=mapOf("BREAKFAST" to 10,"LUNCH" to 15,"SNACK" to 17,"DINNER" to 23)
        val slots=(0 until rows.length()).toList()
        fun end(slot:Int)=periods[rows.getJSONObject(slot).optString("period")]?:23
        val focus=slots.filter{end(it)>=hour}.minByOrNull{end(it)}?:slots.last()
        val limit=if(compact)1 else ((height-50)/(if(short)57 else 51)).coerceIn(1,5)
        val first=if(compact)focus else (focus-limit+1).coerceAtLeast(0)
        val catalog=c.assets.open("remi_catalog.json").bufferedReader().use { JSONObject(it.readText()) }
        for(i in 0 until if(compact)1 else 5){
            if(ar && !compact)v.setImageViewResource(id("chev"+i),icon("back"))
            val tile=id("tile"+i)
            val slot=first+i
            show(tile,slot<rows.length() && i<limit)
            if(slot>=rows.length() || i>=limit) continue
            val row=rows.getJSONObject(slot)
            val photo=id("photo"+i)
            val file=catalog.optString(row.optString("recipe").lowercase(Locale.ROOT))
            val res=if(file.isBlank())0 else resource("drawable","assets_food_recipes_"+file.substringBefore(".").replace("-",""))
            if(res==0)v.setImageViewResource(photo,icon("meals"))
            else v.setImageViewBitmap(photo,Ink.dish(c,res,compact))
            text(id("period"+i),row.getString("label").substringBefore(" · "),if(row.has("recipe"))11 else 14)
            text(id("recipe"+i),row.optString("title",row.optString("recipe")),if(compact)13 else 14)
            show(id("recipe"+i),row.has("recipe"))
            bind(tile,slot,false,row.getString("label"))
        }
    }

    private fun nutrition(card:JSONObject){
        val metrics=card.getJSONArray("metrics")
        val rings=card.optJSONArray("rings")
        val names=listOf(t("Energy","الطاقة"),t("Protein","البروتين"),t("Fibre","الألياف"))
        val tones=listOf("energy","protein","fibre")
        for(i in 0..2){
            val p=rings?.optDouble(i,-1.0)?:-1.0
            val metric=metrics.getString(i).substringBefore("/")
            val unit=if(i==0)t("kcal","سعرة") else t("g","جم")
            val pct=if(p>=0)n((p*100).roundToInt())+t("%","٪") else metric+" "+unit
            text(id("pct"+i),pct,if(compact || pct.length>4)14 else 18)
            text(id("metric"+i),names[i],if(short || compact)12 else 13)
            text(id("sub"+i),if(p>=0)metric+" "+unit else t("No goal","بلا هدف"))
            if(!compact) {
                if(p>=0)v.setImageViewBitmap(id("ring"+i),Ink.arc(p,color(tones[i]),color("track")))
                else v.setImageViewResource(id("ring"+i),0)
            }
            v.setContentDescription(id("tile"+i),names[i]+" "+metrics.getString(i)+" "+unit)
        }
    }
}
