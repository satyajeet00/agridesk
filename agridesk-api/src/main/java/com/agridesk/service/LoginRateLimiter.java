package com.agridesk.service;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Sliding-window limiter for failed logins, keyed by client IP and by email.
 * In-memory: correct for a single API instance. Move to Redis before scaling out.
 */
@Component
public class LoginRateLimiter {

    static final Duration WINDOW = Duration.ofMinutes(15);

    @org.springframework.beans.factory.annotation.Value("${agridesk.rate-limit.login-failures:10}")
    int maxFailures = 10;

    @org.springframework.beans.factory.annotation.Value("${agridesk.rate-limit.signups:5}")
    int maxSignups = 5;

    private final Map<String, Deque<Long>> failures = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginRateLimiter() {
        this(Clock.systemUTC());
    }

    LoginRateLimiter(Clock clock) {
        this.clock = clock;
    }

    public boolean isBlocked(String ip, String email) {
        return count("ip:" + ip) >= maxFailures || count("email:" + email) >= maxFailures;
    }

    public void recordFailure(String ip, String email) {
        add("ip:" + ip);
        add("email:" + email);
    }

    /** Signups per IP per window. Returns false (and does not count) when over the limit. */
    public boolean tryAcquireSignup(String ip) {
        String key = "signup:" + ip;
        if (count(key) >= maxSignups) return false;
        add(key);
        return true;
    }

    public void reset(String email) {
        failures.remove("email:" + email);
    }

    private int count(String key) {
        Deque<Long> q = failures.get(key);
        if (q == null) return 0;
        synchronized (q) {
            prune(q);
            return q.size();
        }
    }

    private void add(String key) {
        Deque<Long> q = failures.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            prune(q);
            q.addLast(clock.millis());
        }
        if (failures.size() > 50_000) failures.entrySet().removeIf(e -> e.getValue().isEmpty());
    }

    private void prune(Deque<Long> q) {
        long cutoff = clock.millis() - WINDOW.toMillis();
        while (!q.isEmpty() && q.peekFirst() < cutoff) q.pollFirst();
    }
}
