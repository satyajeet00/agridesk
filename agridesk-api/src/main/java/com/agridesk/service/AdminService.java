package com.agridesk.service;

import com.agridesk.common.ApiException;
import com.agridesk.entity.Dealer;
import com.agridesk.entity.User;
import com.agridesk.repository.DealerRepository;
import com.agridesk.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;

/** Operator actions for the founder: record a manual (UPI/cash) payment, reset a forgotten password. */
@Slf4j
@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final DealerRepository dealerRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public Map<String, Object> extendPlan(String login, int days) {
        User user = user(login);
        Dealer dealer = dealerRepository.findByIdForUpdate(user.getDealer().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "dealer_not_found"));
        Instant now = Instant.now();
        // Same rule as an online payment: unused paid days are kept, new days are added on top.
        Instant base = dealer.getPaidUntil() != null && dealer.getPaidUntil().isAfter(now) ? dealer.getPaidUntil() : now;
        dealer.setPlan("active");
        dealer.setPaidUntil(base.plus(days, ChronoUnit.DAYS));
        log.info("admin: plan extended dealer={} days={} paidUntil={}", dealer.getId(), days, dealer.getPaidUntil());
        return Map.of("shopName", dealer.getShopName(), "plan", dealer.getPlan(), "paidUntil", dealer.getPaidUntil().toString());
    }

    @Transactional
    public Map<String, Object> resetPassword(String login, String newPassword) {
        User user = user(login);
        user.setPassword(passwordEncoder.encode(newPassword));
        log.info("admin: password reset user={}", user.getId());
        return Map.of("name", user.getName(), "reset", true);   // email may be null now
    }

    private User user(String login) {
        return AuthService.findByLogin(userRepository, login)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "user_not_found"));
    }
}
