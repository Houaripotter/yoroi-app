import SwiftUI

// Page Entrainement : chrono combat, minuteurs de repos, seance libre, noter une seance faite.

struct EntrainementVue: View {
  @State private var routeur = Routeur.shared
  @State private var guidee = SeanceGuidee.shared

  var body: some View {
    // 29 octobre 2026 : dans un ScrollView, la liste passe sous le titre « Entraînement » au lieu de le chevaucher
    ScrollView {
    VStack(spacing: 8) {
      // 28 octobre 2026 : ta seance de musculation de l'iPhone, guidee sur la montre
      if guidee.active {
        BoutonLigne(titre: NSLocalizedString("Séance en cours", comment: ""), icone: "dumbbell.fill", couleur: Teinte.menthe) {
          routeur.ouvrir(.seanceGuidee)
        }
      }
      BoutonLigne(titre: NSLocalizedString("Chrono combat", comment: ""), icone: "timer", couleur: Teinte.peche) {
        routeur.ouvrir(.chronos)
      }
      BoutonLigne(titre: NSLocalizedString("Minuteurs", comment: ""), icone: "hourglass", couleur: Teinte.creme) {
        routeur.ouvrirMinuteurs()
      }
      // 12 décembre 2026 (Hevy 3.5.0) : tes records personnels de l'année
      BoutonLigne(titre: NSLocalizedString("Mes records", comment: ""), icone: "trophy.fill", couleur: Teinte.or) {
        routeur.ouvrir(.records)
      }
      BoutonLigne(titre: NSLocalizedString("Séance libre", comment: ""), icone: "figure.martial.arts", couleur: Teinte.menthe) {
        routeur.ouvrir(.seanceLibre)
      }
      BoutonLigne(titre: NSLocalizedString("Noter une séance", comment: ""), icone: "square.and.pencil", couleur: Teinte.texteDoux) {
        routeur.ouvrir(.noter)
      }
    }
    }
    .navigationTitle("Entraînement")
  }
}

/// Grande ligne tactile avec icone et titre.
struct BoutonLigne: View {
  var titre: String
  var icone: String
  var couleur: Color
  var action: () -> Void

  var body: some View {
    Button(action: action) {
      HStack(spacing: 10) {
        Image(systemName: icone)
          .font(.system(size: 18, weight: .semibold))
          .foregroundStyle(couleur)
          .frame(width: 26)
        Text(titre)
          .font(.system(size: 16, weight: .semibold, design: .rounded))
          .foregroundStyle(Teinte.texte)
          .lineLimit(1)
          .minimumScaleFactor(0.8)
        Spacer(minLength: 0)
      }
      .frame(maxWidth: .infinity, minHeight: 48)
      .padding(.horizontal, 10)
      .background(Teinte.carte, in: RoundedRectangle(cornerRadius: 22, style: .continuous))
    }
    .buttonStyle(.plain)
  }
}

// MARK: Liste des chronos

struct ChronoListeVue: View {
  @State private var synchro = Synchro.shared
  @State private var routeur = Routeur.shared

  var body: some View {
    List {
      ForEach(synchro.chronos) { p in
        Button {
          routeur.chemin.append(.chronoPrepa(p))
        } label: {
          VStack(alignment: .leading, spacing: 2) {
            Text(p.nom)
              .font(.system(size: 16, weight: .semibold, design: .rounded))
              .foregroundStyle(Teinte.texte)
            Text(ChronoListeVue.resume(p))
              .font(.system(size: 13, design: .rounded))
              .foregroundStyle(Teinte.texteDoux)
          }
          .frame(minHeight: 44)
        }
      }
    }
    .navigationTitle("Chrono")
  }

  /// "3 x 3 min, repos 1 min"
  static func resume(_ p: ChronoPreset) -> String {
    var t = p.rounds > 1 ? String(format: NSLocalizedString("%@ x %@", comment: ""), "\(p.rounds)", "\(Format.dureeCourte(p.roundS))") : Format.dureeCourte(p.roundS)
    if p.reposS > 0 && p.rounds > 1 { t += String(format: NSLocalizedString(", repos %@", comment: ""), "\(Format.dureeCourte(p.reposS))") }
    return t
  }
}

// MARK: Depart d'un chrono

struct ChronoPrepaVue: View {
  let preset: ChronoPreset
  @State private var rounds: Int = 0
  @State private var routeur = Routeur.shared

  var body: some View {
    VStack(spacing: 6) {
      Text(preset.nom)
        .font(.system(size: 17, weight: .semibold, design: .rounded))
        .lineLimit(1)
      HStack(spacing: 6) {
        BoutonRond(icone: "minus") { rounds = max(1, rounds - 1) }
          .disabled(rounds <= 1)
        VStack(spacing: 0) {
          Text("\(rounds)")
            .font(.chiffre(38))
          Text(rounds > 1 ? NSLocalizedString("rounds", comment: "") : NSLocalizedString("round", comment: ""))
            .font(.system(size: 12, design: .rounded))
            .foregroundStyle(Teinte.texteDoux)
        }
        .frame(minWidth: 56)
        BoutonRond(icone: "plus") { rounds = min(30, rounds + 1) }
      }
      Text(detail)
        .font(.system(size: 12, design: .rounded))
        .foregroundStyle(Teinte.texteDoux)
        .multilineTextAlignment(.center)
        .lineLimit(2)
      BoutonPlein(titre: NSLocalizedString("Démarrer", comment: ""), icone: "play.fill") {
        var p = preset
        p.rounds = rounds
        routeur.lancerChrono(p)
      }
    }
    .navigationTitle("Chrono")
    .onAppear { if rounds == 0 { rounds = preset.rounds } }
  }

  private var detail: String {
    var t = "\(Format.dureeCourte(preset.roundS))"
    if preset.reposS > 0 { t += String(format: NSLocalizedString(", repos %@", comment: ""), "\(Format.dureeCourte(preset.reposS))") }
    var p = preset
    p.rounds = max(1, rounds)
    t += String(format: NSLocalizedString(", total %@", comment: ""), "\(Format.dureeLongue(p.dureeTotaleS))")
    return t
  }
}

struct BoutonRond: View {
  var icone: String
  var action: () -> Void

  var body: some View {
    Button(action: action) {
      Image(systemName: icone)
        .font(.system(size: 16, weight: .bold))
        .frame(width: 44, height: 44)
        .background(Teinte.carte, in: Circle())
    }
    .buttonStyle(.plain)
  }
}


// MARK: - Seance guidee (28 octobre 2026, maquette Montre B, Muscu ; repensee le 12 décembre 2026, Hevy 3.5.0)

/// Ta seance de musculation de l'iPhone sur la montre.
/// Pendant l'effort : « Exercice 2 sur 5 », le nom de l'exercice, « Série 2 sur 4 » en gros avec ses pastilles,
/// la charge et les repetitions (reglables a la couronne), ton record, et Valider en grand.
/// Pendant le repos : le bord de l'ecran se vide, le temps en grand (rouge dans les 5 dernieres secondes),
/// la serie qui vient (« Exercice suivant » quand on change d'exercice), +15 s et Passer.
/// Repos arrive a zero : « 0:00 À toi » en rouge et le bord rouge, jusqu'a la serie suivante (comme l'ile de l'iPhone).
/// Record : « Record en vue » en or quand la charge reglee le battrait ; une fois valide, vibration de fete,
/// rond dore « Nouveau record ! », et « Nouveau record » en or pendant le repos qui suit.
struct SeanceGuideeVue: View {
  @State private var guidee = SeanceGuidee.shared
  @State private var synchro = Synchro.shared
  @Environment(\.isLuminanceReduced) private var veille

  /// 7 décembre 2026 (maquette « Musculation, pendant la séance ») : la couronne règle la charge ou les répétitions
  /// de la série en cours ; toucher l'un des deux chiffres choisit ce que la couronne règle.
  private enum Reglage { case charge, reps }
  @State private var reglage: Reglage = .charge
  @State private var kgRegle: Double = 0
  @State private var repsReglees: Double = 0
  /// le rond « Série validée » (vert) ou « Nouveau record » (or), montré un court instant après l'appui
  private enum Validation { case serie, record }
  @State private var validation: Validation?
  @FocusState private var couronne: Bool

  /// le repos arrive a zero reste rouge au plus 15 minutes (au dela, la seance a sans doute change de rythme)
  private static let reposFiniMax: TimeInterval = 15 * 60

  private var livres: Bool { synchro.unitesEnLivres }
  /// un cran de couronne : 2,5 kg, ou 5 lb en livres
  private var pasKg: Double { livres ? 5 * 0.45359237 : 2.5 }
  /// la série affichée : quand elle change (série faite, autre exercice), les réglages reprennent ses valeurs
  private var cleSerie: String {
    guard let e = guidee.seance?.exoCourant else { return "" }
    return "\(e.id)-\(e.faites)-\(e.kg)-\(e.reps)"
  }

  var body: some View {
    ZStack {
      Group {
        if let s = guidee.seance {
          TimelineView(.periodic(from: .now, by: veille ? 1 : 0.25)) { ctx in
            contenu(s, ctx.date)
          }
        } else {
          EcranVide(icone: "dumbbell", texte: NSLocalizedString("Lance ta séance dans Yoroi sur ton iPhone", comment: ""))
        }
      }
      if let v = validation {
        RondValide(record: v == .record)
          .transition(.opacity)
      }
    }
    .navigationTitle("")
    .onAppear { reprendreValeurs(); couronne = true }
    .onChange(of: cleSerie) { _, _ in reprendreValeurs() }
  }

  private func reprendreValeurs() {
    guard let e = guidee.seance?.exoCourant else { return }
    kgRegle = e.kg
    repsReglees = Double(e.reps)
  }

  /// ce que la couronne fait tourner
  private var valeurCouronne: Binding<Double> {
    reglage == .charge ? $kgRegle : $repsReglees
  }

  private var repsReglage: Int { Int(repsReglees.rounded()) }

  /// La charge et les repetitions reglees battraient ton record sur l'exercice en cours.
  private func recordEnVue(_ e: ExoSeanceCtx) -> Bool {
    guard let r = e.record else { return false }
    return r.battuPar(kg: kgRegle, reps: repsReglage)
  }

  private func validerSerie() {
    let kg = kgRegle > 0 ? kgRegle : nil
    let reps = repsReglees >= 1 ? repsReglage : nil
    let battu = guidee.serieFaite(kg: kg, reps: reps)
    withAnimation(.easeOut(duration: 0.15)) { validation = battu ? .record : .serie }
    DispatchQueue.main.asyncAfter(deadline: .now() + (battu ? 1.6 : 0.9)) {
      withAnimation(.easeIn(duration: 0.2)) { validation = nil }
    }
  }

  @ViewBuilder private func contenu(_ s: SeanceCtx, _ maintenant: Date) -> some View {
    let fin = s.finRepos
    let enRepos = fin.map { $0 > maintenant } ?? false
    let restant = fin.map { max(0, $0.timeIntervalSince(maintenant)) } ?? 0
    let total = Double(max(1, s.reposTotalS))
    let urgent = enRepos && restant <= 5
    let reposFini = !enRepos && !s.bouclee && (fin.map { maintenant.timeIntervalSince($0) < SeanceGuideeVue.reposFiniMax } ?? false)
    ZStack {
      if enRepos {
        AnneauBord(progression: restant / total, couleur: urgent ? Teinte.rouge : Teinte.menthe, piste: Teinte.mentheNuit, epaisseur: 7)
          .opacity(veille ? 0.55 : 1)
          .ignoresSafeArea()
      } else if reposFini {
        AnneauBord(progression: 1, couleur: Teinte.rouge, epaisseur: 5)
          .opacity(veille ? 0.45 : 0.9)
          .ignoresSafeArea()
      }
      VStack(spacing: 4) {
        if s.bouclee {
          ecranBoucle(maintenant)
        } else if enRepos {
          ecranRepos(s, restant: restant, urgent: urgent, maintenant: maintenant)
        } else {
          ecranEffort(s, reposFini: reposFini)
        }
      }
      .padding(.horizontal, 14)
      .padding(.top, 2)
      .padding(.bottom, 4)
    }
    .focusable(!enRepos && !s.bouclee)
    .focused($couronne)
    .digitalCrownRotation(
      valeurCouronne,
      from: 0,
      through: reglage == .charge ? 500 : 100,
      by: reglage == .charge ? pasKg : 1,
      sensitivity: .low,
      isContinuous: false,
      isHapticFeedbackEnabled: true
    )
  }

  // MARK: Ecrans

  @ViewBuilder private func ecranBoucle(_ maintenant: Date) -> some View {
    Spacer(minLength: 0)
    Image(systemName: guidee.recordRecent(maintenant) ? "trophy.fill" : "checkmark.circle.fill")
      .font(.system(size: 34, weight: .bold))
      .foregroundStyle(guidee.recordRecent(maintenant) ? Teinte.or : Teinte.menthe)
    Text("Séance bouclée")
      .font(.system(size: 18, weight: .heavy, design: .rounded))
    Text("Enregistre la sur ton iPhone")
      .font(.system(size: 12, weight: .bold, design: .rounded))
      .foregroundStyle(Teinte.texteDoux)
      .multilineTextAlignment(.center)
    Spacer(minLength: 0)
  }

  @ViewBuilder private func ecranRepos(_ s: SeanceCtx, restant: Double, urgent: Bool, maintenant: Date) -> some View {
    // juste apres un record : « Nouveau record » en or a la place de « Repos »
    if guidee.recordRecent(maintenant) {
      HStack(spacing: 4) {
        Image(systemName: "trophy.fill")
          .font(.system(size: 10, weight: .heavy))
        Capitales(texte: NSLocalizedString("Nouveau record", comment: ""), couleur: Teinte.or, taille: 10)
      }
      .foregroundStyle(Teinte.or)
    } else {
      Capitales(texte: NSLocalizedString("Repos", comment: ""), couleur: urgent ? Teinte.rouge : Teinte.menthe, taille: 10)
    }
    Text(Format.chrono(Int(restant.rounded(.up))))
      .font(.chiffre(52, .heavy))
      .foregroundStyle(urgent ? Teinte.rouge : Color.white)
      .monospacedDigit()
      .lineLimit(1)
      .minimumScaleFactor(0.5)
    carteRepos(s)
    Spacer(minLength: 0)
    if !veille {
      HStack(spacing: 6) {
        bouton(NSLocalizedString("+15 s", comment: ""), fond: Teinte.carte, texte: Teinte.texte) { guidee.plus15() }
        bouton(NSLocalizedString("Passer", comment: ""), fond: Teinte.menthe, texte: Teinte.mentheTexte) { guidee.passer() }
      }
    }
  }

  @ViewBuilder private func ecranEffort(_ s: SeanceCtx, reposFini: Bool) -> some View {
    if let e = s.exoCourant {
      let enVue = recordEnVue(e)
      // en haut : « 0:00 À toi » en rouge au bout du repos, sinon ou tu en es dans la seance
      if reposFini {
        HStack(alignment: .firstTextBaseline, spacing: 5) {
          Text(Format.chrono(0))
            .font(.chiffre(15, .heavy))
            .foregroundStyle(Teinte.rouge)
          Capitales(texte: NSLocalizedString("À toi", comment: ""), couleur: Teinte.rouge, taille: 10)
        }
        .accessibilityElement(children: .combine)
      } else {
        Capitales(texte: String(format: NSLocalizedString("Exercice %@ sur %@", comment: ""), "\(min(s.exos.count, max(0, s.cur) + 1))", "\(s.exos.count)"), couleur: Teinte.peche, taille: 10)
          .padding(.top, 2)
      }
      carteEffort(e, enVue: enVue)
      Spacer(minLength: 0)
      if !veille {
        bouton(NSLocalizedString("Valider", comment: ""), icone: enVue ? "trophy.fill" : "checkmark", fond: enVue ? Teinte.or : Teinte.menthe, texte: enVue ? Teinte.orTexte : Teinte.mentheTexte, hauteur: 44) { validerSerie() }
      }
    }
  }

  // MARK: Cartes

  /// La serie en cours : son nom, « Série 2 sur 4 » en gros, ses pastilles, la charge et les repetitions
  /// reglables, et ton record (en or quand la charge reglee le bat).
  private func carteEffort(_ e: ExoSeanceCtx, enVue: Bool) -> some View {
    VStack(alignment: .leading, spacing: 2) {
      Text(e.nom)
        .font(.system(size: 14, weight: .heavy, design: .rounded))
        .foregroundStyle(Teinte.texte)
        .lineLimit(1)
        .minimumScaleFactor(0.6)
      Text(String(format: NSLocalizedString("Série %@ sur %@", comment: ""), "\(min(e.total, e.faites + 1))", "\(e.total)"))
        .font(.system(size: 19, weight: .heavy, design: .rounded))
        .foregroundStyle(Color.white)
        .lineLimit(1)
        .minimumScaleFactor(0.6)
      Segments(total: e.total, faits: e.faites, enCours: enVue ? Teinte.or : Teinte.bleu, couleurFaits: Teinte.menthe, hauteur: 4, ecart: 3)
        .padding(.bottom, 2)
      // 7 décembre 2026 : charge et répétitions réglables, celle choisie est soulignée
      HStack(alignment: .firstTextBaseline, spacing: 6) {
        Button { reglage = .charge; couronne = true } label: {
          Text(kgRegle > 0 ? "\(Format.poidsCourt(kgRegle, livres: livres)) \(Format.symbole(livres: livres))" : NSLocalizedString("Poids du corps", comment: ""))
            .font(.chiffre(kgRegle > 0 ? 22 : 13, .heavy))
            .foregroundStyle(couleurReglage(.charge, enVue: enVue))
            .padding(.bottom, 2)
            .overlay(alignment: .bottom) {
              if reglage == .charge { Capsule().fill(couleurReglage(.charge, enVue: enVue)).frame(height: 2) }
            }
        }
        .buttonStyle(.plain)
        .accessibilityLabel(NSLocalizedString("Régler la charge avec la couronne", comment: ""))
        Button { reglage = .reps; couronne = true } label: {
          Text("× \(repsReglage)")
            .font(.chiffre(16, .heavy))
            .foregroundStyle(couleurReglage(.reps, enVue: enVue))
            .padding(.bottom, 2)
            .overlay(alignment: .bottom) {
              if reglage == .reps { Capsule().fill(couleurReglage(.reps, enVue: enVue)).frame(height: 2) }
            }
        }
        .buttonStyle(.plain)
        .accessibilityLabel(NSLocalizedString("Régler les répétitions avec la couronne", comment: ""))
      }
      .lineLimit(1)
      .minimumScaleFactor(0.6)
      ligneRecord(e.record, enVue: enVue)
    }
    .padding(.horizontal, 11)
    .padding(.vertical, 7)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(enVue ? Teinte.orNuit : Teinte.carte, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
    .overlay {
      RoundedRectangle(cornerRadius: 20, style: .continuous)
        .stroke(Teinte.or, lineWidth: 1.5)
        .opacity(enVue ? 0.9 : 0)
    }
    .animation(.easeOut(duration: 0.2), value: enVue)
  }

  /// Le chiffre choisi pour la couronne en peche (or quand il bat ton record), l'autre en gris.
  private func couleurReglage(_ r: Reglage, enVue: Bool) -> Color {
    guard reglage == r else { return Teinte.texteDoux }
    return enVue ? Teinte.or : Teinte.peche
  }

  /// « Record : 80 kg », ou « Record en vue » en or. Rien sans historique sur l'exercice.
  @ViewBuilder private func ligneRecord(_ r: RecordExoCtx?, enVue: Bool) -> some View {
    if let r, r.kg > 0 || enVue {
      HStack(spacing: 3) {
        Image(systemName: enVue ? "trophy.fill" : "trophy")
          .font(.system(size: 9, weight: .heavy))
        Text(enVue ? NSLocalizedString("Record en vue", comment: "") : String(format: NSLocalizedString("Record : %@", comment: ""), "\(Format.poidsCourt(r.kg, livres: livres)) \(Format.symbole(livres: livres))"))
          .font(.system(size: 11, weight: .bold, design: .rounded))
          .lineLimit(1)
          .minimumScaleFactor(0.7)
      }
      .foregroundStyle(enVue ? Teinte.or : Teinte.texteDoux)
    }
  }

  /// Pendant le repos : la serie qui vient. « Exercice suivant » en vert quand on change d'exercice.
  @ViewBuilder private func carteRepos(_ s: SeanceCtx) -> some View {
    if let e = s.exoCourant {
      let nouvelExo = e.faites == 0 && s.exos.contains(where: { $0.faites > 0 })
      VStack(alignment: .leading, spacing: 3) {
        HStack(spacing: 4) {
          if nouvelExo {
            Image(systemName: "arrow.right.circle.fill")
              .font(.system(size: 10, weight: .heavy))
              .foregroundStyle(Teinte.menthe)
          }
          Capitales(texte: nouvelExo ? NSLocalizedString("Exercice suivant", comment: "") : NSLocalizedString("Ensuite", comment: ""), couleur: nouvelExo ? Teinte.menthe : Teinte.texteDoux, taille: 9)
        }
        Text(e.nom)
          .font(.system(size: 14, weight: .heavy, design: .rounded))
          .foregroundStyle(Color.white)
          .lineLimit(1)
          .minimumScaleFactor(0.6)
        HStack(spacing: 6) {
          Text(String(format: NSLocalizedString("Série %@ sur %@", comment: ""), "\(min(e.total, e.faites + 1))", "\(e.total)"))
            .font(.system(size: 10, weight: .heavy, design: .rounded))
            .foregroundStyle(Teinte.texteDoux)
            .lineLimit(1)
            .fixedSize()
          Segments(total: e.total, faits: e.faites, enCours: Teinte.bleu, couleurFaits: Teinte.menthe, hauteur: 4, ecart: 3)
        }
        if e.kg > 0 || e.reps > 0 {
          HStack(alignment: .firstTextBaseline, spacing: 4) {
            if e.kg > 0 {
              Text("\(Format.poidsCourt(e.kg, livres: livres)) \(Format.symbole(livres: livres))")
                .font(.chiffre(21, .heavy))
            }
            if e.reps > 0 {
              Text("× \(e.reps)")
                .font(.chiffre(15, .heavy))
            }
          }
          .foregroundStyle(Teinte.peche)
          .lineLimit(1)
          .minimumScaleFactor(0.6)
        }
      }
      .padding(.horizontal, 11)
      .padding(.vertical, 8)
      .frame(maxWidth: .infinity, alignment: .leading)
      .background(Teinte.carte, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
    }
  }

  private func bouton(_ titre: String, icone: String? = nil, fond: Color, texte: Color, hauteur: CGFloat = 40, action: @escaping () -> Void) -> some View {
    Button(action: action) {
      HStack(spacing: 5) {
        if let icone { Image(systemName: icone).font(.system(size: 14, weight: .heavy)) }
        Text(titre)
          .font(.system(size: 15, weight: .heavy, design: .rounded))
          .lineLimit(1)
          .minimumScaleFactor(0.7)
      }
      .foregroundStyle(texte)
      .frame(maxWidth: .infinity, minHeight: hauteur)
      .background(fond, in: Capsule())
      .contentShape(Capsule())
    }
    .buttonStyle(StyleAppui())
  }
}


/// 7 décembre 2026 (Houari : « un bouton qui devient un rond avec le valider ») : après Valider, un rond vert
/// avec la coche arrive avec un petit rebond, comme dans l'app iPhone, puis laisse place au repos.
/// 12 décembre 2026 : record battu, le rond est dore avec un trophee et « Nouveau record ! ».
private struct RondValide: View {
  let record: Bool
  @State private var echelle: CGFloat = 0.5
  @State private var coche: CGFloat = 0

  init(record: Bool = false) {
    self.record = record
  }

  var body: some View {
    let couleur = record ? Teinte.or : Teinte.menthe
    ZStack {
      Color.black.opacity(0.88).ignoresSafeArea()
      VStack(spacing: 8) {
        ZStack {
          Circle()
            .fill(couleur)
            .frame(width: 92, height: 92)
            .shadow(color: couleur.opacity(record ? 0.7 : 0.45), radius: record ? 20 : 14)
          Image(systemName: record ? "trophy.fill" : "checkmark")
            .font(.system(size: record ? 38 : 40, weight: .heavy))
            .foregroundStyle(record ? Teinte.orTexte : Teinte.mentheTexte)
            .scaleEffect(coche)
        }
        .scaleEffect(echelle)
        Text(record ? NSLocalizedString("Nouveau record !", comment: "") : NSLocalizedString("Série validée", comment: ""))
          .font(.system(size: 16, weight: .heavy, design: .rounded))
          .foregroundStyle(record ? Teinte.or : Color.white)
      }
    }
    .accessibilityElement(children: .combine)
    .onAppear {
      withAnimation(.spring(response: 0.3, dampingFraction: 0.6)) { echelle = 1 }
      withAnimation(.spring(response: 0.35, dampingFraction: 0.5).delay(0.1)) { coche = 1 }
    }
  }
}

// MARK: - Mes records de l'annee (12 décembre 2026, reprise de Hevy 3.5.0)

/// Tes records personnels de l'annee en cours, envoyes par l'iPhone (lib/v2/montre/recordsMontre.ts) :
/// pour chaque exercice, ta serie la plus lourde de l'annee, la plus recente d'abord. Le trophee plein
/// marque un record qui bat aussi toutes les annees d'avant.
struct RecordsAnneeVue: View {
  @State private var synchro = Synchro.shared

  private var livres: Bool { synchro.unitesEnLivres }

  var body: some View {
    Group {
      if let r = synchro.contexte.records, !r.liste.isEmpty {
        ScrollView {
          VStack(alignment: .leading, spacing: 6) {
            enTete(r)
            ForEach(Array(r.liste.enumerated()), id: \.offset) { _, l in
              ligne(l)
            }
            if r.total > r.liste.count {
              Text(String(format: NSLocalizedString("Et %@ autres dans Yoroi sur ton iPhone", comment: ""), "\(r.total - r.liste.count)"))
                .font(.system(size: 12, weight: .semibold, design: .rounded))
                .foregroundStyle(Teinte.texteDoux)
                .padding(.top, 2)
            }
          }
          .padding(.horizontal, 4)
        }
      } else {
        EcranVide(icone: "trophy", texte: NSLocalizedString("Tes records de l'année arrivent avec ta prochaine séance", comment: ""))
      }
    }
    .navigationTitle(NSLocalizedString("Records", comment: ""))
  }

  private func enTete(_ r: RecordsAnneeCtx) -> some View {
    VStack(alignment: .leading, spacing: 0) {
      Capitales(texte: String(format: NSLocalizedString("Mes records %@", comment: ""), "\(r.annee)"), couleur: Teinte.or, taille: 10)
      HStack(alignment: .firstTextBaseline, spacing: 5) {
        Text("\(r.total)")
          .font(.chiffre(34, .heavy))
          .foregroundStyle(Teinte.or)
        Text(r.total > 1 ? NSLocalizedString("records cette année", comment: "") : NSLocalizedString("record cette année", comment: ""))
          .font(.system(size: 12, weight: .bold, design: .rounded))
          .foregroundStyle(Teinte.texteDoux)
          .lineLimit(2)
          .minimumScaleFactor(0.8)
      }
    }
    .padding(.bottom, 2)
    .accessibilityElement(children: .combine)
  }

  private func ligne(_ l: RecordAnneeCtx) -> some View {
    HStack(alignment: .center, spacing: 8) {
      ZStack {
        Circle()
          .fill(l.absolu ? Teinte.or : Teinte.orNuit)
          .frame(width: 28, height: 28)
        Image(systemName: "trophy.fill")
          .font(.system(size: 12, weight: .bold))
          .foregroundStyle(l.absolu ? Teinte.orTexte : Teinte.or)
      }
      VStack(alignment: .leading, spacing: 1) {
        Text(l.nom)
          .font(.system(size: 13, weight: .heavy, design: .rounded))
          .foregroundStyle(Teinte.texte)
          .lineLimit(2)
          .minimumScaleFactor(0.8)
        Text("\(Format.poidsCourt(l.kg, livres: livres)) \(Format.symbole(livres: livres)) × \(l.reps)")
          .font(.chiffre(18, .heavy))
          .foregroundStyle(Teinte.or)
          .lineLimit(1)
          .minimumScaleFactor(0.7)
        HStack(spacing: 4) {
          Text(Format.jourCourt(l.date))
            .font(.system(size: 11, weight: .semibold, design: .rounded))
            .foregroundStyle(Teinte.texteDoux)
          if l.absolu {
            Capitales(texte: NSLocalizedString("Meilleur à vie", comment: ""), couleur: Teinte.or, taille: 8)
          }
        }
      }
      Spacer(minLength: 0)
    }
    .padding(.horizontal, 9)
    .padding(.vertical, 8)
    .background(Teinte.carte, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    .accessibilityElement(children: .combine)
  }
}
