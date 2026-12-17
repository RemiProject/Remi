package com.remi.widgets

import android.content.Context
import android.graphics.*
import kotlin.math.min

// Only progress graphics and individual photos cross Binder as bitmaps; text and
// controls stay native. Sizes are bounded by the caller (at most 2.75× the dp size).
internal object Ink {
    private fun draw(w:Int,h:Int,art:Canvas.(Paint)->Unit):Bitmap {
        val out=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888)
        Canvas(out).art(Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG))
        return out
    }
    private fun Paint.arc(width:Float,tone:Int){
        style=Paint.Style.STROKE
        strokeWidth=width
        strokeCap=Paint.Cap.ROUND
        color=tone
    }

    // Hydration: a single aqua ring. A clock sweep reads the same in both directions.
    fun ring(progress:Double,accent:Int,track:Int,size:Int)=draw(size,size){p->
        val stroke=size*0.1f
        val box=RectF(stroke/2,stroke/2,size-stroke/2,size-stroke/2)
        p.arc(stroke,track)
        drawOval(box,p)
        if(progress>0){
            p.arc(stroke,accent)
            drawArc(box,-90f,(progress.coerceAtMost(1.0)*360).toFloat().coerceAtLeast(2f),false,p)
        }
    }

    // Compact Hydration: one segment per quick add, filled from the reading start.
    fun segments(progress:Double,parts:Int,accent:Int,track:Int,rtl:Boolean,w:Int,h:Int)=draw(w,h){p->
        if(rtl)scale(-1f,1f,w/2f,0f)
        val r=h/2f
        if(parts<2){
            p.color=track
            drawRoundRect(0f,0f,w.toFloat(),h.toFloat(),r,r,p)
            if(progress>0){
                p.color=accent
                drawRoundRect(0f,0f,(w*progress.coerceAtMost(1.0)).toFloat().coerceAtLeast(h.toFloat()),h.toFloat(),r,r,p)
            }
            return@draw
        }
        val gap=h*0.5f
        val each=(w-gap*(parts-1))/parts
        val filled=(progress*parts+1e-6).toInt().coerceIn(0,parts)
        for(i in 0 until parts){
            p.color=if(i<filled)accent else track
            val x=i*(each+gap)
            drawRoundRect(x,0f,x+each,h.toFloat(),r,r,p)
        }
    }

    // Nutrition: concentric rings, energy outermost. A metric without a goal (-1) gets
    // neither ring nor track, so nothing suggests completion that was never defined.
    fun rings(progress:List<Double>,accents:List<Int>,track:Int,size:Int)=draw(size,size){p->
        val stroke=size*0.094f
        val gap=size*0.03f
        for((i,value) in progress.withIndex()){
            if(value<0)continue
            val inset=stroke/2+i*(stroke+gap)
            val box=RectF(inset,inset,size-inset,size-inset)
            p.arc(stroke,track)
            drawOval(box,p)
            if(value>0){
                p.arc(stroke,accents[i])
                drawArc(box,-90f,(value.coerceAtMost(1.0)*360).toFloat().coerceAtLeast(2f),false,p)
            }
        }
    }

    // A centre crop of an authorized recipe photo with rounded corners, sampled down first.
    fun dish(c:Context,res:Int,w:Int,h:Int,radius:Float):Bitmap{
        val bounds=BitmapFactory.Options().apply{inJustDecodeBounds=true}
        BitmapFactory.decodeResource(c.resources,res,bounds)
        var sample=1
        while(bounds.outWidth/(sample*2)>=w && bounds.outHeight/(sample*2)>=h)sample*=2
        val src=BitmapFactory.decodeResource(c.resources,res,BitmapFactory.Options().apply{inSampleSize=sample;inScaled=false})
        val sw=min(src.width,src.height*w/h)
        val sh=min(src.height,src.width*h/w)
        val x=(src.width-sw)/2
        val y=(src.height-sh)/2
        return draw(w,h){p->
            clipPath(Path().apply{addRoundRect(RectF(0f,0f,w.toFloat(),h.toFloat()),radius,radius,Path.Direction.CW)})
            drawBitmap(src,Rect(x,y,x+sw,y+sh),Rect(0,0,w,h),p)
            src.recycle()
        }
    }
}
