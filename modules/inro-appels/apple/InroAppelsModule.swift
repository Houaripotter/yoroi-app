//
//  InroAppelsModule.swift
//  Appels INRO Chat sur l'écran d'appel de l'iPhone (18 novembre 2026)
//
//  PushKit : une notification spéciale (VoIP) réveille l'app, même fermée.
//  CallKit : l'écran d'appel de l'iPhone, la sonnerie, l'écran verrouillé,
//  l'historique des appels.
//
//  Règle d'Apple : chaque notification VoIP reçue DOIT afficher un appel
//  dans CallKit, tout de suite, sinon iOS arrête l'app puis coupe les VoIP.
//  C'est pour ça que la sonnerie est décidée ici, avant même que le code
//  JavaScript ne démarre.
//
//  Chine : Apple n'accepte pas CallKit en Chine. Si le téléphone est réglé
//  sur la Chine, ou si le compte App Store est chinois, rien de tout ça
//  n'est lancé : l'app garde la notification et la sonnerie habituelles.
//
//  Le son passe par WebRTC. Avec CallKit, c'est l'iPhone qui ouvre le son :
//  on le dit à WebRTC (RTCAudioSession), appelé par son nom pour ne pas
//  dépendre de la façon dont la bibliothèque est compilée.
//

import ExpoModulesCore
import CallKit
import PushKit
import AVFoundation
import UIKit
import StoreKit

final class InroAppelsCentre: NSObject, PKPushRegistryDelegate, CXProviderDelegate {
  static let shared = InroAppelsCentre()

  private var registre: PKPushRegistry?
  private(set) var fournisseur: CXProvider?
  private let controleur = CXCallController()

  private(set) var jeton: String?
  weak var module: InroAppelsModule?
  var ecoute = false
  private var enAttente: [[String: Any]] = []

  /// identifiant CallKit -> renseignements de l'appel INRO (appel, conv, autre)
  private var appels: [UUID: [String: String]] = [:]
  private var sortants = Set<UUID>()
  /// 21 novembre 2026 (Houari) : les appels vidéo, pour régler le son en mode vidéo
  private var videos = Set<UUID>()
  private var minuteurs: [UUID: Timer] = [:]

  /// 30 novembre 2026 (Houari) : on regarde la région du téléphone et aussi
  /// le pays du compte App Store, celui qu'Apple contrôle pour la Chine.
  static var enChine: Bool {
    if Locale.current.region?.identifier == "CN" { return true }
    if SKPaymentQueue.default().storefront?.countryCode == "CHN" { return true }
    return false
  }

  var disponible: Bool { fournisseur != nil }

  func demarrer() {
    if fournisseur != nil || InroAppelsCentre.enChine { return }
    let reglage = CXProviderConfiguration()
    reglage.supportsVideo = true
    reglage.maximumCallGroups = 1
    reglage.maximumCallsPerCallGroup = 1
    reglage.supportedHandleTypes = [.generic]
    reglage.includesCallsInRecents = true
    let p = CXProvider(configuration: reglage)
    p.setDelegate(self, queue: nil)
    fournisseur = p
    // Le son de WebRTC attend que l'iPhone l'ouvre (didActivate plus bas)
    rtc { $0.setValue(true, forKey: "useManualAudio"); $0.setValue(false, forKey: "isAudioEnabled") }
    let r = PKPushRegistry(queue: .main)
    r.delegate = self
    r.desiredPushTypes = [.voIP]
    registre = r
  }

  // MARK: événements vers JavaScript

  func emettre(_ nom: String, _ corps: [String: Any]) {
    if ecoute, let m = module {
      m.sendEvent(nom, corps)
    } else {
      var e = corps
      e["evenement"] = nom
      enAttente.append(e)
      if enAttente.count > 20 { enAttente.removeFirst() }
    }
  }

  func prendreEnAttente() -> [[String: Any]] {
    let l = enAttente
    enAttente = []
    return l
  }

  private func uuid(_ appel: String) -> UUID? { UUID(uuidString: appel) }

  private func corps(_ u: UUID) -> [String: Any] {
    var c: [String: Any] = [:]
    for (k, v) in appels[u] ?? [:] { c[k] = v }
    return c
  }

  private func oublier(_ u: UUID) {
    minuteurs[u]?.invalidate()
    minuteurs.removeValue(forKey: u)
    appels.removeValue(forKey: u)
    sortants.remove(u)
    videos.remove(u)
  }

  private func miseAJour(_ nom: String, video: Bool = false) -> CXCallUpdate {
    let m = CXCallUpdate()
    m.remoteHandle = CXHandle(type: .generic, value: nom)
    m.localizedCallerName = nom
    m.hasVideo = video
    m.supportsHolding = false
    m.supportsGrouping = false
    m.supportsUngrouping = false
    m.supportsDTMF = false
    return m
  }

  // MARK: un appel arrive

  func signalerEntrant(appel: String, conv: String, autre: String, nom: String, video: Bool = false, fini: (() -> Void)? = nil) {
    guard let p = fournisseur, let u = uuid(appel) else { fini?(); return }
    let deja = appels[u] != nil
    if !deja { appels[u] = ["appel": appel, "conv": conv, "autre": autre] }
    if video { videos.insert(u) }
    p.reportNewIncomingCall(with: u, update: miseAJour(nom, video: video)) { [weak self] erreur in
      guard let self = self else { fini?(); return }
      if erreur != nil {
        if !deja { self.appels.removeValue(forKey: u); self.videos.remove(u) }
      } else if !deja {
        self.emettre("entrant", self.corps(u))
        // Personne ne décroche au bout d'une minute : appel manqué
        self.minuteurs[u] = Timer.scheduledTimer(withTimeInterval: 60, repeats: false) { [weak self] _ in
          guard let self = self, self.appels[u] != nil else { return }
          self.fournisseur?.reportCall(with: u, endedAt: nil, reason: .unanswered)
          self.emettre("fin", self.corps(u))
          self.oublier(u)
        }
      }
      fini?()
    }
  }

  // MARK: PushKit

  func pushRegistry(_ registry: PKPushRegistry, didUpdate pushCredentials: PKPushCredentials, for type: PKPushType) {
    let t = pushCredentials.token.map { String(format: "%02x", $0) }.joined()
    jeton = t
    emettre("jeton", ["jeton": t])
  }

  func pushRegistry(_ registry: PKPushRegistry, didInvalidatePushTokenFor type: PKPushType) {
    jeton = nil
  }

  func pushRegistry(_ registry: PKPushRegistry, didReceiveIncomingPushWith payload: PKPushPayload, for type: PKPushType, completion: @escaping () -> Void) {
    let d = payload.dictionaryPayload
    let appel = d["appel"] as? String ?? UUID().uuidString
    let conv = d["conv"] as? String ?? ""
    let autre = d["autre"] as? String ?? ""
    let nom = d["nom"] as? String ?? "Yoroi Chat"
    let genre = d["type"] as? String ?? "appel"
    guard let p = fournisseur else { completion(); return }

    if genre == "fin" {
      if let u = uuid(appel), appels[u] != nil {
        p.reportCall(with: u, endedAt: nil, reason: .remoteEnded)
        emettre("fin", corps(u))
        oublier(u)
        completion()
        return
      }
      // Apple veut un appel affiché pour chaque notification VoIP : on l'affiche et on le ferme aussitôt
      let u = UUID()
      p.reportNewIncomingCall(with: u, update: miseAJour(nom)) { _ in
        p.reportCall(with: u, endedAt: nil, reason: .remoteEnded)
        completion()
      }
      return
    }
    signalerEntrant(appel: appel, conv: conv, autre: autre, nom: nom, video: d["video"] as? Bool ?? false, fini: completion)
  }

  // MARK: depuis JavaScript

  func appelSortant(appel: String, conv: String, autre: String, nom: String, video: Bool = false) {
    guard let u = uuid(appel) else { return }
    appels[u] = ["appel": appel, "conv": conv, "autre": autre]
    sortants.insert(u)
    if video { videos.insert(u) }
    let action = CXStartCallAction(call: u, handle: CXHandle(type: .generic, value: nom))
    action.isVideo = video
    controleur.request(CXTransaction(action: action)) { [weak self] erreur in
      if erreur != nil { self?.sortants.remove(u); self?.appels.removeValue(forKey: u); self?.videos.remove(u) }
      else { self?.fournisseur?.reportCall(with: u, updated: self?.miseAJour(nom, video: video) ?? CXCallUpdate()) }
    }
  }

  func connecte(appel: String) {
    guard let u = uuid(appel) else { return }
    minuteurs[u]?.invalidate()
    minuteurs.removeValue(forKey: u)
    if sortants.contains(u) { fournisseur?.reportOutgoingCall(with: u, connectedAt: Date()) }
  }

  func decrocher(appel: String) {
    guard let u = uuid(appel), appels[u] != nil, !sortants.contains(u) else { return }
    controleur.request(CXTransaction(action: CXAnswerCallAction(call: u))) { _ in }
  }

  func finir(appel: String, raison: String) {
    guard let u = uuid(appel), appels[u] != nil else { return }
    let r: CXCallEndedReason
    switch raison {
    case "manque": r = .unanswered
    case "echec", "non_verifie": r = .failed
    default: r = .remoteEnded
    }
    fournisseur?.reportCall(with: u, endedAt: nil, reason: r)
    oublier(u)
    rtc { $0.setValue(false, forKey: "isAudioEnabled") }
  }

  func hautParleur(_ oui: Bool) {
    try? AVAudioSession.sharedInstance().overrideOutputAudioPort(oui ? .speaker : .none)
  }

  // MARK: CallKit

  func providerDidReset(_ provider: CXProvider) {
    for u in Array(appels.keys) {
      emettre("raccrocher", corps(u))
      oublier(u)
    }
  }

  /// 21 novembre 2026 (Houari) : le son se règle selon le type d'appel.
  /// Appel vidéo : mode .videoChat, conseillé par Apple (haut-parleur mieux réglé).
  /// Appel audio seul : mode .voiceChat, comme avant.
  private func preparerSon(video: Bool) {
    let mode: AVAudioSession.Mode = video ? .videoChat : .voiceChat
    let s = AVAudioSession.sharedInstance()
    try? s.setCategory(.playAndRecord, mode: mode, options: [.allowBluetooth, .allowBluetoothA2DP])
    // WebRTC remet son propre réglage quand il ouvre le son : on lui donne le même mode
    rtcReglage { $0.setValue(mode.rawValue, forKey: "mode") }
  }

  func provider(_ provider: CXProvider, perform action: CXStartCallAction) {
    preparerSon(video: action.isVideo || videos.contains(action.callUUID))
    provider.reportOutgoingCall(with: action.callUUID, startedConnectingAt: Date())
    action.fulfill()
  }

  func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
    let u = action.callUUID
    minuteurs[u]?.invalidate()
    minuteurs.removeValue(forKey: u)
    preparerSon(video: videos.contains(u))
    emettre("repondre", corps(u))
    action.fulfill()
  }

  func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
    let u = action.callUUID
    if appels[u] != nil { emettre("raccrocher", corps(u)) }
    oublier(u)
    action.fulfill()
  }

  func provider(_ provider: CXProvider, perform action: CXSetMutedCallAction) {
    var c = corps(action.callUUID)
    c["muet"] = action.isMuted
    emettre("muet", c)
    action.fulfill()
  }

  func provider(_ provider: CXProvider, didActivate audioSession: AVAudioSession) {
    rtc {
      _ = $0.perform(NSSelectorFromString("audioSessionDidActivate:"), with: audioSession)
      $0.setValue(true, forKey: "isAudioEnabled")
    }
  }

  func provider(_ provider: CXProvider, didDeactivate audioSession: AVAudioSession) {
    rtc {
      _ = $0.perform(NSSelectorFromString("audioSessionDidDeactivate:"), with: audioSession)
      $0.setValue(false, forKey: "isAudioEnabled")
    }
  }

  /// RTCAudioSession de WebRTC, trouvé par son nom. Rien si WebRTC n'est pas là.
  private func rtc(_ f: (NSObject) -> Void) {
    guard let classe = NSClassFromString("RTCAudioSession") as? NSObject.Type else { return }
    let sel = NSSelectorFromString("sharedInstance")
    let objet = classe as AnyObject
    guard objet.responds(to: sel), let r = objet.perform(sel)?.takeUnretainedValue() as? NSObject else { return }
    f(r)
  }

  /// 21 novembre 2026 (Houari) : le réglage du son que WebRTC applique quand il ouvre le son
  /// (RTCAudioSessionConfiguration.webRTCConfiguration), trouvé par son nom. Rien si WebRTC n'est pas là.
  private func rtcReglage(_ f: (NSObject) -> Void) {
    guard let classe = NSClassFromString("RTCAudioSessionConfiguration") as? NSObject.Type else { return }
    let sel = NSSelectorFromString("webRTCConfiguration")
    let objet = classe as AnyObject
    guard objet.responds(to: sel), let r = objet.perform(sel)?.takeUnretainedValue() as? NSObject else { return }
    guard r.responds(to: NSSelectorFromString("setMode:")) else { return }
    f(r)
  }
}

/// Lancé au démarrage de l'app, avant tout le reste : sans ça, une notification VoIP qui réveille l'app serait perdue
public class InroAppelsDemarrage: ExpoAppDelegateSubscriber {
  public func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    InroAppelsCentre.shared.demarrer()
    return true
  }
}

public class InroAppelsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("InroAppels")

    Events("jeton", "entrant", "repondre", "raccrocher", "muet", "fin")

    OnCreate {
      InroAppelsCentre.shared.module = self
    }
    OnStartObserving {
      InroAppelsCentre.shared.ecoute = true
    }
    OnStopObserving {
      InroAppelsCentre.shared.ecoute = false
    }

    Function("disponible") { () -> Bool in
      InroAppelsCentre.shared.disponible
    }
    Function("jeton") { () -> String? in
      InroAppelsCentre.shared.jeton
    }
    Function("prendreEnAttente") { () -> [[String: Any]] in
      InroAppelsCentre.shared.prendreEnAttente()
    }
    AsyncFunction("entrant") { (appel: String, conv: String, autre: String, nom: String, video: Bool) in
      InroAppelsCentre.shared.signalerEntrant(appel: appel, conv: conv, autre: autre, nom: nom, video: video)
    }.runOnQueue(.main)
    AsyncFunction("sortant") { (appel: String, conv: String, autre: String, nom: String, video: Bool) in
      InroAppelsCentre.shared.appelSortant(appel: appel, conv: conv, autre: autre, nom: nom, video: video)
    }.runOnQueue(.main)
    AsyncFunction("connecte") { (appel: String) in
      InroAppelsCentre.shared.connecte(appel: appel)
    }.runOnQueue(.main)
    AsyncFunction("decrocher") { (appel: String) in
      InroAppelsCentre.shared.decrocher(appel: appel)
    }.runOnQueue(.main)
    AsyncFunction("finir") { (appel: String, raison: String) in
      InroAppelsCentre.shared.finir(appel: appel, raison: raison)
    }.runOnQueue(.main)
    AsyncFunction("hautParleur") { (oui: Bool) in
      InroAppelsCentre.shared.hautParleur(oui)
    }.runOnQueue(.main)
  }
}
