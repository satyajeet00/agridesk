package com.agridesk.service;

import com.agridesk.entity.Dealer;

import java.time.Duration;
import java.time.Instant;

/** Single source of truth for whether a dealer may write data. */
public final class SubscriptionPolicy {
    private SubscriptionPolicy() {}

    public enum Status {
        TRIAL("trial"), ACTIVE("active"), EXPIRED("expired");
        private final String code;
        Status(String code) { this.code = code; }
        public String code() { return code; }
    }

    public static Status status(Dealer d, Instant now) {
        if ("active".equals(d.getPlan())) {
            if (d.getPaidUntil() == null || d.getPaidUntil().isAfter(now)) return Status.ACTIVE;
            return Status.EXPIRED;
        }
        if (d.getTrialEndsAt() != null && d.getTrialEndsAt().isAfter(now)) return Status.TRIAL;
        return Status.EXPIRED;
    }

    public static boolean canWrite(Dealer d, Instant now) {
        return status(d, now) != Status.EXPIRED;
    }

    public static long daysLeft(Dealer d, Instant now) {
        Instant end = switch (status(d, now)) {
            case TRIAL -> d.getTrialEndsAt();
            case ACTIVE -> d.getPaidUntil();
            case EXPIRED -> null;
        };
        if (end == null) return 0;
        long hours = Duration.between(now, end).toHours();
        return Math.max(0, (hours + 23) / 24);
    }
}
