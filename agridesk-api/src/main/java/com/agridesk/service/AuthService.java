package com.agridesk.service;

import com.agridesk.common.ApiException;
import com.agridesk.common.Phones;
import com.agridesk.dto.auth.AuthResponse;
import com.agridesk.dto.auth.LoginRequest;
import com.agridesk.dto.auth.SignupRequest;
import com.agridesk.entity.Dealer;
import com.agridesk.entity.User;
import com.agridesk.repository.DealerRepository;
import com.agridesk.repository.UserRepository;
import com.agridesk.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    static final int TRIAL_DAYS = 14;

    private final DealerRepository dealerRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final LoginRateLimiter rateLimiter;

    // Compared against when the email is unknown, so login timing does not reveal which emails exist.
    private String dummyHash;

    @jakarta.annotation.PostConstruct
    void initDummyHash() {
        dummyHash = passwordEncoder.encode("agridesk-timing-equalizer");
    }

    public static String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    /** Blank stays null, so an optional email never collides with another "" in the unique index. */
    static String optionalEmail(String email) {
        String e = normalizeEmail(email);
        return e == null || e.isEmpty() ? null : e;
    }

    /** The key a login is known by: "e:<email>" when it has an @, else "p:<10-digit mobile>" (null if not a valid mobile). */
    static String loginKey(String login) {
        if (login == null) return null;
        if (login.contains("@")) return "e:" + normalizeEmail(login);
        try { return "p:" + Phones.normalize(login); } catch (ApiException e) { return null; }
    }

    /** Finds a user by mobile number (the normal login) or by email (older accounts). */
    public static java.util.Optional<User> findByLogin(UserRepository users, String login) {
        String key = loginKey(login);
        if (key == null) return java.util.Optional.empty();
        return key.startsWith("e:") ? users.findByEmail(key.substring(2)) : users.findByPhone(key.substring(2));
    }

    @Transactional
    public AuthResponse signup(SignupRequest req, String clientIp) {
        if (!rateLimiter.tryAcquireSignup(clientIp)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "too_many_attempts");
        }
        String email = optionalEmail(req.email());
        if (email != null && userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "email_already_exists");
        }
        String phone = Phones.normalize(req.phone());
        if (userRepository.existsByPhone(phone)) {
            throw new ApiException(HttpStatus.CONFLICT, "phone_already_exists");
        }

        Dealer dealer = Dealer.builder()
                .shopName(req.shopName().trim())
                .ownerName(req.ownerName().trim())
                .phone(phone)
                .email(email)
                .language(req.language() == null ? "hi" : req.language())
                .plan("trial")
                .trialEndsAt(Instant.now().plus(TRIAL_DAYS, ChronoUnit.DAYS))
                .build();
        dealer = dealerRepository.save(dealer);

        User user = User.builder()
                .name(req.ownerName().trim())
                .email(email)
                .password(passwordEncoder.encode(req.password()))
                .phone(phone)
                .role("owner")
                .dealer(dealer)
                .build();
        user = userRepository.save(user);
        log.info("signup dealer={} user={}", dealer.getId(), user.getId());
        return toResponse(user, dealer);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req, String clientIp) {
        String key = loginKey(req.login());
        String limitKey = key == null ? "x:" + req.login().trim() : key;
        if (rateLimiter.isBlocked(clientIp, limitKey)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "too_many_attempts");
        }
        User user = findByLogin(userRepository, req.login()).orElse(null);
        boolean ok = passwordEncoder.matches(req.password(), user == null ? dummyHash : user.getPassword());
        if (user == null || !ok) {
            rateLimiter.recordFailure(clientIp, limitKey);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "invalid_credentials");
        }
        rateLimiter.reset(limitKey);
        return toResponse(user, user.getDealer());
    }

    @Transactional
    public void changePassword(String userId, String currentPassword, String newPassword) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "unauthorized"));
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "wrong_current_password");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        log.info("password changed user={}", userId);
    }

    private AuthResponse toResponse(User user, Dealer dealer) {
        String token = jwtUtil.generateToken(user.getId(), user.getEmail(), dealer.getId(), user.getRole());
        return new AuthResponse(
                token, user.getId(), user.getEmail(), user.getPhone(), user.getName(), user.getRole(),
                dealer.getId(), dealer.getShopName(), dealer.getLanguage()
        );
    }
}
