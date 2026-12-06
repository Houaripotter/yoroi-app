//  Balance YOROI (6 decembre 2026) : ecoute en Bluetooth les annonces d'une balance Xiaomi
//  (Mi Body Composition Scale 2 : service 0x181B ; Mi Scale 2 : service 0x181D).
//  Aucun appairage, aucune connexion : la balance diffuse sa pesee, on la lit. Le decodage est fait en
//  TypeScript (lib/v2/balance/xiaomi.ts), ici on ne fait que transmettre les octets.
import ExpoModulesCore
import CoreBluetooth

public class YoroiBalanceModule: Module, @unchecked Sendable {
  private var ecouteur: EcouteurBalance?

  public func definition() -> ModuleDefinition {
    Name("YoroiBalance")
    Events("mesure", "etat")

    Function("demarrer") { () -> Void in
      DispatchQueue.main.async {
        if self.ecouteur == nil {
          self.ecouteur = EcouteurBalance(
            surMesure: { [weak self] m in self?.sendEvent("mesure", m) },
            surEtat: { [weak self] e in self?.sendEvent("etat", ["etat": e]) }
          )
        }
        self.ecouteur?.demarrer()
      }
    }

    Function("arreter") { () -> Void in
      DispatchQueue.main.async { self.ecouteur?.arreter() }
    }
  }
}

final class EcouteurBalance: NSObject, CBCentralManagerDelegate {
  private var central: CBCentralManager?
  private var veutEcouter = false
  private let surMesure: ([String: Any]) -> Void
  private let surEtat: (String) -> Void
  private let services = [CBUUID(string: "181B"), CBUUID(string: "181D")]

  init(surMesure: @escaping ([String: Any]) -> Void, surEtat: @escaping (String) -> Void) {
    self.surMesure = surMesure
    self.surEtat = surEtat
    super.init()
  }

  func demarrer() {
    veutEcouter = true
    if central == nil {
      // la creation demande l'autorisation Bluetooth la premiere fois
      central = CBCentralManager(delegate: self, queue: nil)
    } else if central?.state == .poweredOn {
      lancerScan()
    }
  }

  func arreter() {
    veutEcouter = false
    central?.stopScan()
  }

  private func lancerScan() {
    // pas de filtre de service : certaines balances ne mettent le service que dans les donnees de service
    central?.scanForPeripherals(withServices: nil, options: [CBCentralManagerScanOptionAllowDuplicatesKey: true])
  }

  func centralManagerDidUpdateState(_ c: CBCentralManager) {
    switch c.state {
    case .poweredOn:
      surEtat("pret")
      if veutEcouter { lancerScan() }
    case .poweredOff: surEtat("eteint")
    case .unauthorized: surEtat("refuse")
    case .unsupported: surEtat("absent")
    default: surEtat("inconnu")
    }
  }

  func centralManager(_ c: CBCentralManager, didDiscover p: CBPeripheral, advertisementData: [String: Any], rssi RSSI: NSNumber) {
    guard let donnees = advertisementData[CBAdvertisementDataServiceDataKey] as? [CBUUID: Data] else { return }
    for s in services {
      guard let d = donnees[s] else { continue }
      let hex = d.map { String(format: "%02x", $0) }.joined()
      surMesure(["service": s.uuidString.lowercased(), "donnees": hex, "appareil": p.identifier.uuidString, "signal": RSSI.intValue])
    }
  }
}
