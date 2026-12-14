// ============================================
// PARTNER INSIGHTS : Auto-analyse patterns vs partenaires
// ============================================

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Archetype } from './partnerModel';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { aTraduire } from '@/lib/i18n/marqueur';

export interface PartnerStats {
  id: string;
  name: string;
  archetype?: Archetype;
  belt?: string;
  total: number;
  wins: number;
  losses: number;
  draws: number;
  winrate: number | null;
  avgRating?: number;
  lastDate?: string;
}

export interface GlobalInsight {
  id: string;
  type: 'worst_matchups' | 'archetype_weakness' | 'belt_stat' | 'dormant' | 'rival_of_month' | 'improving';
  title: string;
  text: string;
  color: string;
  partnerIds?: string[];
}

const STORAGE_KEY = '@yoroi_sparring_partners';

export async function loadPartnersForInsights(): Promise<any[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

/**
 * Genere 3 insights dominants a afficher en tete d'onglet.
 */
export function computeGlobalInsights(stats: PartnerStats[]): GlobalInsight[] {
  const insights: GlobalInsight[] = [];
  if (stats.length === 0) return insights;

  // 1. Worst matchups : top 3 partenaires avec winrate < 40% ET >= 3 rounds
  const bad = stats
    .filter(s => s.total >= 3 && s.winrate != null && s.winrate < 40)
    .sort((a, b) => (a.winrate ?? 0) - (b.winrate ?? 0))
    .slice(0, 3);
  if (bad.length > 0) {
    insights.push({
      id: 'worst_matchups',
      type: 'worst_matchups',
      title: traduire('Tes adversaires les plus difficiles'),
      text: bad.map(b => `${b.name} (${b.winrate}%)`).join(', '),
      color: '#EF4444',
      partnerIds: bad.map(b => b.id),
    });
  }

  // 2. Archetype weakness : winrate par archetype
  const byArch: Record<string, { w: number; l: number; count: number }> = {};
  stats.forEach(s => {
    if (!s.archetype || s.total === 0) return;
    if (!byArch[s.archetype]) byArch[s.archetype] = { w: 0, l: 0, count: 0 };
    byArch[s.archetype].w += s.wins;
    byArch[s.archetype].l += s.losses;
    byArch[s.archetype].count += 1;
  });
  const archWinrates = Object.entries(byArch)
    .filter(([_, v]) => (v.w + v.l) >= 3)
    .map(([arch, v]) => ({
      arch,
      winrate: Math.round((v.w / (v.w + v.l)) * 100),
      count: v.count,
    }))
    .sort((a, b) => a.winrate - b.winrate);
  if (archWinrates.length >= 2) {
    const worst = archWinrates[0];
    insights.push({
      id: 'archetype_weakness',
      type: 'archetype_weakness',
      title: traduire(`Style qui te pose probleme`),
      text: traduire("Contre les {0}s : {1}% de victoires. Travaille ce contre style.", worst.arch, worst.winrate),
      color: '#F59E0B',
    });
  }

  // 3. Belt stat : winrate par ceinture
  const byBelt: Record<string, { w: number; l: number }> = {};
  stats.forEach(s => {
    if (!s.belt || s.total === 0) return;
    if (!byBelt[s.belt]) byBelt[s.belt] = { w: 0, l: 0 };
    byBelt[s.belt].w += s.wins;
    byBelt[s.belt].l += s.losses;
  });
  const beltEntries = Object.entries(byBelt)
    .filter(([_, v]) => (v.w + v.l) >= 3)
    .map(([belt, v]) => ({
      belt,
      winrate: Math.round((v.w / (v.w + v.l)) * 100),
      total: v.w + v.l,
    }));
  if (beltEntries.length > 0) {
    // Trouve la ceinture la plus haute ou vs noire
    const noire = beltEntries.find(b => b.belt.toLowerCase().includes('noire'));
    const marron = beltEntries.find(b => b.belt.toLowerCase().includes('marron'));
    const target = noire || marron;
    if (target) {
      insights.push({
        id: 'belt_stat',
        type: 'belt_stat',
        title: traduire("Contre ceinture {0}", target.belt),
        text: traduire('{0}% ({1} rounds). {2}.', target.winrate, target.total, target.winrate >= 40 ? traduire('Tu tiens la') : traduire('Zone a travailler')),
        color: target.winrate >= 40 ? '#10B981' : '#EF4444',
      });
    }
  }

  // 4. Dormant : partenaires avec >21j d'inactivite
  const now = Date.now();
  const dormant = stats
    .filter(s => s.lastDate && (now - new Date(s.lastDate).getTime()) > 21 * 86400000)
    .slice(0, 3);
  if (dormant.length > 0) {
    insights.push({
      id: 'dormant',
      type: 'dormant',
      title: traduire('Partenaires dormants'),
      text: traduirePluriel(dormant.length, dormant.length > 1, aTraduire("{0} partenaire sans sparring depuis 3+ semaines."), aTraduire("{0} partenaires sans sparring depuis 3+ semaines."), dormant.length),
      color: '#8B5CF6',
      partnerIds: dormant.map(d => d.id),
    });
  }

  // 5. Rival of the month : partenaire le plus souvent vu ce mois
  const thisMonth = new Date().toISOString().slice(0, 7);
  // Approximation : plus de rounds totaux = rival
  const top = [...stats].sort((a, b) => b.total - a.total)[0];
  if (top && top.total >= 5) {
    insights.push({
      id: 'rival_of_month',
      type: 'rival_of_month',
      title: traduire(`Rival principal`),
      text: `${traduire('{0} : {1} rounds.', top.name, top.total)} ${top.winrate != null ? traduire("Taux de victoire {0}%.", top.winrate) : ''}`,
      color: '#D4AF37',
      partnerIds: [top.id],
    });
  }

  return insights;
}
