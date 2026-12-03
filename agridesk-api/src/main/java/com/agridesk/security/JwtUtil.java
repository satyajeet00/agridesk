package com.agridesk.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Date;
import java.util.Map;

@Component
public class JwtUtil {

    static final String DEV_SECRET_MARKER = "change-in-production";

    @Value("${agridesk.jwt.secret}")
    private String secret;

    @Value("${agridesk.jwt.expiration-ms}")
    private long expirationMs;

    private final Environment env;
    private SecretKey key;

    public JwtUtil(Environment env) {
        this.env = env;
    }

    @PostConstruct
    void init() {
        boolean prod = Arrays.asList(env.getActiveProfiles()).contains("prod");
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("agridesk.jwt.secret (JWT_SECRET) must be at least 32 bytes");
        }
        if (prod && secret.contains(DEV_SECRET_MARKER)) {
            throw new IllegalStateException("JWT_SECRET is the development default; set a real secret in production");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(String userId, String email, String dealerId, String role) {
        Date now = new Date();
        return Jwts.builder()
                .claims(Map.of("userId", userId, "dealerId", dealerId, "role", role))
                .subject(email)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expirationMs))
                .signWith(key)
                .compact();
    }

    public Claims parseToken(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }
}
