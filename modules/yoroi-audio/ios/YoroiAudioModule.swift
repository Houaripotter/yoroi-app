// 6 decembre 2026 (Houari : « quand j'ai mes ecouteurs, la fin du repos doit sonner que dans mes ecouteurs »).
// Dit si la sortie audio actuelle est un casque ou des ecouteurs (fil, Bluetooth, AirPods). Aucune permission.
import AVFoundation
import ExpoModulesCore

public class YoroiAudioModule: Module {
  public func definition() -> ModuleDefinition {
    Name("YoroiAudio")

    Function("ecouteursBranches") { () -> Bool in
      let types: Set<AVAudioSession.Port> = [.headphones, .bluetoothA2DP, .bluetoothHFP, .bluetoothLE]
      return AVAudioSession.sharedInstance().currentRoute.outputs.contains { types.contains($0.portType) }
    }
  }
}
