#!/usr/bin/env python3
# Branchement à la main des textes français encore écrits en dur (7 novembre 2026).
# Chaque remplacement doit trouver exactement le nombre d'occurrences attendu, sinon rien n'est écrit.
import re, sys, os

E = []  # (fichier, ancien, nouveau, nombre)
def r(f, a, b, n=1): E.append((f, a, b, n))

# écrans
r('app/(tabs)/dojo.tsx', ": 'sommet atteint'}", ": traduire('sommet atteint')}")
r('app/backup-history.tsx', "${formatSize(b.size)}, version ${b.version}`", "${formatSize(b.size)}, ${traduire('version {0}', b.version)}`")
r('app/backup-history.tsx', "${formatSize(preview.size)}, version ${preview.version}`", "${formatSize(preview.size)}, ${traduire('version {0}', preview.version)}`")
r('app/balance-photo.tsx', "accessibilityLabel={`Garder ${p.label}`}", "accessibilityLabel={traduire('Garder {0}', p.label)}")
r('app/balance-photo.tsx', "? `Remplacer ${p.old}`", "? traduire('Remplacer {0}', p.old)")
r('app/charge.tsx', "name: 'Au dessus de ton habitude'", "name: traduire('Au dessus de ton habitude')")
r('app/combat-analytics.tsx', "{`drilling, ${plural(ratio.drilling, traduire('séance'))}`}", "{traduire('drilling, {0}', plural(ratio.drilling, traduire('séance')))}")
r('app/combat-analytics.tsx', "{`sparring, ${plural(ratio.sparring, traduire('séance'))}`}", "{traduire('sparring, {0}', plural(ratio.sparring, traduire('séance')))}")
r('app/combat-timer.tsx', "? `Contre ${config.partnerName.trim()}`", "? traduire('Contre {0}', config.partnerName.trim())")
r('app/competition-detail.tsx', "{` contre ${c.adversaire_nom}`}", "{traduire(' contre {0}', c.adversaire_nom)}")
r('app/competition-detail.tsx', "{`Bilan : ${plural(wins, 'victoire')}, ${plural(losses, traduire('défaite'))}.`}", "{traduire('Bilan : {0}, {1}.', plural(wins, traduire('victoire')), plural(losses, traduire('défaite')))}")
r('app/competition-detail.tsx', "extra.ceinture ? `ceinture ${beltLabel(extra.ceinture).toLowerCase()}` : ''", "extra.ceinture ? traduire('ceinture {0}', beltLabel(extra.ceinture).toLowerCase()) : ''")
r('app/drill-tracker.tsx', ": `Palier ${STEPS} atteint`", ": traduire('Palier {0} atteint', STEPS)")
r('app/game-plan.tsx', "? `Plan contre ${params.partnerName}`", "? traduire('Plan contre {0}', params.partnerName)")
r('app/game-plan.tsx', "item.partner ? `contre ${item.partner}` : null", "item.partner ? traduire('contre {0}', item.partner) : null")
r('app/health-connect.tsx', "diagnosing ? 'Diagnostic en cours'", "diagnosing ? traduire('Diagnostic en cours')")
r('app/health-connect.tsx', "askingMore ? 'Autorisation en cours'", "askingMore ? traduire('Autorisation en cours')")
r('app/health-connect.tsx', "watchSyncing ? 'Envoi en cours'", "watchSyncing ? traduire('Envoi en cours')")
r('app/health-connect.tsx', "title={`Ouvrir ${provider}`}", "title={traduire('Ouvrir {0}', provider)}")
r('app/health-connect.tsx', "label: `${provider} disponible`", "label: traduire('{0} disponible', provider)")
r('app/import-csv.tsx', "title={row.preview || `Ligne ${row.lineNumber}`}", "title={row.preview || traduire('Ligne {0}', row.lineNumber)}")
r('app/import-csv.tsx', "title={`Ligne ${row.lineNumber}, ${ADV_LABELS[row.type as CSVRowType] ?? 'type inconnu'}`}", "title={traduire('Ligne {0}, {1}', row.lineNumber, ADV_LABELS[row.type as CSVRowType] ?? traduire('type inconnu'))}")
r('app/mat-time.tsx', "label={`en ${monthLong(new Date().getMonth())}`}", "label={traduire('en {0}', monthLong(new Date().getMonth()))}")
r('app/match-tracker.tsx', "${a.points ? `, ${a.points} points` : ''}", "${a.points ? traduire(', {0} points', a.points) : ''}")
r('app/notification-center.tsx', "{`${g.list.length} notification${g.list.length > 1 ? 's' : ''}`}", "{traduirePluriel(g.list.length, g.list.length > 1, '{0} notification', '{0} notifications', g.list.length)}")
r('app/partners.tsx', "`${item.instagram.length} comptes Instagram`", "traduirePluriel(item.instagram.length, item.instagram.length > 1, '{0} compte Instagram', '{0} comptes Instagram', item.instagram.length)")
r('app/quick-log.tsx', "accessibilityLabel={`Retirer ${l.label}`}", "accessibilityLabel={traduire('Retirer {0}', l.label)}")
r('app/quick-log.tsx', "note={pace ? `allure ${form.paceSaid ? '' : traduire('calculée ')}${pace}` : undefined}", "note={pace ? traduire('allure {0}{1}', form.paceSaid ? '' : traduire('calculée '), pace) : undefined}")
r('app/quick-log.tsx', "accessibilityLabel={`Vider : ${label}`}", "accessibilityLabel={traduire('Vider : {0}', label)}")
r('app/quick-log.tsx', "ex.missing?.length ? `à compléter : ${ex.missing.map((m) => (m === 'sets' ? 'séries' : m === 'reps' ? 'répétitions' : 'charge')).join(', ')}` : ''", "ex.missing?.length ? traduire('à compléter : {0}', ex.missing.map((m) => (m === 'sets' ? traduire('séries') : m === 'reps' ? traduire('répétitions') : traduire('charge'))).join(', ')) : ''")
r('app/quick-log.tsx', "accessibilityLabel={`Retirer ${ex.name}`}", "accessibilityLabel={traduire('Retirer {0}', ex.name)}")
r('app/quick-log.tsx', "label={ex.max ? 'reps (max)' : 'reps'}", "label={ex.max ? traduire('reps (max)') : traduire('reps')}")
r('app/quick-log.tsx', "label={ex.load === 'pdc' ? 'lest kg' : 'kg'}", "label={ex.load === 'pdc' ? traduire('lest kg') : 'kg'}")
r('app/quick-log.tsx', "accessibilityLabel={`Retirer ${t.label}`}", "accessibilityLabel={traduire('Retirer {0}', t.label)}")
r('app/records.tsx', "{lastStamp ? `Dernier record, ${longDate(lastStamp.date)}`", "{lastStamp ? traduire('Dernier record, {0}', longDate(lastStamp.date))")
r('app/records.tsx', "? `Surtout : ${combat.submissions[0].technique.trim().charAt(0).toUpperCase()}${combat.submissions[0].technique.trim().slice(1)}` : undefined", "? traduire('Surtout : {0}', `${combat.submissions[0].technique.trim().charAt(0).toUpperCase()}${combat.submissions[0].technique.trim().slice(1)}`) : undefined")
r('app/sante/montre.tsx', "ANDROID ? 'Via Health Connect'", "ANDROID ? traduire('Via Health Connect')")
r('app/seance/index.tsx', "over: `Comme ${relativeDay(last.date)}`,", "over: traduire('Comme {0}', relativeDay(last.date)),")
r('app/seance/index.tsx', "last.duration_minutes ? `, environ ${fmtMinutes(last.duration_minutes)}` : ''", "last.duration_minutes ? traduire(', environ {0}', fmtMinutes(last.duration_minutes)) : ''")
r('app/seance/index.tsx', "sync === 'busy' ? 'Synchro en cours...'", "sync === 'busy' ? traduire('Synchro en cours...')")
r('app/settings/courbes.tsx', "{`Style ${style.id}, ${style.nom}`}", "{traduire('Style {0}, {1}', style.id, traduire(style.nom))}")
r('app/settings/courbes.tsx', "value={`Style ${style.id}`}", "value={traduire('Style {0}', style.id)}")
r('app/settings/donnees.tsx', "{Platform.OS === 'ios' ? '2. Autorisations' : '1. Autorisations'}", "{Platform.OS === 'ios' ? traduire('2. Autorisations') : traduire('1. Autorisations')}")
r('app/settings/index.tsx', "? 'Health Connect, montre, balance'", "? traduire('Health Connect, montre, balance')")
r('app/settings/style.tsx', "{`Style ${styleCourbe.id}, ${styleCourbe.nom.toLowerCase()}, ${couleur.nom.toLowerCase()}`}", "{traduire('Style {0}, {1}, {2}', styleCourbe.id, traduire(styleCourbe.nom).toLowerCase(), traduire(couleur.nom).toLowerCase())}")
r('app/settings/style.tsx', "accessibilityLabel={`Style ${s.id}, ${s.nom}`}", "accessibilityLabel={traduire('Style {0}, {1}', s.id, traduire(s.nom))}")
r('app/settings/style.tsx', "{`Style ${s.id}`}", "{traduire('Style {0}', s.id)}")
r('app/sleep-detail.tsx', "{` bpm, moyenne ${coeur ? coeur.moy : Math.round(fcStockee!.avg)}`}", "{traduire(' bpm, moyenne {0}', coeur ? coeur.moy : Math.round(fcStockee!.avg))}")
r('app/sleep-detail.tsx', "{`Source : ${n.source}${", "{`${traduire('Source : {0}', n.source)}${")
r('app/sleep.tsx', "(stats.trend === 'improving' ? 'en hausse' : stats.trend === 'declining' ? 'en baisse' : 'stable') : 'stable'} label=\"tendance\"", "(stats.trend === 'improving' ? traduire('en hausse') : stats.trend === 'declining' ? traduire('en baisse') : traduire('stable')) : traduire('stable')} label={traduire('tendance')}")
r('app/sparring-ranking.tsx', "l: 'En progression' }", "l: traduire('En progression') }")
r('app/sparring-ranking.tsx', "l: 'En baisse' }", "l: traduire('En baisse') }")
r('app/timer.tsx', "title: `${p.rounds} efforts`", "title: traduire('{0} efforts', p.rounds)")
r('app/workout-detail.tsx', "{'  superset'}", "{traduire('  superset')}")
r('app/workout-detail.tsx', "? `Air, ${traduire(details.airQualityCategory).toLowerCase()}`", "? traduire('Air, {0}', traduire(details.airQualityCategory).toLowerCase())")
r('app/dojo/sceaux.tsx', "latest[0].earnedAt ? `, le ${formatDay(latest[0].earnedAt)}` : ''", "latest[0].earnedAt ? traduire(', le {0}', formatDay(latest[0].earnedAt)) : ''")
r('app/transformation.tsx', "days >= 21 ? `, ${days} jours` : ''", "days >= 21 ? traduirePluriel(days, days > 1, ', {0} jour', ', {0} jours', days) : ''")
r('app/(tabs)/seances.tsx', "filter.kind === 'sport' ? `de ${filterLabel}` : filterLabel", "filter.kind === 'sport' ? traduire('de {0}', filterLabel) : filterLabel")

# composants
r('components/BackupFaqAccordion.tsx', "accessibilityLabel={`Question : ${item.q}`}", "accessibilityLabel={traduire('Question : {0}', item.q)}")
r('components/BackupStatusHeader.tsx', "{lastBackup ? `Dernier backup ${formatRelative(lastBackup)}`", "{lastBackup ? traduire('Dernier backup {0}', formatRelative(lastBackup))")
r('components/RatingPopup.tsx', "{t('rating.greeting') || 'Salut Champion !'}", "{t('rating.greeting') || traduire('Salut Champion !')}")
r('components/SafetyBackupRestoreButton.tsx', "{restoring ? 'Restauration…'", "{restoring ? traduire('Restauration…')")
r('components/social-cards/DuelCard.tsx', "{`Arme : ${topMethodGiven}`}", "{traduire('Arme : {0}', topMethodGiven)}")
r('components/social-cards/UniversalShareCard.tsx', ": distNum >= 21.1 ? 'SEMI MARATHON'", ": distNum >= 21.1 ? traduire('SEMI MARATHON')")
r('components/social-cards/UniversalShareCard.tsx', "yearlyObjective ? ` SUR ${yearlyObjective}` : ''", "yearlyObjective ? traduire(' SUR {0}', yearlyObjective) : ''")
r('components/social-cards/WeeklyRecapCard.tsx', "{`NIV. ${userLevel}`}", "{traduire('NIV. {0}', userLevel)}", 2)
r('components/social-cards/YearCounterCard.tsx', ": 'Meilleur streak'}", ": traduire('Meilleur streak')}")
V = 'components/yoroi/v2/'
r(V+'accueil/Blocs.tsx', "accessibilityLabel={record ? `Dernier record : ${sansTiret(record.exercise)}`", "accessibilityLabel={record ? traduire('Dernier record : {0}', sansTiret(record.exercise))")
r(V+'accueil/Blocs.tsx', "{`Dernier record, ${relativeDay(record.date)}`}", "{traduire('Dernier record, {0}', relativeDay(record.date))}")
r(V+'accueil/CarteSante.tsx', "label: `Ouvrir ${app}`", "label: traduire('Ouvrir {0}', app)")
r(V+'accueil/Today.tsx', "[n > 0 ? `${n} exercice${n > 1 ? 's' : ''}` : null, dur > 0 ? `environ ${formatDuration(dur)}` : null]", "[n > 0 ? traduirePluriel(n, n > 1, '{0} exercice', '{0} exercices', n) : null, dur > 0 ? traduire('environ {0}', formatDuration(dur)) : null]")
r(V+'accueil/CartePoids.tsx', "plan.torii ? `, date du cap le ${jourCourt(plan.torii)}` : ''", "plan.torii ? traduire(', date du cap le {0}', jourCourt(plan.torii)) : ''", 2)
r(V+'accueil/Grille.tsx', "d !== null ? `, ${d < 0 ? 'moins' : 'plus'} ${cm(Math.abs(d))} au total` : ''", "d !== null ? (d < 0 ? traduire(', moins {0} au total', cm(Math.abs(d))) : traduire(', plus {0} au total', cm(Math.abs(d)))) : ''")
r(V+'bilan/AvisFeuille.tsx', "'Google Play' : 'l’App Store')", "'Google Play' : traduire('l’App Store'))")
r(V+'carnet/EntrySheet.tsx', "{`effort ${e.rpe}`}", "{traduire('effort {0}', e.rpe)}")
r(V+'carnet/EntrySheet.tsx', "accessibilityLabel={`Effort ${v}`}", "accessibilityLabel={traduire('Effort {0}', v)}")
r(V+'carnet/RecordShareSheet.tsx', "f === 'story' ? 'Format story'", "f === 'story' ? traduire('Format story')")
r(V+'carnet/RecordShareSheet.tsx', "accessibilityLabel={`Fond ${f.label}`}", "accessibilityLabel={traduire('Fond {0}', f.label)}")
r(V+'carnet/RecordsView.tsx', "{`Dernier record battu, ${relative(lb.date)}`}", "{traduire('Dernier record battu, {0}', relative(lb.date))}")
r(V+'carnet/RecordsView.tsx', "accessibilityLabel={`${name}, record ${perfText(b, s.pr)}${s.beaten ? ', record battu' : ''}`}", "accessibilityLabel={traduire('{0}, record {1}{2}', name, perfText(b, s.pr), s.beaten ? traduire(', record battu') : '')}")
r(V+'carnet/RecordsView.tsx', "{`${s.count} perfs`}", "{traduirePluriel(s.count, s.count > 1, '{0} perf', '{0} perfs', s.count)}")
r(V+'carnet/RecordsView.tsx', "? `Record battu ${relative(s.pr.date)}`", "? traduire('Record battu {0}', relative(s.pr.date))")
r(V+'carnet/chrono/setup.tsx', "accessibilityLabel={`Reprendre : ${resume}`}", "accessibilityLabel={traduire('Reprendre : {0}', resume)}")
r(V+'carnet/tabs/AlluresView.tsx', "{`${p.count} sortie${p.count > 1 ? 's' : ''}`}", "{traduirePluriel(p.count, p.count > 1, '{0} sortie', '{0} sorties', p.count)}")
r(V+'carnet/tabs/CompetitionsView.tsx', "{`Contre ${last.adversaire_nom ?? traduire('un adversaire')}`}", "{traduire('Contre {0}', last.adversaire_nom ?? traduire('un adversaire'))}")
r(V+'carnet/tabs/ProgressionView.tsx', "{`${l.entries.length} perf${l.entries.length > 1 ? 's' : ''}${", "{`${traduirePluriel(l.entries.length, l.entries.length > 1, '{0} perf', '{0} perfs', l.entries.length)}${")
r(V+'carnet/tabs/ProgressionView.tsx', ": l.trend === 'down' ? 'En baisse' : 'Stable'}", ": l.trend === 'down' ? traduire('En baisse') : traduire('Stable')}")
r(V+'carnet/tabs/SparringParts.tsx', "accessibilityLabel={`${p.name}, place ${ranks[i]}`}", "accessibilityLabel={traduire('{0}, place {1}', p.name, ranks[i])}")
r(V+'carnet/tabs/SparringParts.tsx', "text={`${p.submissionsTaken} subies`}", "text={traduirePluriel(p.submissionsTaken, p.submissionsTaken > 1, '{0} subie', '{0} subies', p.submissionsTaken)}")
r(V+'carnet/tabs/SparringParts.tsx', "{`Dernier sparring ${relative(p.lastSession)}`}", "{traduire('Dernier sparring {0}', relative(p.lastSession))}")
r(V+'carnet/tabs/SparringView.tsx', "{`record ${streak.best}`}", "{traduire('record {0}', streak.best)}")
r(V+'carnet/tabs/SparringView.tsx', "{`${s.taken} subie${s.taken > 1 ? 's' : ''}`}", "{traduirePluriel(s.taken, s.taken > 1, '{0} subie', '{0} subies', s.taken)}")
r(V+'carnet/tabs/StationsView.tsx', "{`${l.total} perf${l.total > 1 ? 's' : ''}, ${shortDate(l.best!.date)}`}", "{traduirePluriel(l.total, l.total > 1, '{0} perf, {1}', '{0} perfs, {1}', l.total, shortDate(l.best!.date))}")
r(V+'carnet/tabs/VoiesView.tsx', "{`${d.count} voie${d.count > 1 ? 's' : ''}`}", "{traduirePluriel(d.count, d.count > 1, '{0} voie', '{0} voies', d.count)}")
r(V+'charts/CourbePoids.tsx', "${p.week ? ', moyenne' : ''}", "${p.week ? traduire(', moyenne') : ''}")
r(V+'charts/CourbePoids.tsx', "{'torii, '}", "{traduire('torii, ')}")
r(V+'combat/partner/PartnerDetail.tsx', "content: `Objectif atteint : ${p.activeGoal?.text ?? ''}`", "content: traduire('Objectif atteint : {0}', p.activeGoal?.text ?? '')")
r(V+'combat/partner/sections.tsx', "sub={`${badges.length} contre ${p.name}`}", "sub={traduire('{0} contre {1}', badges.length, p.name)}")
r(V+'combat/ui.tsx', "accessibilityLabel={`Retirer ${it}`}", "accessibilityLabel={traduire('Retirer {0}', it)}")
r(V+'competition/ObjectivesTab.tsx', "accessibilityLabel={`Marquer ${o.title} comme atteint`}", "accessibilityLabel={traduire('Marquer {0} comme atteint', o.title)}")
r(V+'competition/ObjectivesTab.tsx', "type === 'weight' ? 'Ex : Atteindre 75 kg'", "type === 'weight' ? traduire('Ex : Atteindre 75 kg')")
r(V+'competition/ObjectivesTab.tsx', "placeholder={type === 'travel' ? 'Ex : Tokyo, Japon' : 'Ville, pays'}", "placeholder={type === 'travel' ? traduire('Ex : Tokyo, Japon') : traduire('Ville, pays')}")
r(V+'competition/Savoir.tsx', "                    {content.sourceName}\n", "                    {traduire(content.sourceName)}\n")
r(V+'competition/WeighIn.tsx', ": `${categorie}, ${formatKg(poidsMax!)} kg max`)", ": traduire('{0}, {1} kg max', categorie, formatKg(poidsMax!)))")
r(V+'dojo/Aujourdhui.tsx', "(coffre.grand ? 'Grand coffre ouvert' : 'Coffre ouvert')", "(coffre.grand ? traduire('Grand coffre ouvert') : traduire('Coffre ouvert'))")
r(V+'dojo/Bienvenue.tsx', "plural(summary.records, 'record personnel', 'records personnels')", "plural(summary.records, traduire('record personnel'), traduire('records personnels'))")
r(V+'dojo/Bienvenue.tsx', "plural(summary.badges, 'ancien badge', 'anciens badges')", "plural(summary.badges, traduire('ancien badge'), traduire('anciens badges'))")
r(V+'dojo/Celebration.tsx', "accessibilityLabel={`Sceau ${nomSceau(s, u)}`}", "accessibilityLabel={traduire('Sceau {0}', nomSceau(s, u))}")
r(V+'dojo/OuvertureCoffre.tsx', "accessibilityLabel={ouvert ? 'Coffre ouvert'", "accessibilityLabel={ouvert ? traduire('Coffre ouvert')")
r(V+'nuit/Periodes.tsx', "accessibilityLabel={`Vue ${NOM[p]}`}", "accessibilityLabel={traduire('Vue {0}', NOM[p])}")
r(V+'nuit/BarresMinMax.tsx', ": `${fmt(choisi.min)} à ${fmt(choisi.max)}`", ": traduire('{0} à {1}', fmt(choisi.min), fmt(choisi.max))")
r(V+'objectifs/GoalsChecklist.tsx', ": `${g.title}. Marquer comme atteint`}", ": traduire('{0}. Marquer comme atteint', g.title)}")
r(V+'objectifs/GoalsChecklist.tsx', "{`En cours, ${active.length}`}", "{traduire('En cours, {0}', active.length)}")
r(V+'objectifs/GoalsChecklist.tsx', "{`Atteints, ${done.length}`}", "{traduire('Atteints, {0}', done.length)}")
r(V+'onboarding/Moment.tsx', "? `Touche ${freq === 1 ? traduire('ton jour') : traduire(\"tes {0} jours\", freq)}.`", "? traduire('Touche {0}.', freq === 1 ? traduire('ton jour') : traduire(\"tes {0} jours\", freq))")
r(V+'photos/CarteAvantApres.tsx', ": `en ${dureeTexte(days)}`}", ": traduire('en {0}', dureeTexte(days))}")
r(V+'progres/AnneeSection.tsx', "? `, en cours ${streaks.current}`", "? traduire(', en cours {0}', streaks.current)")
r(V+'progres/CourbePrevision.tsx', "? `. Ta ligne arrive à ${poidsTexte(prev.cap, unite)} au torii, le ${jourCourt(prev.torii)}` : ''", "? traduire('. Ta ligne arrive à {0} au torii, le {1}', poidsTexte(prev.cap, unite), jourCourt(prev.torii)) : ''")
r(V+'progres/HealthNutritionCards.tsx', "sub: compet.poids_max ? `${compet.nom}, ${num(compet.poids_max, 1)} kg maximum.` : `${compet.nom}.`", "sub: compet.poids_max ? traduire('{0}, {1} kg maximum.', compet.nom, num(compet.poids_max, 1)) : `${compet.nom}.`")
r(V+'progres/HealthNutritionCards.tsx', "value: `IMC ${num(bmi, 1, false)}`", "value: traduire('IMC {0}', num(bmi, 1, false))")
r(V+'progres/TrainingCharts.tsx', "? `${sub}, en moyenne ${format(avg)}`", "? traduire('{0}, en moyenne {1}', sub, format(avg))")
r(V+'sante/Hub.tsx', "{p.baseline ? `${p.delta}, moyenne ${p.baseline}` : p.delta}", "{p.baseline ? traduire('{0}, moyenne {1}', p.delta, p.baseline) : p.delta}")
r(V+'seance/Details.tsx', "accessibilityLabel={`Club ${cl.name}`}", "accessibilityLabel={traduire('Club {0}', cl.name)}")
r(V+'seance/Details.tsx', ": 'Parc, plage, stade, facultatif'}", ": traduire('Parc, plage, stade, facultatif')}")
r(V+'seance/Details.tsx', "accessibilityLabel={`Endroit ${p.name}`}", "accessibilityLabel={traduire('Endroit {0}', p.name)}")
r(V+'seance/MachineFinder.tsx', "{entete('En photo', ", "{entete(traduire('En photo'), ")
r(V+'seances/ImportSeances.tsx', "titre: `${source} indisponible`", "titre: traduire('{0} indisponible', source)")
r(V+'seances/PlanMonth.tsx', "${s.time ? ` à ${s.time}` : ''}", "${s.time ? ` ${traduire('à {0}', s.time)}` : ''}")

# données et textes de lib
r('lib/healthConnect.ios.ts', "title: () => 'Bruit ambiant trop fort'", "title: () => traduire('Bruit ambiant trop fort')")
r('lib/healthConnect.ios.ts', "33: 'confiant',", "33: traduire('confiant'),")
r('lib/healthConnect.ios.ts', "35: 'plein d’espoir',", "35: traduire('plein d’espoir'),")
r('lib/healthConnect.ios.ts', "38: 'satisfait',", "38: traduire('satisfait'),")
r('lib/partnerInsightsService.ts', "text: `${target.winrate}% (${target.total} rounds). ${target.winrate >= 40 ? traduire('Tu tiens la') : 'Zone a travailler'}.`", "text: traduire('{0}% ({1} rounds). {2}.', target.winrate, target.total, target.winrate >= 40 ? traduire('Tu tiens la') : traduire('Zone a travailler'))")
r('lib/partnerInsightsService.ts', "text: `${top.name} : ${top.total} rounds. ${", "text: `${traduire('{0} : {1} rounds.', top.name, top.total)} ${")
r('lib/v2/bilan/texte.ts', "label: `en ${annee}`", "label: traduire('en {0}', annee)")
r('lib/v2/bilan/texte.ts', "seg('objectif', `${a.ecart} ${pluriel(a.ecart, traduire('séance'), traduire('séances'))} d’avance`)", "seg('objectif', traduirePluriel(a.ecart, a.ecart > 1, '{0} séance d’avance', '{0} séances d’avance', a.ecart))")
r('lib/v2/cartes/avantApres.ts', "sousTitre: jours > 0 ? `En ${dureeTexte(jours)}`", "sousTitre: jours > 0 ? traduire('En {0}', dureeTexte(jours))")
r('lib/v2/cartes/demo.ts', "surtitre: 'Record d’allure'", "surtitre: traduire('Record d’allure')")
r('lib/v2/cartes/demo.ts', "accroche: 'Je l’ai fait'", "accroche: traduire('Je l’ai fait')")
r('lib/v2/cartes/exploits.ts', "label: `en ${top[0].toLowerCase()}`", "label: traduire('en {0}', top[0].toLowerCase())")
r('lib/v2/programmes/catalogue.ts', "titre: `Sortie ${n}`,", "titre: traduire('Sortie {0}', n),")
r('lib/v2/sauvegarde/textesCopie.ts', "o.serie > 1 ? ` et tes ${o.serie} jours d’affilée` : ''", "o.serie > 1 ? ` ${traduirePluriel(o.serie, o.serie > 1, 'et ton {0} jour d’affilée', 'et tes {0} jours d’affilée', o.serie)}` : ''")


def assurer_import(src, noms):
    m = re.search(r"import \{([^}]*)\} from '@/lib/i18n/tr';", src)
    if m:
        dedans = [x.strip() for x in m.group(1).split(',') if x.strip()]
        manque = [n for n in noms if n not in dedans]
        if not manque:
            return src
        return src.replace(m.group(0), "import { " + ', '.join(dedans + manque) + " } from '@/lib/i18n/tr';", 1)
    imp = "import { " + ', '.join(noms) + " } from '@/lib/i18n/tr';"
    ms = list(re.finditer(r"^import\s[\s\S]*?from\s+['\"][^'\"]+['\"];?[ \t]*$", src, re.M))
    if ms:
        p = ms[-1].end()
        return src[:p] + '\n' + imp + src[p:]
    return imp + '\n' + src


par_fichier = {}
for f, a, b, n in E:
    par_fichier.setdefault(f, []).append((a, b, n))
erreurs = []
nouveaux = {}
for f, eds in par_fichier.items():
    if not os.path.exists(f):
        erreurs.append(f'absent : {f}'); continue
    s = open(f, encoding='utf-8').read()
    for a, b, n in eds:
        c = s.count(a)
        if c != n:
            # le code met une espace insécable avant « : » ou « ! » : on la garde telle quelle
            nb = lambda x: re.sub(r'(?<=[A-Za-zÀ-ÿ]) ([:!])', '\u00a0\\1', x)
            a2 = nb(a)
            if s.count(a2) == n:
                a, b, c = a2, nb(b), n
        if c != n:
            erreurs.append(f'{f} : trouvé {c} fois au lieu de {n} : {a[:70]}'); continue
        s = s.replace(a, b)
    noms = [x for x in ('traduire', 'traduirePluriel') if re.search(r'\b' + x + r'\(', s)]
    s = assurer_import(s, noms)
    nouveaux[f] = s
if erreurs:
    print('\n'.join(erreurs)); sys.exit(1)
if '--ecrire' in sys.argv:
    for f, s in nouveaux.items():
        open(f, 'w', encoding='utf-8').write(s)
print(f'{len(E)} remplacements, {len(nouveaux)} fichiers', 'écrits' if '--ecrire' in sys.argv else '(simulation)')
