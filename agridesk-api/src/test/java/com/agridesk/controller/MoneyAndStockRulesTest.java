package com.agridesk.controller;

import com.agridesk.repository.StockBatchRepository;
import com.agridesk.support.AbstractIntegrationTest;
import com.agridesk.support.TestHelpers.DealerToken;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The rules that keep money and stock correct: stock checks, FIFO, bill serials, cancellation, GST. */
class MoneyAndStockRulesTest extends AbstractIntegrationTest {

    @Autowired
    private StockBatchRepository stockBatchRepository;

    // ---------- helpers ----------

    private JsonNode call(ResultActions r) throws Exception {
        String body = r.andReturn().getResponse().getContentAsString();
        return body.isEmpty() ? null : helpers.tree(body);
    }

    private ResultActions postJson(DealerToken d, String url, Object body) throws Exception {
        return mockMvc.perform(post(url).header("Authorization", d.bearer())
                .contentType(MediaType.APPLICATION_JSON).content(helpers.toJson(body)));
    }

    private String farmer(DealerToken d) throws Exception {
        return call(postJson(d, "/api/farmers", Map.of("name", "Ramesh", "phone", "9876500001"))).get("id").asText();
    }

    private String product(DealerToken d, double gst, String hsn) throws Exception {
        Map<String, Object> b = new HashMap<>(Map.of("name", "DAP", "category", "fertilizer", "gstRate", gst, "unit", "bag"));
        if (hsn != null) b.put("hsnCode", hsn);
        return call(postJson(d, "/api/products", b)).get("id").asText();
    }

    private String batch(DealerToken d, String productId, double qty, Instant expiry) throws Exception {
        Map<String, Object> b = new HashMap<>(Map.of("productId", productId, "quantity", qty, "costPrice", 1000.0, "sellingPrice", 1350.0));
        if (expiry != null) b.put("expiryDate", expiry.toString());
        return call(postJson(d, "/api/stock", b)).get("id").asText();
    }

    private Map<String, Object> bill(String farmerId, String method, Double paid, Map<String, Object>... items) {
        Map<String, Object> b = new HashMap<>();
        b.put("farmerId", farmerId);
        b.put("method", method);
        if (paid != null) b.put("paidAmount", paid);
        b.put("items", List.of(items));
        return b;
    }

    private Map<String, Object> item(String productId, String batchId, double qty, double price) {
        Map<String, Object> i = new HashMap<>(Map.of("productId", productId, "quantity", qty, "unitPrice", price));
        if (batchId != null) i.put("batchId", batchId);
        return i;
    }

    private double qty(String batchId) {
        return stockBatchRepository.findById(batchId).orElseThrow().getQuantity().doubleValue();
    }

    private double balance(DealerToken d, String farmerId) throws Exception {
        return call(mockMvc.perform(get("/api/farmers/" + farmerId).header("Authorization", d.bearer())))
                .get("outstandingBalance").asDouble();
    }

    // ---------- stock ----------

    @Test
    void cannotSellMoreThanTheBatchHas_andStockIsUntouched() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null), b = batch(d, p, 5, null);

        postJson(d, "/api/bills", bill(f, "cash", null, item(p, b, 6, 100)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("insufficient_stock"));
        assertThat(qty(b)).isEqualTo(5.0);
        assertThat(balance(d, f)).isZero();
    }

    @Test
    void withoutABatch_stockIsDrawnFifoByEarliestExpiry_acrossBatches() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null);
        String late = batch(d, p, 10, Instant.now().plus(200, ChronoUnit.DAYS));
        String early = batch(d, p, 4, Instant.now().plus(20, ChronoUnit.DAYS));
        String noExpiry = batch(d, p, 50, null);

        JsonNode res = call(postJson(d, "/api/bills", bill(f, "cash", null, item(p, null, 7, 100)))
                .andExpect(status().isOk()));

        assertThat(qty(early)).isZero();
        assertThat(qty(late)).isEqualTo(7.0);
        assertThat(qty(noExpiry)).isEqualTo(50.0);
        assertThat(res.get("items").size()).isEqualTo(2);
        assertThat(res.get("subtotal").asDouble()).isEqualTo(700.0);
    }

    @Test
    void expiredStockIsNeverSold() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null);
        String expired = batch(d, p, 10, Instant.now().minus(1, ChronoUnit.DAYS));

        postJson(d, "/api/bills", bill(f, "cash", null, item(p, expired, 1, 100)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("batch_expired"));
        postJson(d, "/api/bills", bill(f, "cash", null, item(p, null, 1, 100)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("insufficient_stock"));
    }

    @Test
    void productWithNoStockCannotBeBilled() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null);
        postJson(d, "/api/bills", bill(f, "cash", null, item(p, null, 1, 100)))
                .andExpect(status().isConflict());
    }

    // ---------- paid amount defaults ----------

    @Test
    void cashBillWithBlankPaid_isPaidInFull_notUdhari() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null);
        batch(d, p, 10, null);

        postJson(d, "/api/bills", bill(f, "cash", null, item(p, null, 2, 500)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paidAmount").value(1000.0))
                .andExpect(jsonPath("$.creditAmount").value(0.0))
                .andExpect(jsonPath("$.status").value("paid"));
        assertThat(balance(d, f)).isZero();
    }

    @Test
    void creditBillWithBlankPaid_isFullUdhari() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null);
        batch(d, p, 10, null);

        postJson(d, "/api/bills", bill(f, "credit", null, item(p, null, 2, 500)))
                .andExpect(jsonPath("$.creditAmount").value(1000.0));
        assertThat(balance(d, f)).isEqualTo(1000.0);
    }

    @Test
    void overpaymentIsCappedAtTheTotal() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null);
        batch(d, p, 10, null);

        postJson(d, "/api/bills", bill(f, "cash", 5000.0, item(p, null, 1, 500)))
                .andExpect(jsonPath("$.paidAmount").value(500.0))
                .andExpect(jsonPath("$.creditAmount").value(0.0));
    }

    @Test
    void invalidPaymentMethodIsRejected() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null);
        batch(d, p, 10, null);
        postJson(d, "/api/bills", bill(f, "cheque", null, item(p, null, 1, 500)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.method").exists());
    }

    // ---------- GST ----------

    @Test
    void gstIsSplitIntoCgstAndSgst_roundedToPaise_andSnapshottedOnItems() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 5, "3105");
        batch(d, p, 10, null);

        // 3 x 33.33 = 99.99 taxable; 5% = 4.9995 -> 5.00; CGST 2.50 + SGST 2.50; total 104.99
        JsonNode res = call(postJson(d, "/api/bills", bill(f, "cash", null, item(p, null, 3, 33.33)))
                .andExpect(status().isOk()));
        assertThat(res.get("subtotal").decimalValue()).isEqualByComparingTo("99.99");
        assertThat(res.get("gstAmount").decimalValue()).isEqualByComparingTo("5.00");
        assertThat(res.get("cgstAmount").decimalValue()).isEqualByComparingTo("2.50");
        assertThat(res.get("sgstAmount").decimalValue()).isEqualByComparingTo("2.50");
        assertThat(res.get("totalAmount").decimalValue()).isEqualByComparingTo("104.99");
        JsonNode line = res.get("items").get(0);
        assertThat(line.get("hsnCode").asText()).isEqualTo("3105");
        assertThat(line.get("gstRate").decimalValue()).isEqualByComparingTo("5");

        // Changing the product later does not rewrite the old invoice.
        mockMvc.perform(put("/api/products/" + p).header("Authorization", d.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("name", "DAP", "category", "fertilizer", "gstRate", 12.0, "hsnCode", "31059"))))
                .andExpect(status().isBadRequest()); // HSN must be 4/6/8 digits
        mockMvc.perform(put("/api/products/" + p).header("Authorization", d.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(helpers.toJson(Map.of("name", "DAP", "category", "fertilizer", "gstRate", 12.0, "hsnCode", "310510"))))
                .andExpect(status().isOk());
        JsonNode again = call(mockMvc.perform(get("/api/bills/" + res.get("id").asText()).header("Authorization", d.bearer())));
        assertThat(again.get("items").get(0).get("gstRate").decimalValue()).isEqualByComparingTo("5");
        assertThat(again.get("items").get(0).get("hsnCode").asText()).isEqualTo("3105");
    }

    @Test
    void oddPaisaOfGstGoesToSgst() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 18, null);
        batch(d, p, 10, null);
        // 1 x 0.50 = 0.50; 18% = 0.09 -> CGST 0.04 + SGST 0.05
        call(postJson(d, "/api/bills", bill(f, "cash", null, item(p, null, 1, 0.5)))
                .andExpect(jsonPath("$.cgstAmount").value(0.04))
                .andExpect(jsonPath("$.sgstAmount").value(0.05)));
    }

    // ---------- bill serials and cancellation ----------

    @Test
    void billNumbersAreNeverReused_evenAfterCancellation() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null);
        batch(d, p, 10, null);

        String id1 = call(postJson(d, "/api/bills", bill(f, "cash", null, item(p, null, 1, 100)))
                .andExpect(jsonPath("$.billNo").value("B-0001"))).get("id").asText();
        mockMvc.perform(delete("/api/bills/" + id1).header("Authorization", d.bearer())).andExpect(status().isOk());
        postJson(d, "/api/bills", bill(f, "cash", null, item(p, null, 1, 100)))
                .andExpect(jsonPath("$.billNo").value("B-0002"));
    }

    @Test
    void cancellingABill_restoresStock_reversesUdhariOnce_andKeepsTheRecord() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null), b = batch(d, p, 10, null);

        String id = call(postJson(d, "/api/bills", bill(f, "cash", 200.0, item(p, b, 4, 250)))).get("id").asText();
        assertThat(qty(b)).isEqualTo(6.0);
        assertThat(balance(d, f)).isEqualTo(800.0);

        mockMvc.perform(delete("/api/bills/" + id).header("Authorization", d.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("cancelled"))
                .andExpect(jsonPath("$.cancelledAt").exists());
        assertThat(qty(b)).isEqualTo(10.0);
        assertThat(balance(d, f)).isZero();

        // The bill's udhari entry is gone from the ledger, so it cannot be reversed a second time.
        JsonNode ledger = call(mockMvc.perform(get("/api/ledger").header("Authorization", d.bearer())));
        assertThat(ledger.size()).isZero();

        mockMvc.perform(delete("/api/bills/" + id).header("Authorization", d.bearer()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("bill_already_cancelled"));

        // Still listed, still fetchable, excluded from sales.
        mockMvc.perform(get("/api/bills/" + id).header("Authorization", d.bearer())).andExpect(status().isOk());
        mockMvc.perform(get("/api/dashboard").header("Authorization", d.bearer()))
                .andExpect(jsonPath("$.todaySales").value(0))
                .andExpect(jsonPath("$.recentBills.length()").value(0));
    }

    @Test
    void aBillsUdhariEntryCannotBeDeletedOnItsOwn() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null);
        batch(d, p, 10, null);
        postJson(d, "/api/bills", bill(f, "credit", null, item(p, null, 1, 300)));

        JsonNode entry = call(mockMvc.perform(get("/api/ledger").header("Authorization", d.bearer()))).get(0);
        assertThat(entry.get("billNo").asText()).isEqualTo("B-0001");
        mockMvc.perform(delete("/api/ledger/" + entry.get("id").asText()).header("Authorization", d.bearer()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("entry_linked_to_bill"));
        assertThat(balance(d, f)).isEqualTo(300.0);
    }

    // ---------- delete guards ----------

    @Test
    void farmerWithHistoryCannotBeDeleted() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d);
        postJson(d, "/api/ledger/credit", Map.of("farmerId", f, "amount", 100.0));
        mockMvc.perform(delete("/api/farmers/" + f).header("Authorization", d.bearer()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("farmer_has_history"));
    }

    @Test
    void productOnABillCannotBeDeleted_returns409Not500() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d), p = product(d, 0, null);
        batch(d, p, 10, null);
        postJson(d, "/api/bills", bill(f, "cash", null, item(p, null, 1, 100)));
        mockMvc.perform(delete("/api/products/" + p).header("Authorization", d.bearer()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("product_in_use"));
    }

    // ---------- statement, low stock ----------

    @Test
    void statementShowsEntriesOldestFirstWithRunningBalance() throws Exception {
        var d = helpers.createDealer();
        String f = farmer(d);
        postJson(d, "/api/ledger/credit", Map.of("farmerId", f, "amount", 1000.0, "note", "seeds"));
        postJson(d, "/api/ledger/payment", Map.of("farmerId", f, "amount", 400.0));
        postJson(d, "/api/ledger/credit", Map.of("farmerId", f, "amount", 50.5));

        JsonNode s = call(mockMvc.perform(get("/api/farmers/" + f + "/statement").header("Authorization", d.bearer()))
                .andExpect(status().isOk()));
        assertThat(s.get("totalCredit").decimalValue()).isEqualByComparingTo("1050.50");
        assertThat(s.get("totalPayment").decimalValue()).isEqualByComparingTo("400");
        assertThat(s.get("entries").get(0).get("balanceAfter").decimalValue()).isEqualByComparingTo("1000");
        assertThat(s.get("entries").get(1).get("balanceAfter").decimalValue()).isEqualByComparingTo("600");
        assertThat(s.get("entries").get(2).get("balanceAfter").decimalValue()).isEqualByComparingTo("650.50");
        assertThat(s.get("farmer").get("outstandingBalance").decimalValue()).isEqualByComparingTo("650.50");
    }

    @Test
    void statementOfAnotherDealersFarmerIs404() throws Exception {
        var a = helpers.createDealer();
        var b = helpers.createDealer();
        String f = farmer(a);
        mockMvc.perform(get("/api/farmers/" + f + "/statement").header("Authorization", b.bearer()))
                .andExpect(status().isNotFound());
    }

    @Test
    void lowStockIsFlaggedOnProductsAndCountedOnDashboard() throws Exception {
        var d = helpers.createDealer();
        String p = call(postJson(d, "/api/products", Map.of(
                "name", "Urea", "category", "fertilizer", "lowStockThreshold", 20.0))).get("id").asText();
        batch(d, p, 15, null);

        JsonNode products = call(mockMvc.perform(get("/api/products").header("Authorization", d.bearer())));
        assertThat(products.get(0).get("lowStock").asBoolean()).isTrue();
        assertThat(products.get(0).get("totalQuantity").decimalValue()).isEqualByComparingTo("15");

        batch(d, p, 10, null);
        mockMvc.perform(get("/api/dashboard").header("Authorization", d.bearer()))
                .andExpect(jsonPath("$.lowStock").value(0));
    }
}
