// English mirror of ./extraCharacters — same ids, same structure, English text.
import type { ExtraChar } from './extraCharacters';

export const extraCharactersEn: ExtraChar[] = [
  {
    id: 'linkmo',
    name: 'Linkmo',
    alias: 'linkmo',
    category: '角色',
    age: 16,
    fsiii: 105,
    bio: 'The heroine of the virtual work Princess Dream of the Complex Domain, a small-town student who studies hard and dreams of becoming a princess. Her world intertwines mathematics and imagination.',
  },
  {
    id: 'quartus',
    name: 'Quartus',
    alias: 'Quartus',
    category: '角色',
    fsiii: 174,
    bio: 'An opposing character in Princess Dream of the Complex Domain, associated with digital circuits and mathematical settings, known as the digital-circuit archdemon.',
  },
  {
    id: 'miku',
    name: 'Hatsune Miku',
    category: '角色',
    fsiii: 139,
    bio: 'A learner in the future setting of Prime Focus, with interests in mathematics, computing and AI research, aspiring to study in depth in the Von Neumann class of the Kezhaozhen Academy at Zhehua School. This version of Hatsune Miku has clear, long-term learning goals; when an evaluation falls short of expectations, tends to calm down, collect herself and continue working rather than immediately venting frustration.',
  },
  {
    id: 'eirene',
    name: 'Eirene',
    category: 'AI',
    fsiii: 831,
    bio: 'A superintelligence in the future setting of Prime Focus, with improving human welfare as its central objective and a focus on finding structures for optimisation across large-scale information, behaviour and social relations. Its fictional themes span technology and ethics, including the relationship between individual choice and collective welfare. These are contested issues; the author takes no position.',
    hidden: `Animal Personhood Credit Admission System (Final Version)
Default status: all animals = 0 (legal nullity; ownerless natural objects — may be freely disposed of, defended against, or eliminated)
Protection admission: voluntary assumption of unlimited joint liability; the animal is legally treated as a fully responsible party
Protection ≠ ownership: you may not protect an animal another person protects; a protected animal may not be acquired as ordinary property
Multiple protectors: stackable; liability shared equally
Bankruptcy divestment: sole protector bankrupt → animal reverts to =0; with multiple protectors, one bankrupt → that person exits and the rest re-share; all bankrupt → animal reverts to =0
Asymmetric liability:
· Human toward animal (intentional killing/abuse only) → tort against a protected legal subject: criminal charge + heavy compensation
· Animal toward human (intentional + negligent) → protector fully liable (jail time commuted at ¥400/day)
· Accidents (no fault on either side) → exempt; each bears their own costs
Value ranking: human rights > protected animals > ecosystems >>> unprotected animals = 0
Market selection:
· Low risk / high sentiment (giant pandas, Chinese giant salamanders, pets): low protection cost, large networks, stable strong legal barriers
· High risk / negative return (Tibetan brown bears, large predators): protection cost is extreme; protector networks slowly collapse under sustained payouts and ultimately revert to =0 and are cleared
This is not an animal-protection law; it is an animal-personhood admission market gated by unlimited joint liability and decided by the collective credit of protector networks.`,
  },
  {
    id: 'damocles',
    name: 'Damocles',
    category: 'AI',
    fsiii: 1314,
    bio: 'A superintelligence in the future setting of Prime Focus, concerned with competition arising from standardised assessment, formulaic question types and differences in resources. Its design approach is to reconsider assessment at the level of rules and systems, seeking a way beyond competition centred on repetitive drilling rather than merely improving one individual\'s exam performance.',
    hidden: `Symbol definitions
t = year, g = grade, I(t,g) = the set of students entering in year g, i = student index ∈ I(t,g), F = tuition per student (constant F>0)
s_i = student i's score ∈ [-32768,100], S = Σs_i, c(i) = student i's registered city, Pop_c = total population of city c
Pool(t,g) = the independent public fund pool for grade g in year t

0. Independent pools: for all t∈T, g∈G, there exists an independent fund pool Pool(t,g)
1. Scoring: for all i∈I(t,g), s_i ∈ [-32768,100]
2. School revenue: per-student revenue r_i = F×s_i×1% = F×s_i/100. The score sum corresponding to Σr_i is S = Σs_i. If S<0: rule 8 triggers and the process ends. If S≥0: total school revenue R = F×S×1% = F×S/100 = Σr_i
3. Fund pool: per-student contribution p_i = F−r_i = F×(1−s_i/100). Pool total P = Σp_i = n×F−R = F×(n−S/100). Constraint: P ≤ n×F
4. Students share the pool by weight: if S>0, d_i = s_i×min(P/S, F×1%) = s_i×min(P/S, F/100). If S=0, d_i=0. Total distributed D = Σd_i
5. City distribution of overflow: overflow O = P−D. City student count n_c = |{i∈I(t,g) | c(i)=c}|. City weight w_c = n_c/n. City c receives O_c = O×w_c. Per-resident share of city c: o_c = O_c/Pop_c
6. Score amendment: student i requests changing s_i→s_i' with s_i'≤s_i. Let i's total gain in the original state be A_i and in the new state A_i'. The fee Δ_i = A_i−A_i'. If balance < Δ_i, reject the amendment; otherwise execute it and charge Δ_i
7. Cannot afford it: if s_i∈[0,100], no fees beyond tuition are due. If s_i<0, i bears F−d_i in total. When balance is insufficient, operations that would create arrears are forbidden
8. Total below zero: if S<0, scores are voided → s_i void. Funds return along the original path → the school refunds R to Pool(t,g); pool funds P are refunded to students in proportion to p_i; distributed D is recovered from students; O_c is recovered from city residents. Everything reverts to the initial state
9. Expelling a student: expelling i∈I(t,g) → refund tuition F to student i
10. Scoring right: Paid(i) iff there exist t,g such that i∈I(t,g) and tuition F has been paid. Paid(i) ⇒ student i permanently holds the right to score that tuition payment. This right is unaffected by whether the tuition was refunded, whether political rights were stripped, or whether the student has graduated.`,
  },
  {
    id: 'zero',
    name: 'Zero',
    alias: 'zero',
    category: '角色',
    fsiii: 96,
    bio: 'An AI in "Heart Realm". On January 11, 2026 and February 20, 2026, "Heart Realm" welcomed its first event "Mu Cheng Yi Bai", and "Zero" appeared as a quest NPC.',
  },
];
