package com.agridesk.dto.settings;

import com.agridesk.entity.Dealer;
import com.agridesk.service.SubscriptionPolicy;

import java.time.Instant;

public record DealerResponse(
        String id,
        String shopName,
        String ownerName,
        String phone,
        String email,
        String address,
        String gstin,
        String language,
        String plan,
        Instant trialEndsAt,
        Instant paidUntil,
        String subscriptionStatus,
        long daysLeft
) {
    public static DealerResponse from(Dealer d) {
        SubscriptionPolicy.Status s = SubscriptionPolicy.status(d, Instant.now());
        return new DealerResponse(
                d.getId(), d.getShopName(), d.getOwnerName(),
                d.getPhone(), d.getEmail(), d.getAddress(),
                d.getGstin(), d.getLanguage(),
                d.getPlan(), d.getTrialEndsAt(), d.getPaidUntil(),
                s.code(), SubscriptionPolicy.daysLeft(d, Instant.now())
        );
    }
}
