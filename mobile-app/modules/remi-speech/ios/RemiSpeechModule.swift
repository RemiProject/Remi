import AVFoundation
import ExpoModulesCore
import Speech

/// Speech to text for "say what you bought / ate". Tap to start, tap to stop: start() listens and sends
/// partial text as "onTranscript" events; stop() ends the audio and resolves with the final text.
/// Recognition runs on the phone whenever the language supports it, so the voice never leaves the device.
public class RemiSpeechModule: Module {
  private let audio = AVAudioEngine()
  private var request: SFSpeechAudioBufferRecognitionRequest?
  private var task: SFSpeechRecognitionTask?
  private var transcript = ""
  private var finish: ((String) -> Void)?
  /// Each start() gets a new number, so a late timer from an earlier session can't stop a new one.
  private var session = 0

  public func definition() -> ModuleDefinition {
    Name("RemiSpeech")
    Constants(["isSupported": true])
    Events("onTranscript")

    AsyncFunction("requestPermission") { (promise: Promise) in
      SFSpeechRecognizer.requestAuthorization { status in
        guard status == .authorized else { promise.resolve(false); return }
        AVAudioSession.sharedInstance().requestRecordPermission { granted in promise.resolve(granted) }
      }
    }

    AsyncFunction("start") { (locale: String) in
      try self.begin(locale: locale)
    }.runOnQueue(.main)

    AsyncFunction("stop") { (promise: Promise) in
      self.end(promise)
    }.runOnQueue(.main)

    AsyncFunction("cancel") {
      self.resolvePending()
      self.teardown()
    }.runOnQueue(.main)
  }

  private func begin(locale: String) throws {
    resolvePending()
    teardown()
    guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: locale)), recognizer.isAvailable else {
      throw Exception(name: "ERR_SPEECH_UNAVAILABLE", description: "Speech recognition isn't available for this language right now.")
    }
    let audioSession = AVAudioSession.sharedInstance()
    try audioSession.setCategory(.record, mode: .measurement, options: .duckOthers)
    try audioSession.setActive(true, options: .notifyOthersOnDeactivation)

    let request = SFSpeechAudioBufferRecognitionRequest()
    request.shouldReportPartialResults = true
    if recognizer.supportsOnDeviceRecognition { request.requiresOnDeviceRecognition = true }
    if #available(iOS 16.0, *) { request.addsPunctuation = true }
    self.request = request
    transcript = ""
    session += 1
    let current = session

    let input = audio.inputNode
    input.installTap(onBus: 0, bufferSize: 1024, format: input.outputFormat(forBus: 0)) { buffer, _ in request.append(buffer) }
    audio.prepare()
    try audio.start()

    task = recognizer.recognitionTask(with: request) { [weak self] result, error in
      DispatchQueue.main.async {
        guard let self, self.session == current else { return }
        if let result {
          self.transcript = result.bestTranscription.formattedString
          self.sendEvent("onTranscript", ["text": self.transcript, "isFinal": result.isFinal])
          if result.isFinal { self.complete() }
        } else if error != nil {
          self.complete()
        }
      }
    }
  }

  private func end(_ promise: Promise) {
    guard task != nil else { promise.resolve(transcript); return }
    finish = { promise.resolve($0) }
    if audio.isRunning { audio.stop() }
    audio.inputNode.removeTap(onBus: 0)
    request?.endAudio()
    // The final result normally follows within a moment; never leave the caller waiting longer than this.
    let current = session
    DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
      guard let self, self.session == current else { return }
      self.complete()
    }
  }

  private func complete() {
    teardown()
    resolvePending()
  }

  private func resolvePending() {
    if let finish { self.finish = nil; finish(transcript) }
  }

  private func teardown() {
    if audio.isRunning { audio.stop() }
    audio.inputNode.removeTap(onBus: 0)
    request?.endAudio()
    request = nil
    task?.cancel()
    task = nil
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
  }
}
