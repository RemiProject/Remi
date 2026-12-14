package com.remi.speech

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Short dictation only. Never fall back to a remote recognition service. */
class RemiSpeechModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  private var listener: Session? = null

  override fun definition() = ModuleDefinition {
    Name("RemiSpeech")
    Events("onTranscript")
    AsyncFunction("start") { locale: String ->
      val context = requireNotNull(appContext.reactContext)
      check(Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(context))
      listener?.finish("")
      val session = Session(SpeechRecognizer.createOnDeviceSpeechRecognizer(context))
      listener = session
      try {
        session.begin(locale)
      } catch (error: Exception) {
        session.finish("")
        throw error
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("stop") { promise: Promise ->
      listener?.stop(promise) ?: promise.resolve("")
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("cancel") { listener?.finish("") }.runOnQueue(Queues.MAIN)
    OnActivityEntersBackground { main.post { listener?.finish("") } }
    OnDestroy { main.post { listener?.finish("", notify = false) } }
  }

  private inner class Session(private val recognizer: SpeechRecognizer) : RecognitionListener {
    private var partial = ""
    private var pending: Promise? = null
    private val timeout = Runnable { finish(partial) }

    fun begin(locale: String) {
      recognizer.setRecognitionListener(this)
      recognizer.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale)
        putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
        putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
      })
      main.postDelayed(timeout, 30000)
    }

    fun stop(promise: Promise) {
      pending?.resolve("")
      pending = promise
      main.removeCallbacks(timeout)
      main.postDelayed(timeout, 2500)
      recognizer.stopListening()
    }

    fun finish(text: String, notify: Boolean = true) {
      if (listener !== this) return
      listener = null
      main.removeCallbacks(timeout)
      recognizer.destroy()
      if (pending != null) pending?.resolve(text)
      else if (notify) sendEvent("onTranscript", mapOf("text" to text, "isFinal" to true))
    }

    private fun text(data: Bundle?) =
      data?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()

    override fun onPartialResults(data: Bundle?) {
      if (listener !== this || text(data).isBlank()) return
      partial = text(data)
      sendEvent("onTranscript", mapOf("text" to partial, "isFinal" to false))
    }

    override fun onResults(results: Bundle?) = finish(text(results).ifBlank { partial })
    override fun onError(error: Int) = finish("")
    override fun onBeginningOfSpeech() {}
    override fun onBufferReceived(buffer: ByteArray?) {}
    override fun onEndOfSpeech() {}
    override fun onEvent(eventType: Int, params: Bundle?) {}
    override fun onReadyForSpeech(params: Bundle?) {}
    override fun onRmsChanged(rmsdB: Float) {}
  }
}
