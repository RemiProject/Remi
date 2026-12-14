package com.remi.speech

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Short dictation only. Never fall back to a remote recognition service. */
class RemiSpeechModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  @Volatile private var listener: Session? = null

  override fun definition() = ModuleDefinition {
    Name("RemiSpeech")
    Events("onTranscript")
    AsyncFunction("start") { locale: String, id: String ->
      val context = requireNotNull(appContext.reactContext)
      check(Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(context))
      listener?.finish("", "cancelled")
      val session = Session(id, SpeechRecognizer.createOnDeviceSpeechRecognizer(context))
      listener = session
      try {
        session.begin(locale)
      } catch (error: Exception) {
        session.finish("", "failed")
        throw error
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("stop") { id: String ->
      listener?.takeIf { it.id == id }?.stop()
      Unit
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("cancel") { id: String ->
      listener?.takeIf { it.id == id }?.finish("", "cancelled")
      Unit
    }.runOnQueue(Queues.MAIN)
    OnActivityEntersBackground { cancelCurrent(true) }
    OnDestroy { cancelCurrent(false) }
  }

  private fun cancelCurrent(notify: Boolean) {
    val current = listener ?: return
    main.post { current.finish("", "cancelled", notify) }
  }

  private inner class Session(val id: String, private val recognizer: SpeechRecognizer) : RecognitionListener {
    private var partial = ""
    private var stopping = false
    private val timeout = Runnable { finish(partial, "timeout") }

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

    fun stop() {
      if (stopping) return
      stopping = true
      main.removeCallbacks(timeout)
      main.postDelayed(timeout, 2500)
      runCatching { recognizer.stopListening() }.onFailure { finish(partial, "failed") }
    }

    fun finish(text: String, reason: String, notify: Boolean = true) {
      if (listener !== this) return
      listener = null
      main.removeCallbacks(timeout)
      runCatching { recognizer.cancel() }
      runCatching { recognizer.destroy() }
      if (notify) sendEvent("onTranscript", mapOf(
        "id" to id, "text" to text, "isFinal" to true, "reason" to reason
      ))
    }

    private fun text(data: Bundle?) =
      data?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()

    override fun onPartialResults(data: Bundle?) {
      if (listener !== this || text(data).isBlank()) return
      partial = text(data)
      sendEvent("onTranscript", mapOf("id" to id, "text" to partial, "isFinal" to false))
    }

    override fun onResults(results: Bundle?) {
      val finalText = text(results)
      if (finalText.isBlank()) finish(partial, "incomplete") else finish(finalText, "ok")
    }

    override fun onError(error: Int) {
      val reason = when (error) {
        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "denied"
        SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "network"
        SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED, SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE -> "language"
        SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "incomplete"
        else -> "failed"
      }
      finish(if (reason == "denied") "" else partial, reason)
    }
    override fun onBeginningOfSpeech() {}
    override fun onBufferReceived(buffer: ByteArray?) {}
    override fun onEndOfSpeech() {}
    override fun onEvent(eventType: Int, params: Bundle?) {}
    override fun onReadyForSpeech(params: Bundle?) {}
    override fun onRmsChanged(rmsdB: Float) {}
  }
}
