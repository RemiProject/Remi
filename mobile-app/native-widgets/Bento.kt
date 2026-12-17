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

// REMI SIGNATURE · Signature Modern. Layouts come from plugins/widget-layouts.js;
// this class only binds confirmed data, sizes type to the host and draws small graphics.
internal class Bento(
    private val c:Context, private val kind:Int, private val ar:Boolean,
    private val width:Int, private val height:Int, private val dark:Boolean,
    private val zone:String, private val system:Boolean, private val link:(Int,Boolean)->PendingIntent
) {
    private val scale=c.resources.configuration.fontScale
    private val compact=width < 224 || scale>1.25f && height<250
    // Select by available dp, independently of launcher cell labels.
    private val tall=!compact && height>=250
    private val split=tall && kind==0 && width>=370 && height>=285 && scale<=1.2f
    private val spacious=tall && height>=310 && width>=270 && scale<=1.15f
    private val sized=android.os.Build.VERSION.SDK_INT>=31
    // Some hosts (One UI) report a larger layout area and scale the whole view down.
    // Type grows with the reported height so the physical result matches the reference.
    private val k=(height/182f).coerceIn(1f,1.2f)
    private val density=c.resources.displayMetrics.density
    private val locale=if(ar) Locale.forLanguageTag("ar-EG") else Locale.US
    private fun t(en:String,arabic:String)=if(ar) arabic else en
    private fun n(v:Number)=NumberFormat.getInstance(locale).apply { isGroupingUsed=false }.format(v)
    private val title=listOf(t("Hydration","الماء"),t("Shopping","التسوق"),t("Kitchen","المطبخ"),t("Today’s meals","وجبات اليوم"),t("Nutrition","التغذية"))[kind]
    private lateinit var v:RemoteViews
    private fun show(id:Int,visible:Boolean) { v.setViewVisibility(id,if(visible) View.VISIBLE else View.GONE) }
    private fun text(id:Int,value:String,size:Float=0f) {
        v.setTextViewText(id,value)
        if(size>0) v.setTextViewTextSize(id,TypedValue.COMPLEX_UNIT_SP,size)
    }
    private fun bind(id:Int,slot:Int,action:Boolean=false,label:String?=null) {
        v.setOnClickPendingIntent(id,link(slot,action))
        if(label!=null) v.setContentDescription(id,label)
    }
    private fun resource(type:String,name:String)=c.resources.getIdentifier(name,type,c.packageName)
    private fun id(key:String)=resource("id","widget_"+key)
    private val suffix=if(dark)"_dark" else ""
    private fun color(key:String)=c.getColor(resource("color","sig_"+key+suffix))
    private fun drawable(key:String)=resource("drawable","sig_"+key+suffix)
    private val key=listOf("water","shopping","kitchen","meals","nutrition")[kind]
    private fun layout(name:String)=RemoteViews(c.packageName,resource("layout",name+(if(ar)"_ar" else "")+if(system)"_system" else suffix)).also {
        it.setInt(R.id.widget_root,"setLayoutDirection",if(ar) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR)
    }
    // A JSON null must never surface as the text "null".
    private fun JSONObject.str(key:String,fallback:String="")=if(isNull(key)) fallback else optString(key,fallback)
    private fun px(dp:Float)=(dp*density.coerceAtMost(2.75f)).roundToInt().coerceAtLeast(1)

    // Measures with the same typeface the layout uses, so hero numbers shrink before they clip.
    private val face:Typeface by lazy { Typeface.create("sans-serif-medium",Typeface.NORMAL) }
    private fun widthOf(value:String,sp:Float):Float {
        val p=Paint(Paint.ANTI_ALIAS_FLAG).apply { typeface=face; textSize=TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP,sp,c.resources.displayMetrics) }
        return p.measureText(value)/density
    }
    private fun fit(value:String,sp:Float,availableDp:Float,floor:Float=sp*0.6f):Float {
        var s=sp
        while(s>floor && widthOf(value,s)>availableDp) s-=1f
        return s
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
        v=layout(if(split)"bento_water_split" else if(tall)"bento_"+key+"_tall" else if(!compact)"bento_"+key else if(kind==0)"bento_compact" else "bento_"+key+"_small")
        text(R.id.widget_name,title)
        // One UI can reapply the same layout after privacy changes. Reset the spoken
        // title on every update, including when details become visible again.
        bind(R.id.widget_root,-1,label=title)
        // Prefer the reading to a duplicate title when the host has little vertical room.
        if((height<200 && scale>1.2f && (kind==0 || kind==4)) ||
            (kind==0 && tall && height<310))show(R.id.widget_top,false)
        if(kind==1 || kind==2) {
            val slot=(0 until rows.length()).firstOrNull {rows.getJSONObject(it).has("route") && rows.getJSONObject(it).optString("route") in listOf("addItem","add","shopping","settings")}
            show(R.id.widget_add,slot!=null)
            if(slot!=null)bind(R.id.widget_add,slot,false,rows.getJSONObject(slot).getString("label"))
        }
        if(!details && kind in 1..3){
            val privateLabel=t("Details hidden","التفاصيل مخفية")
            if(kind!=1)text(R.id.widget_name,title+" · "+privateLabel)
            v.setContentDescription(R.id.widget_root,title+" · "+privateLabel)
        }
        when(kind){
            0->water(card,rows)
            1->shopping(card,rows,details)
            2->kitchen(rows,empty)
            3->meals(rows,details)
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
            "executing"->t("Saving…","جارٍ الحفظ…")
            "waiting"->t("Offline · Retry","أعد المحاولة")
            "terminal"->t("Not saved","لم يُحفظ")
            else->t("Retry","أعد المحاولة")
        }
        val description=when(phase){
            "executing"->t("Saving. Tap to check","جارٍ الحفظ. اضغط للتحقق")
            "waiting"->t("Waiting for connection · Retry","في انتظار الاتصال · أعد المحاولة")
            "retryable","ambiguous"->t("Couldn’t confirm · Retry","تعذّر التأكيد · أعد المحاولة")
            else->t("Not saved. Open Remi","لم يُحفظ. افتح ريمي")
        }
        if(kind==0){
            val undo=op.optString("cmd")=="undo"
            text(R.id.widget_amount,label,if(width<185 || scale>1.2f)12f else 13.5f)
            v.setInt(R.id.widget_amount,"setBackgroundResource",drawable(if(phase=="executing")"pill_wait" else "pill_ghost"))
            v.setTextColor(R.id.widget_amount,color("water_ink"))
            v.setTextViewCompoundDrawablesRelative(R.id.widget_amount,if(retry)drawable("retry_icon") else 0,0,0,0)
            if(tall)show(R.id.widget_undo,false)
            v.setInt(R.id.widget_undo_icon,"setImageAlpha",110)
            bind(R.id.widget_drink,if(phase=="terminal")-1 else -2,phase!="terminal",description)
            if(undo)bind(R.id.widget_undo,if(retry || phase=="executing")-2 else -1,phase!="terminal",description)
        }else if(kind==1){
            val slots=(0 until rows.length()).filter{rows.getJSONObject(it).has("cmd")}
            val i=slots.indexOfFirst{rows.getJSONObject(it).optString("id")==op.optString("id")}
            if(i !in 0..4)return
            val sub=id("sub"+i)
            show(sub,true)
            text(sub,label,11f)
            if(!system)v.setTextColor(sub,color("market"))
            bind(id("line"+i),if(phase=="terminal")-1 else -2,phase!="terminal",description)
        }
    }

    private fun water(card:JSONObject,rows:JSONArray){
        val total=card.optInt("total")
        val goal=card.optInt("goal")
        val amount=rows.getJSONObject(0).getInt("amount")
        val ml=t("ml","مل")
        fun litres(a:Int)=a>=1000 && a%10==0
        fun number(a:Int)=if(litres(a)) n(a/1000.0) else n(a)
        fun unit(a:Int)=if(litres(a))t("L","لتر") else ml
        val value=number(total)
        val progress=if(goal>0) total.toDouble()/goal else -1.0
        if(tall){
            // The ring scales with the host; the bitmap stays bounded and is shown with fitCenter.
            val reserve=when {
                height<310 && scale>1.15f->124
                height<310->108
                scale>1.15f->158
                else->136
            }
            val size=if(split && sized) minOf(height-66,width-174,250) else (height-reserve).coerceIn(104,222).coerceAtMost(width-28)
            if(sized)for(view in listOf(R.id.widget_ringbox,R.id.widget_ring)){
                v.setViewLayoutWidth(view,size.toFloat(),TypedValue.COMPLEX_UNIT_DIP)
                v.setViewLayoutHeight(view,size.toFloat(),TypedValue.COMPLEX_UNIT_DIP)
            }
            val ringSize=if(sized)size else 140
            show(R.id.widget_ring,goal>0)
            if(goal>0)v.setImageViewBitmap(R.id.widget_ring,Ink.ring(progress,color("aqua"),color("water_track"),minOf(px(ringSize.toFloat()),360)))
            val inner=ringSize*0.8f-16-widthOf(unit(total),18f)
            text(R.id.widget_metric,value,fit(value,(if(ar)39f else 46f)*k,inner))
            text(R.id.widget_unit,unit(total),if(spacious)19f else 15f)
            text(R.id.widget_goal,if(goal>0)n((progress*100).roundToInt())+t("% of ","٪ من ")+number(goal)+" "+unit(goal) else t("Set a daily goal in Remi","حدّد هدفًا يوميًا في ريمي"),if(spacious)16f else 12f)
            text(id("undo_text"),t("Undo","تراجع"),15f)
            val left=card.str("detail")
            text(R.id.widget_left,left,if(spacious)18f else 15f)
            show(R.id.widget_left,left.isNotBlank() && goal>0)
        }
        val ring=!compact && goal>0
        val room=width-(if(compact)24 else 28)-(if(ring)98 else 0)-widthOf(unit(total),15f*k)-6
        // Arabic-Indic digits sit taller in the system Arabic face; start smaller so nothing clips.
        if(!tall)text(R.id.widget_metric,value,fit(value,(if(compact)(if(ar)30f else 36f) else if(ar && height<200)31f else if(ar)36f else 42f)*k,room))
        if(!tall)text(R.id.widget_unit,unit(total),15f*k)
        if(!tall)text(R.id.widget_goal,if(goal>0)t("of ","من ")+number(goal)+" "+unit(goal)+t(" goal"," هدف") else t("Set a daily goal in Remi","حدّد هدفًا يوميًا في ريمي"),(if(ar)12f else 12.5f)*k)
        if(tall){
            // Drawn above.
        }else if(compact){
            show(R.id.widget_bar,goal>0)
            if(goal>0){
                // One segment per quick add when the goal divides evenly; otherwise a continuous bar.
                val parts=if(amount>0 && goal%amount==0 && goal/amount in 2..12) goal/amount else 0
                v.setImageViewBitmap(R.id.widget_bar,Ink.segments(progress,parts,color("aqua"),color("water_track"),ar,px(width-24f),px(6f)))
                v.setContentDescription(R.id.widget_bar,n((progress*100).roundToInt())+t("% of goal","٪ من الهدف"))
            }
        }else{
            show(R.id.widget_ringbox,ring)
            if(ring){
                v.setImageViewBitmap(R.id.widget_ring,Ink.ring(progress,color("aqua"),color("water_track"),px(88f)))
                text(R.id.widget_ratio,n((progress*100).roundToInt())+t("%","٪"),20f*k)
            }
        }
        show(R.id.widget_undo,rows.length()>1)
        if(rows.length()>1)bind(R.id.widget_undo,1,true,rows.getJSONObject(1).getString("label"))
        text(R.id.widget_amount,n(amount)+" "+ml,if(compact && (width<188 || scale>1.25f))12f else if(tall)18f else 15f*k)
        bind(R.id.widget_drink,0,true,t("Add ","أضف ")+n(amount)+" "+ml)
    }

    private fun shopping(card:JSONObject,rows:JSONArray,details:Boolean){
        val slots=(0 until rows.length()).filter {rows.getJSONObject(it).has("cmd")}
        val count=card.optInt("total")
        val rowHeight=maxOf(if(tall)42 else if(compact)30 else 34,(30*scale).roundToInt())
        val chrome=if(tall)(84*scale.coerceAtLeast(1f)).roundToInt() else if(compact)(70*scale.coerceAtLeast(1f)).roundToInt() else 30
        val limit=((height-chrome)/rowHeight).coerceIn(1,if(compact)3 else 5)
        text(R.id.widget_metric,if(card.has("total"))n(count) else "–",(if(compact)(if(ar)24f else 28f) else if(ar)32f else 40f)*k)
        val left=when {
            !card.has("total")->card.optString("value")
            count==0->t("all done","تم كل شيء")
            compact || tall->t("left to buy","متبقية للشراء")
            else->t("left","متبقية")
        }
        text(R.id.widget_left,left)
        val visible=slots.take(limit)
        show(R.id.widget_empty,visible.isEmpty())
        if(visible.isEmpty()){
            text(R.id.widget_empty,when {
                !details->t("Item names are hidden. Show them in Remi settings.","أسماء الأصناف مخفية. أظهرها من إعدادات ريمي.")
                !card.has("total")->card.optString("value")
                count==0->t("Nothing left to buy.","لا شيء متبقٍ للشراء.")
                else->t("Open Remi to see your list.","افتح ريمي لعرض قائمتك.")
            })
        }
        val hidden=count-visible.count{rows.getJSONObject(it).optString("status")=="PURCHASED"}
        show(R.id.widget_more,hidden>0 && visible.isNotEmpty())
        text(R.id.widget_more,"+"+n(hidden)+t(" more"," أخرى"))
        for(i in 0..4){
            val line=id("line"+i)
            if(line==0)continue
            val on=i<visible.size
            show(line,on)
            if(i>0)show(id("rule"+i),on)
            if(!on) continue
            val slot=visible[i]
            val row=rows.getJSONObject(slot)
            val done=row.optString("status")=="NEEDED"
            val label=id("label"+i)
            text(label,row.str("food"),if(spacious)19f else if(tall)16f else if(!compact && width<270)14f*k else if(!compact)15f*k else 0f)
            v.setInt(label,"setPaintFlags",Paint.ANTI_ALIAS_FLAG or if(done) Paint.STRIKE_THRU_TEXT_FLAG else 0)
            // System layouts are re-inflated by the launcher on a theme change.
            // A literal RemoteViews color would override the new XML palette.
            if(!system) v.setTextColor(label,color(if(done)"subtle" else "text"))
            val qty=row.optString("qty")
            text(id("sub"+i),qty,if(spacious)17f else if(tall)15f else if(!compact)13f*k else 0f)
            show(id("sub"+i),!compact && qty.isNotBlank() && qty.length<=12)
            show(id("mark"+i),!done)
            show(id("tick"+i),done)
            val action=if(done)t("Uncheck ","إلغاء تحديد ") else t("Check ","تحديد ")
            bind(line,slot,true,action+row.str("food")+" "+qty)
        }
    }

    private fun kitchen(rows:JSONArray,empty:Boolean){
        show(R.id.widget_rows,!empty)
        show(R.id.widget_empty,empty)
        if(empty){
            // No alerts is not a safety claim: say what was checked and keep the advice.
            text(R.id.widget_emptytitle,t("No recorded alerts","لا تنبيهات مسجّلة"))
            text(R.id.widget_emptybody,t("Nothing you dated is due and stock looks fine. Check food before use.","لا شيء مؤرخ قريب الانتهاء والمخزون جيد. افحص الطعام قبل الاستخدام."))
            bind(R.id.widget_empty,0,false,t("No recorded alerts. Open kitchen","لا تنبيهات مسجّلة. افتح المطبخ"))
            return
        }
        val estimated=t("Estimated","تقديري")
        for(i in 0..1){
            val row=rows.getJSONObject(i)
            val count=row.optInt("count")
            text(id("count"+i),n(count),if(tall)fit(n(count),if(spacious)42f else 34f,64f) else if(compact && scale>1.2f)16f else 0f)
            text(id("label"+i),if(i==0)t("Expiring soon","تنتهي قريبًا") else t("Running low","على وشك النفاد"),if(spacious)20f else if(tall)16f else if(compact && scale>1.2f && width<190)11f else 0f)
            val parts=row.str("summary").split(" · ")
            val food=row.str("food")
            val sub=when {
                count==0 && i==0->t("Nothing due","لا شيء قريب")
                count==0->t("Stock looks fine","المخزون جيد")
                i==0 && compact && scale>1.2f && width<190 && food.isNotBlank()->food
                i==0->listOf(food,parts.getOrNull(0).orEmpty()).filter{it.isNotBlank()}.joinToString(" · ")
                food.isNotBlank() && count>1->food+" +"+n(count-1)+t(" more"," أخرى")
                else->food
            }
            text(id("sub"+i),sub,if(spacious)17f else if(tall)14f else 0f)
            show(id("sub"+i),sub.isNotBlank())
            val source=parts.getOrNull(1).orEmpty()
            val note=if(i==0 && count>0 && source.isNotBlank()) (if(source==estimated)t("Estimated guidance","تقدير إرشادي") else t("Recorded date","تاريخ مسجّل")) else ""
            if(!compact){
                text(id("note"+i),note)
                // The source note is a third line; Arabic needs the taller hosts (≥ 200 dp) for it.
                show(id("note"+i),note.isNotBlank() && (if(tall) spacious || height>=285 && scale<=1f else !ar || height>=200))
            }
            bind(id("line"+i),i,false,row.getString("label")+" "+row.str("summary"))
        }
    }

    private fun servings(row:JSONObject):String {
        val raw=row.str("summary").substringAfterLast(" × ","")
        if(raw.isBlank())return ""
        val q=raw.map{ch->val d="٠١٢٣٤٥٦٧٨٩".indexOf(ch);if(d>=0)'0'+d else ch}.joinToString("").replace('٫','.').toDoubleOrNull()?:return raw
        return if(ar) when {
            q==1.0->"حصة واحدة"
            q==2.0->"حصتان"
            q in 3.0..10.0 && q%1==0.0->raw+" حصص"
            else->raw+" حصة"
        } else raw+(if(q==1.0)" serving" else " servings")
    }

    private fun meals(rows:JSONArray,details:Boolean){
        val hour=Calendar.getInstance(TimeZone.getTimeZone(zone)).get(Calendar.HOUR_OF_DAY)
        val periods=mapOf("BREAKFAST" to 10,"LUNCH" to 15,"SNACK" to 17,"DINNER" to 23)
        val slots=(0 until rows.length()).toList()
        fun end(slot:Int)=periods[rows.getJSONObject(slot).optString("period")]?:23
        val upcoming=slots.filter{end(it)>=hour}
        val focus=upcoming.minByOrNull{end(it)}?:slots.last()
        val catalog=c.assets.open("remi_catalog.json").bufferedReader().use { JSONObject(it.readText()) }
        fun photo(view:Int,row:JSONObject,w:Float,h:Float,r:Float){
            val file=catalog.optString(row.str("recipe").lowercase(Locale.ROOT))
            val res=if(file.isBlank())0 else resource("drawable","assets_food_recipes_"+file.substringBefore(".").replace("-",""))
            // Without an authorized recipe photo the neutral dish placeholder from the layout stays.
            if(res!=0)v.setImageViewBitmap(view,Ink.dish(c,res,px(w),px(h),px(r).toFloat()))
        }
        val lead=rows.getJSONObject(focus)
        val period=lead.getString("label").substringBefore(" · ")
        val headline=lead.str("title",lead.str("recipe")).ifBlank{t("Planned meal","وجبة مخططة")}
        text(R.id.widget_period0,if(focus in upcoming)period+" · "+t("Next","التالية") else period)
        text(R.id.widget_recipe0,if(details)headline else t("Details hidden","التفاصيل مخفية"))
        val serving=if(details)servings(lead) else ""
        text(R.id.widget_serv0,serving)
        show(R.id.widget_serv0,serving.isNotBlank())
        val label=lead.getString("label")
        bind(R.id.widget_tile0,focus,false,label)
        if(compact){
            photo(R.id.widget_photo0,lead,width-24f,maxOf(64f,height-24f-62f*scale),14f)
            return
        }
        if(tall){
            val others=slots.filter{it!=focus}
            val room=((height-24-128*scale)/54).toInt().coerceIn(0,2).coerceAtMost(others.size)
            val titleLines=if(details && widthOf(headline,22f)>width-28f)2 else 1
            bind(id("feature"),focus,false,label)
            photo(R.id.widget_photo0,lead,width-24f,maxOf(64f,height-24f-30f-26f*titleLines-51f*room),16f)
            for(i in 1..2){
                val tile=id("tile"+i)
                val slot=others.getOrNull(i-1)
                show(tile,slot!=null && i<=room)
                if(slot==null || i>room)continue
                val row=rows.getJSONObject(slot)
                text(id("period"+i),row.getString("label").substringBefore(" · "))
                text(id("recipe"+i),if(details)row.str("title",row.str("recipe")) else t("Planned","مخطط"))
                photo(id("photo"+i),row,38f,38f,9f)
                bind(tile,slot,false,row.getString("label"))
            }
            return
        }
        val textWidth=width-28f-86f-12f
        val twoLines=details && widthOf(headline,18f)>textWidth
        bind(id("feature"),focus,false,label)
        photo(R.id.widget_photo0,lead,86f,height-28f,16f)
        val others=slots.filter{it!=focus}
        val room=((height-28-(if(twoLines)96 else 74))/41).coerceIn(0,4)
        for(i in 1..4){
            val tile=id("tile"+i)
            val slot=others.getOrNull(i-1)
            show(tile,slot!=null && i<=room)
            if(slot==null || i>room)continue
            val row=rows.getJSONObject(slot)
            text(id("period"+i),row.getString("label").substringBefore(" · "))
            text(id("recipe"+i),if(details)row.str("title",row.str("recipe")) else t("Planned","مخطط"))
            photo(id("photo"+i),row,24f,24f,7f)
            bind(tile,slot,false,row.getString("label"))
        }
    }

    private fun nutrition(card:JSONObject){
        val metrics=card.getJSONArray("metrics")
        val rings=card.optJSONArray("rings")
        val names=listOf(t("Energy","الطاقة"),t("Protein","البروتين"),t("Fibre","الألياف"))
        val units=listOf(t("kcal","سعرة"),t("g","جم"),t("g","جم"))
        val tones=listOf("energy","protein","fibre")
        val progress=(0..2).map{rings?.optDouble(it,-1.0)?:-1.0}
        for(i in 0..2){
            val raw=metrics.getString(i)
            val value=raw.substringBefore("/")
            val goal=if(raw.contains("/"))raw.substringAfter("/") else ""
            if(tall){
                text(id("metric"+i),names[i],fit(names[i],if(spacious)16f else 14f,(width-30f)/3-13))
                text(id("pct"+i),value,fit(value,if(spacious)28f else 22f,(width-30f)/3))
                // Without a configured goal: the real quantity only. No percentage, no ring.
                text(id("sub"+i),if(goal.isNotBlank())"/ "+goal+" "+units[i] else units[i]+" · "+t("no goal","بلا هدف"))
            }else if(compact && i==0){
                text(id("metric0"),names[0])
                text(id("pct0"),value,fit(value,20f*k,width-24f-64f))
                text(id("sub0"),if(goal.isNotBlank())t("of ","من ")+goal+" "+units[0] else units[0]+" · "+t("no goal","بلا هدف"))
            }else if(compact){
                text(id("metric"+i),names[i])
                text(id("pct"+i),value)
                text(id("sub"+i),if(goal.isNotBlank())"/ "+goal+" "+units[i] else units[i]+" · "+t("no goal","بلا هدف"))
            }else{
                text(id("metric"+i),names[i]+" · "+units[i])
                text(id("pct"+i),value,(if(ar && height<200)15f else 17f)*k)
                // Without a configured goal: the real quantity only. No percentage, no ring.
                text(id("sub"+i),if(goal.isNotBlank())"/ "+goal else "· "+t("no goal","بلا هدف"))
            }
            v.setContentDescription(id("tile"+i),names[i]+" "+value+(if(goal.isNotBlank())t(" of "," من ")+goal else "")+" "+units[i])
        }
        val drawn=progress.any{it>=0}
        show(R.id.widget_rings,drawn)
        if(tall){
            val size=(height-60-(85*scale).roundToInt()).coerceIn(78,220).coerceAtMost(width-28)
            if(sized){
                v.setViewLayoutWidth(R.id.widget_rings,size.toFloat(),TypedValue.COMPLEX_UNIT_DIP)
                // fitCenter uses the actual remaining height after wrapping localized goals.
            }
            if(drawn)v.setImageViewBitmap(R.id.widget_rings,Ink.rings(progress,tones.map{color(it)},color("track"),minOf(px((if(sized)size else 140).toFloat()),360)))
        }else if(drawn)v.setImageViewBitmap(R.id.widget_rings,Ink.rings(progress,tones.map{color(it)},color("track"),px(if(compact)54f else 96f)))
    }
}
