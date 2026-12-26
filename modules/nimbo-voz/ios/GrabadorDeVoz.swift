import AVFoundation

/// Sintetiza una frase a un .caf que iOS acepta como sonido de notificación (PCM de 16 bits, máx. 30 s).
final class GrabadorDeVoz {
  private let sintetizador = AVSpeechSynthesizer()

  func grabar(_ texto: String, voz: String?, ritmo: Float, tono: Float, en destino: URL) async -> Bool {
    let frase = AVSpeechUtterance(string: texto)
    frase.voice = voz.flatMap { AVSpeechSynthesisVoice(identifier: $0) } ?? AVSpeechSynthesisVoice(language: "es-MX")
    frase.rate = ritmo * AVSpeechUtteranceDefaultSpeechRate
    frase.pitchMultiplier = tono

    // Se escribe en un temporal: un archivo a medias nunca llega a usarse como sonido.
    let temporal = destino.deletingLastPathComponent().appendingPathComponent(UUID().uuidString + ".caf")
    let bien: Bool = await withCheckedContinuation { continuacion in
      var archivo: AVAudioFile?
      var segundos = 0.0
      var terminado = false
      sintetizador.write(frase) { buffer in
        guard !terminado, let pcm = buffer as? AVAudioPCMBuffer else { return }
        if pcm.frameLength == 0 {
          terminado = true
          archivo = nil
          continuacion.resume(returning: segundos > 0 && segundos < 30)
          return
        }
        do {
          if archivo == nil {
            archivo = try AVAudioFile(
              forWriting: temporal,
              settings: [
                AVFormatIDKey: kAudioFormatLinearPCM,
                AVSampleRateKey: pcm.format.sampleRate,
                AVNumberOfChannelsKey: pcm.format.channelCount,
                AVLinearPCMBitDepthKey: 16,
                AVLinearPCMIsFloatKey: false,
              ],
              commonFormat: pcm.format.commonFormat,
              interleaved: pcm.format.isInterleaved)
          }
          try archivo?.write(from: pcm)
          segundos += Double(pcm.frameLength) / pcm.format.sampleRate
        } catch {
          terminado = true
          continuacion.resume(returning: false)
        }
      }
    }
    if bien, (try? FileManager.default.moveItem(at: temporal, to: destino)) != nil { return true }
    try? FileManager.default.removeItem(at: temporal)
    return false
  }
}
