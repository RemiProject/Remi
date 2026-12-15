package com.remi.widgets

import android.content.Context
import android.graphics.*
import kotlin.math.min

// Only the glass, graphs and individual photos cross Binder as bitmaps.
internal object Ink {
    private fun draw(w:Int,h:Int,art:Canvas.(Paint)->Unit):Bitmap {
        val out=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888)
        Canvas(out).art(Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG))
        return out
    }

    fun glass(progress:Double)=draw(264,402){p->
        fun tone(hex:String)=Color.parseColor("#"+hex)
        fun stroke(hex:String,width:Float){
            p.shader=null
            p.color=tone(hex)
            p.style=Paint.Style.STROKE
            p.strokeWidth=width
            p.strokeCap=Paint.Cap.ROUND
        }
        val body=Path().apply {
            moveTo(24f,45f)
            cubicTo(27f,74f,237f,74f,240f,45f)
            lineTo(210f,350f)
            cubicTo(208f,378f,56f,378f,54f,350f)
            close()
        }
        p.shader=RadialGradient(132f,366f,112f,tone("7919F0FF"),Color.TRANSPARENT,Shader.TileMode.CLAMP)
        drawOval(7f,338f,257f,399f,p)
        p.shader=LinearGradient(23f,0f,239f,0f,intArrayOf(tone("91FFFFFF"),tone("285EE6FF"),tone("111048B2"),tone("345ADFFF"),tone("A0FFFFFF")),null,Shader.TileMode.CLAMP)
        drawPath(body,p)
        save()
        clipPath(body)
        if(progress>0) {
            val y=345f-271f*progress.coerceAtMost(1.0).toFloat()
            val wave=Path().apply{
                moveTo(24f,y)
                cubicTo(112f,y+32,149f,y-24,240f,y+2)
                lineTo(240f,360f);lineTo(24f,360f);close()
            }
            p.shader=LinearGradient(0f,y,0f,365f,intArrayOf(tone("57F9FF"),tone("1C9BFF"),tone("1467F1"),tone("48EEFF")),null,Shader.TileMode.CLAMP)
            drawPath(wave,p)
            p.shader=null
            p.color=tone("8FC7FFFF")
            drawOval(23f,y-10,241f,y+12,p)
            stroke("E0FFFFFF",3f)
            drawPath(wave,p)
        }
        stroke("BBFFFFFF",6f)
        drawLine(42f,75f,56f,205f,p)
        stroke("88FFFFFF",3f)
        drawLine(221f,85f,199f,303f,p)
        restore()
        stroke("ADBBF8FF",4f)
        drawPath(body,p)
        drawOval(55f,335f,209f,363f,p)
        stroke("EFFFFFFF",4f)
        drawOval(24f,25f,240f,65f,p)
        stroke("7FFFFFFF",6f)
        drawArc(63f,339f,201f,365f,30f,120f,false,p)
    }

    fun bar(progress:Double,rtl:Boolean)=draw(420,21){p->
        if(rtl)scale(-1f,1f,210f,0f)
        p.color=0x48ffffff
        drawRoundRect(0f,0f,420f,21f,11f,11f,p)
        p.color=0xff67f4ff.toInt()
        drawRoundRect(0f,0f,420f*progress.coerceIn(0.0,1.0).toFloat(),21f,11f,11f,p)
    }
    fun arc(progress:Double,accent:Int,track:Int)=draw(224,224){p->
        p.style=Paint.Style.STROKE
        p.strokeWidth=16f
        p.strokeCap=Paint.Cap.ROUND
        p.color=track
        val bounds=RectF(10f,10f,214f,214f)
        drawOval(bounds,p)
        p.color=accent
        drawArc(bounds,-90f,progress.coerceIn(0.0,1.0).toFloat()*360,false,p)
    }
    fun dish(c:Context,res:Int,compact:Boolean):Bitmap{
        val src=BitmapFactory.decodeResource(c.resources,res,BitmapFactory.Options().apply{inSampleSize=if(compact)2 else 4;inScaled=false})
        val w=if(compact)300 else 132
        val h=if(compact)180 else 120
        val sw=min(src.width,src.height*w/h)
        val sh=min(src.height,src.width*h/w)
        val x=(src.width-sw)/2
        val y=(src.height-sh)/2
        return draw(w,h){p->
            clipPath(Path().apply{addRoundRect(RectF(0f,0f,w.toFloat(),h.toFloat()),26f,26f,Path.Direction.CW)})
            drawBitmap(src,Rect(x,y,x+sw,y+sh),Rect(0,0,w,h),p)
        }
    }
}
