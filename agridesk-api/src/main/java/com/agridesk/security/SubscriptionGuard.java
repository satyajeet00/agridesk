package com.agridesk.security;

import com.agridesk.repository.DealerRepository;
import com.agridesk.service.SubscriptionPolicy;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.time.Instant;
import java.util.Set;

/**
 * After the trial (or paid period) ends the dealer keeps read access ("your data
 * is safe") but every write returns 402 subscription_expired, except auth and
 * payment so they can subscribe.
 */
@Component
@RequiredArgsConstructor
public class SubscriptionGuard implements HandlerInterceptor {

    private static final Set<String> SAFE = Set.of("GET", "HEAD", "OPTIONS");

    private final DealerRepository dealerRepository;

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) throws Exception {
        String path = req.getRequestURI();
        if (SAFE.contains(req.getMethod())
                || !path.startsWith("/api/")
                || path.startsWith("/api/auth/")
                || path.startsWith("/api/payment/")) {
            return true;
        }
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AuthPrincipal p)) return true;

        boolean allowed = dealerRepository.findById(p.dealerId())
                .map(d -> SubscriptionPolicy.canWrite(d, Instant.now()))
                .orElse(false);
        if (allowed) return true;

        res.setStatus(HttpStatus.PAYMENT_REQUIRED.value());
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.getWriter().write("{\"error\":\"subscription_expired\",\"status\":402}");
        return false;
    }
}
