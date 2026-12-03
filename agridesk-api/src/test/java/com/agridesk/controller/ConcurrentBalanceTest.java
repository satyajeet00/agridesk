package com.agridesk.controller;

import com.agridesk.support.TestHelpers.DealerToken;
import com.agridesk.support.TestHelpers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * Regression: parallel udhari/payment entries used to overwrite each other's balance
 * (read-modify-write in Java). Not @Transactional, so each request commits on its own thread.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ConcurrentBalanceTest {

    @Autowired MockMvc mockMvc;
    @Autowired TestHelpers helpers;

    @Test
    void parallelLedgerEntriesNeverLoseAnUpdate() throws Exception {
        DealerToken d = helpers.createDealer();
        String body = mockMvc.perform(post("/api/farmers").header("Authorization", d.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("name", "Race", "phone", "9876500099"))))
                .andReturn().getResponse().getContentAsString();
        String farmerId = helpers.tree(body).get("id").asText();

        int n = 20;
        ExecutorService pool = Executors.newFixedThreadPool(10);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            String path = i % 2 == 0 ? "/api/ledger/credit" : "/api/ledger/payment";
            int amount = i % 2 == 0 ? 30 : 10;
            results.add(pool.submit(() -> {
                start.await();
                return mockMvc.perform(post(path).header("Authorization", d.bearer())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(helpers.toJson(Map.of("farmerId", farmerId, "amount", amount))))
                        .andReturn().getResponse().getStatus();
            }));
        }
        start.countDown();
        for (Future<Integer> f : results) assertThat(f.get()).isBetween(200, 201);
        pool.shutdown();

        String farmer = mockMvc.perform(get("/api/farmers/" + farmerId).header("Authorization", d.bearer()))
                .andReturn().getResponse().getContentAsString();
        // 10 x ₹30 udhari - 10 x ₹10 payment = ₹200
        assertThat(helpers.tree(farmer).get("outstandingBalance").decimalValue()).isEqualByComparingTo("200");
    }
}
