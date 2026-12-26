import ExpoModulesCore

public class NimboVozModule: Module {
  private let grabador = GrabadorDeVoz()

  public func definition() -> ModuleDefinition {
    Name("NimboVoz")

    // iOS busca los sonidos de notificación en Library/Sounds.
    AsyncFunction("grabar") { (archivo: String, texto: String, voz: String?, ritmo: Double, tono: Double) async throws -> Bool in
      let destino = try Self.carpeta().appendingPathComponent(archivo)
      if FileManager.default.fileExists(atPath: destino.path) { return true }
      return await self.grabador.grabar(texto, voz: voz, ritmo: Float(ritmo), tono: Float(tono), en: destino)
    }

    AsyncFunction("limpiar") { (conservar: [String]) in
      let carpeta = try Self.carpeta()
      for nombre in try FileManager.default.contentsOfDirectory(atPath: carpeta.path)
      where nombre.hasPrefix("nimbo-") && !conservar.contains(nombre) {
        try? FileManager.default.removeItem(at: carpeta.appendingPathComponent(nombre))
      }
    }
  }

  private static func carpeta() throws -> URL {
    let url = try FileManager.default.url(for: .libraryDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
      .appendingPathComponent("Sounds", isDirectory: true)
    try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
    return url
  }
}
