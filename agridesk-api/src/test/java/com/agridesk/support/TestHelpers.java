package com.agridesk.support;

import com.agridesk.entity.Dealer;
import com.agridesk.entity.User;
import com.agridesk.repository.DealerRepository;
import com.agridesk.repository.UserRepository;
import com.agridesk.security.JwtUtil;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Component
public class TestHelpers {

    @Autowired
    private DealerRepository dealerRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private ObjectMapper objectMapper;

    private static final java.util.concurrent.atomic.AtomicLong PHONE_SEQ =
            new java.util.concurrent.atomic.AtomicLong(100_000_000L + (System.nanoTime() % 400_000_000L));

    /** A fresh valid 10-digit mobile number: logins must be unique. */
    public static String uniquePhone() {
        return "9" + String.format("%09d", PHONE_SEQ.incrementAndGet() % 1_000_000_000L);
    }

    public DealerToken createDealer() {
        return createDealer("Shop", "owner");
    }

    public DealerToken createDealer(String shopName, String emailPrefix) {
        String email = emailPrefix + "-" + UUID.randomUUID().toString().substring(0, 8) + "@test.com";
        return createDealer(shopName, email, "owner");
    }

    public DealerToken createDealer(String shopName, String email, String role) {
        String phone = uniquePhone();
        Dealer dealer = Dealer.builder()
                .shopName(shopName)
                .ownerName("Owner " + shopName)
                .phone(phone)
                .email(email)
                .language("hi")
                .plan("trial")
                .trialEndsAt(Instant.now().plus(14, ChronoUnit.DAYS))
                .build();
        dealer = dealerRepository.save(dealer);

        User user = User.builder()
                .name("Owner " + shopName)
                .email(email)
                .password(passwordEncoder.encode("password123"))
                .phone(phone)
                .role(role)
                .dealer(dealer)
                .build();
        user = userRepository.save(user);

        String token = jwtUtil.generateToken(user.getId(), user.getEmail(), dealer.getId(), user.getRole());
        return new DealerToken(dealer.getId(), user.getId(), email, token, phone);
    }

    /** A staff user inside an existing dealer. */
    public DealerToken createStaff(String dealerId) {
        Dealer dealer = dealerRepository.findById(dealerId).orElseThrow();
        String email = "staff-" + UUID.randomUUID().toString().substring(0, 8) + "@test.com";
        String phone = uniquePhone();
        User user = userRepository.save(User.builder()
                .name("Staff")
                .email(email)
                .phone(phone)
                .password(passwordEncoder.encode("password123"))
                .role("staff")
                .dealer(dealer)
                .build());
        String token = jwtUtil.generateToken(user.getId(), email, dealerId, "staff");
        return new DealerToken(dealerId, user.getId(), email, token, phone);
    }

    public void expireTrial(String dealerId) {
        Dealer d = dealerRepository.findById(dealerId).orElseThrow();
        d.setTrialEndsAt(Instant.now().minus(1, ChronoUnit.DAYS));
        dealerRepository.save(d);
    }

    public String toJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    public <T> T fromJson(String json, Class<T> clazz) {
        try {
            return objectMapper.readValue(json, clazz);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    public com.fasterxml.jackson.databind.JsonNode tree(String json) {
        try {
            return objectMapper.readTree(json);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    public record DealerToken(String dealerId, String userId, String email, String token, String phone) {
        public String bearer() {
            return "Bearer " + token;
        }
    }
}
