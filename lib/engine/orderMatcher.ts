/**
 * UPILerify — Bank Alert Order Matcher
 *
 * Implements the 4-tier matching algorithm to bind incoming bank credit alerts
 * to pending and claimed orders.
 *
 * RULES.md Compliance:
 *  - Rule 1 (SRP): Pure matching heuristics separated from order orchestration.
 *  - Rule 2 (Modularity): Decoupled and independently testable.
 *  - Rule 6 (< 300 lines): Clean, compact, strictly typed.
 */

import type { PaymentOrder, MatchTier } from './types';
import type { ParsedUPIAlert } from '../parser/multiBankParser';

export interface MatchResult {
  matched: boolean;
  order?: PaymentOrder;
  tier?: MatchTier;
  replayed?: boolean;
  unmatchedReason?: string;
}

export class OrderMatcher {
  /**
   * Matches an incoming bank alert to active orders.
   *
   * Tier 0: Confirms CLAIMED orders when real bank UTR + amount arrive.
   * Tier 1: Exact transaction remark match (e.g. ORD-XXXX in note).
   * Tier 2: Micro-offset unique expectedAmount match.
   * Base amount alone is insufficient proof of order identity.
   */
  public static matchAlert(
    alert: ParsedUPIAlert,
    allOrders: PaymentOrder[],
    verifiedUtrOwner?: PaymentOrder
  ): MatchResult {
    // 1. Durable UTR dedup: replaying an already-verified UTR is strictly blocked
    if (verifiedUtrOwner && verifiedUtrOwner.status === 'VERIFIED') {
      return { matched: false, replayed: true };
    }

    if (!alert.isValid || !/^\d{12}$/.test(alert.utr) || !Number.isFinite(alert.amount) || alert.amount <= 0 || !Number.isFinite(alert.receivedAt)) {
      return { matched: false };
    }

    const eligible = allOrders.filter((o) =>
      alert.receivedAt >= o.createdAt && alert.receivedAt <= o.expiresAt
    );
    const pendingOrders = eligible.filter((o) => o.status === 'PENDING');
    const claimedOrders = eligible.filter((o) => o.status === 'CLAIMED');
    const amountMatches = (o: PaymentOrder) =>
      Math.round(o.expectedAmount * 100) === Math.round(alert.amount * 100);

    // Tier 0: Claimed UTR Confirmation (Confirmed only with matching UTR and amount)
    if (alert.utr) {
      const claimedOrder = claimedOrders.find((o) => o.claimedUtr === alert.utr);
      if (claimedOrder) {
        if (amountMatches(claimedOrder)) {
          return { matched: true, order: claimedOrder, tier: 'TIER_0_CLAIMED_CONFIRMED' };
        }
        return {
          matched: false,
          unmatchedReason: `UTR ${alert.utr} matched CLAIMED order ${claimedOrder.id} but bank amount ₹${alert.amount} != expected ₹${claimedOrder.expectedAmount}.`,
          order: claimedOrder,
        };
      }
    }

    // Tier 1: Exact Remark Match (e.g. ORD-XXXX in transaction note)
    if (alert.remark) {
      const matches = pendingOrders.filter(
        (o) => o.refNote.toLowerCase() === alert.remark?.toLowerCase() && amountMatches(o)
      );
      if (matches.length === 1) {
        return { matched: true, order: matches[0], tier: 'TIER_1_REMARK' };
      }
      return { matched: false };
    }

    // Tier 2: an exact expected amount must uniquely identify an active order.
    const candidates = eligible.filter(
      (o) => (o.status === 'PENDING' || o.status === 'CLAIMED') && amountMatches(o)
    );
    if (candidates.length === 1 && candidates[0].status === 'PENDING' &&
        Math.round(candidates[0].expectedAmount * 100) !== Math.round(candidates[0].baseAmount * 100)) {
      return { matched: true, order: candidates[0], tier: 'TIER_2_MICRO_OFFSET' };
    }

    return { matched: false };
  }
}
