package com.remi.widgets.test

import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.*

/** Fixed sample day for launcher screenshots. Mirrors buildCards() output in both languages. */
object Fixture {
    private fun o(vararg pairs:Pair<String,Any?>)=JSONObject().apply { pairs.forEach { (k,v)->put(k,v) } }
    private fun a(vararg items:Any)=JSONArray().apply { items.forEach { put(it) } }

    fun cards(ar:Boolean,variant:String):JSONObject {
        fun t(en:String,arabic:String)=if(ar) arabic else en
        fun d(v:String)=if(ar) v.map{ if(it in '0'..'9') "٠١٢٣٤٥٦٧٨٩"[it-'0'] else if(it=='.') '٫' else it }.joinToString("") else v
        val empty=variant=="empty"
        val detail=variant!="private"
        val water=o("total" to (if(empty)0 else 1250),"goal" to (if(empty)JSONObject.NULL else 2000),"value" to d("1250 / 2000 ")+t("ml","مل"),
            "detail" to (if(empty)t("Tap to set a goal","اضغط لتحديد هدف") else d("750 ")+t("ml left","مل متبقية")),
            "rows" to a(o("cmd" to "drink","label" to "+"+d("250")+" "+t("ml","مل"),"amount" to 250)).also {
                if(!empty)it.put(o("cmd" to "undo","label" to t("Undo ","تراجع ")+d("250")+" "+t("ml","مل"),"id" to "w1","amount" to 250))
            })
        fun item(id:String,en:String,arabic:String,qty:String,qtyAr:String,done:Boolean=false)=o(
            "food" to t(en,arabic),"qty" to t(qty,qtyAr),"label" to (if(done)t("Undo · ","تراجع · ") else "☐ ")+t(en,arabic),
            "cmd" to "check","id" to id,"list" to "l","revision" to "r","status" to (if(done)"NEEDED" else "PURCHASED"))
        val shopRows=JSONArray()
        if(detail && !empty){
            shopRows.put(item("s1","Tomatoes","طماطم","1 kg","١ كجم"))
            shopRows.put(item("s3","Eggs","بيض","12 pcs","١٢ قطعة",true))
        }
        shopRows.put(o("label" to t("+ Add item","+ إضافة صنف"),"route" to "addItem","list" to "l"))
        if(detail && !empty){
            shopRows.put(item("s2","Whole milk","حليب كامل الدسم","2 L","٢ لتر"))
            shopRows.put(item("s4","Pita bread","عيش بلدي","6 pcs","٦ أرغفة"))
            shopRows.put(item("s5","Olive oil","زيت زيتون","1 L","١ لتر"))
        }
        val shopping=o("total" to (if(empty)0 else 5),"value" to d(if(empty)"0" else "5")+t(" left to buy"," متبقٍ"),"rows" to shopRows)
        val kitchen=o("value" to t("5 to review","٥ للمراجعة"),"rows" to if(empty) a(
            o("route" to "kitchen","count" to 0,"label" to "0","summary" to ""),
            o("route" to "kitchen","count" to 0,"label" to "0","summary" to ""),
            o("route" to "add","label" to t("+ Add food","+ إضافة طعام"))) else a(
            o("id" to "k1","route" to "food","count" to 2,"food" to (if(detail)t("Yogurt","زبادي") else JSONObject.NULL),"label" to d("2 ")+t("expiry alerts","تنبيهات صلاحية"),
              "summary" to t("Review · Recorded","راجع · مسجّل")+(if(detail)" · "+t("Yogurt","زبادي") else "")),
            o("id" to "k2","route" to "food","count" to 3,"food" to (if(detail)t("Rice","أرز") else JSONObject.NULL),"label" to d("3 ")+t("low stock","مخزون منخفض"),
              "summary" to (if(detail)t("Rice","أرز") else "")),
            o("route" to "add","label" to t("+ Add food","+ إضافة طعام"))))
        fun meal(id:String,period:String,label:String,labelAr:String,title:String,titleAr:String,recipe:String,servings:String)=o(
            "route" to "meal","id" to id,"period" to period,
            "title" to (if(detail)t(title,titleAr) else JSONObject.NULL),"recipe" to (if(detail)recipe else JSONObject.NULL),
            "summary" to (if(detail)recipe+" × "+d(servings) else JSONObject.NULL),
            "label" to t(label,labelAr)+(if(detail)" · "+t(title,titleAr)+" × "+d(servings) else ""))
        val meals=o("value" to t("3 planned today","٣ مخططة اليوم"),"rows" to a(
            meal("m1","BREAKFAST","Breakfast","الفطور","Ful medames","فول مدمس","Ful Medames","2"),
            meal("m2","LUNCH","Lunch","الغداء","Koshari","كشري","Koshari","3"),
            meal("m3","DINNER","Dinner","العشاء","Egyptian kebab","كباب مصري","Egyptian Kebab","2")))
        val nutrition=o("value" to d("1240")+t(" kcal"," سعرة"),"metrics" to a(d("1240/2000"),d("45/60"),d("12")),"rings" to a(0.62,0.75,-1),
            "rows" to a(o("label" to t("Logged totals","الإجمالي المسجل"),"route" to "nutrition")))
        return o("Water" to water,"Shopping" to shopping,"Kitchen" to kitchen,"Meals" to meals,"Nutrition" to nutrition)
    }

    fun state(lang:String,theme:String,variant:String):JSONObject {
        val zone=TimeZone.getDefault().id
        val day=SimpleDateFormat("yyyy-MM-dd",Locale.US).apply{timeZone=TimeZone.getTimeZone(zone)}.format(Date())
        val ar=lang=="ar"
        val s=o("version" to 1,"owner" to "qa-fixture","home" to "qa-fixture-home","generation" to UUID.randomUUID().toString(),
            "day" to day,"zone" to zone,"at" to System.currentTimeMillis(),"locale" to lang,
            "options" to o("visible" to true,"detail" to (variant!="private"),"nutrition" to true,"amount" to 250,"appearance" to theme),
            "cards" to cards(ar,variant),"alternate" to cards(!ar,variant))
        when(variant){
            "pending"->s.put("pending",o("type" to "Water","cmd" to "drink","amount" to 250,"phase" to "executing","key" to "qa","time" to System.currentTimeMillis(),"attempt" to System.currentTimeMillis(),"day" to day,"generation" to s.getString("generation")))
            "retry"->s.put("pending",o("type" to "Water","cmd" to "drink","amount" to 250,"phase" to "waiting","key" to "qa","time" to System.currentTimeMillis(),"day" to day,"generation" to s.getString("generation")))
            "rowpending"->s.put("pending",o("type" to "Shopping","cmd" to "check","id" to "s2","status" to "PURCHASED","phase" to "executing","key" to "qa","time" to System.currentTimeMillis(),"attempt" to System.currentTimeMillis(),"day" to day,"generation" to s.getString("generation")))
        }
        return s
    }
}
