package com.agridesk.service;

import com.agridesk.common.ApiException;
import com.agridesk.common.Money;
import com.agridesk.dto.product.*;
import com.agridesk.entity.Dealer;
import com.agridesk.entity.Product;
import com.agridesk.entity.StockBatch;
import com.agridesk.repository.BillItemRepository;
import com.agridesk.repository.DealerRepository;
import com.agridesk.repository.ProductRepository;
import com.agridesk.repository.StockBatchRepository;
import com.agridesk.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@RequiredArgsConstructor
public class InventoryService {

    private final ProductRepository productRepository;
    private final StockBatchRepository stockBatchRepository;
    private final DealerRepository dealerRepository;
    private final BillItemRepository billItemRepository;

    @Transactional(readOnly = true)
    public List<ProductResponse> listProducts() {
        return productRepository
                .findByDealer_IdOrderByNameAsc(CurrentUser.dealerId())
                .stream().map(ProductResponse::from).toList();
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest req) {
        Dealer dealer = dealerRepository.findById(CurrentUser.dealerId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "dealer_not_found"));
        Product product = Product.builder().dealer(dealer).build();
        apply(product, req);
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateProduct(String id, ProductRequest req) {
        Product product = find(id);
        apply(product, req);
        return ProductResponse.from(product);
    }

    private void apply(Product p, ProductRequest req) {
        p.setName(req.name().trim());
        p.setCategory(req.category());
        p.setUnit(req.unit() == null || req.unit().isBlank() ? "kg" : req.unit().trim());
        p.setHsnCode(FarmerService.blankToNull(req.hsnCode()));
        p.setGstRate(req.gstRate() == null ? BigDecimal.ZERO : req.gstRate().setScale(2, RoundingMode.HALF_UP));
        p.setLowStockThreshold(req.lowStockThreshold());
    }

    /** Products that appear on any bill cannot be deleted (invoices must stay intact). */
    @Transactional
    public void deleteProduct(String id) {
        Product product = find(id);
        if (billItemRepository.existsByProduct_Id(product.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, "product_in_use");
        }
        productRepository.delete(product);
    }

    @Transactional
    public StockBatchResponse addStock(StockBatchRequest req) {
        Product product = productRepository.findByIdAndDealer_Id(req.productId(), CurrentUser.dealerId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "product_not_found"));
        StockBatch batch = StockBatch.builder()
                .batchNo(FarmerService.blankToNull(req.batchNo()))
                .quantity(req.quantity().setScale(3, RoundingMode.HALF_UP))
                .costPrice(Money.rupees(req.costPrice()))
                .sellingPrice(Money.rupees(req.sellingPrice()))
                .expiryDate(req.expiryDate())
                .supplierName(FarmerService.blankToNull(req.supplierName()))
                .product(product)
                .build();
        batch = stockBatchRepository.save(batch);
        product.getStockBatches().add(batch);
        return StockBatchResponse.from(batch);
    }

    @Transactional(readOnly = true)
    public List<ExpiringBatchResponse> listExpiring() {
        Instant now = Instant.now();
        return stockBatchRepository.findExpiring(CurrentUser.dealerId(), now, now.plus(30, ChronoUnit.DAYS))
                .stream().map(ExpiringBatchResponse::from).toList();
    }

    private Product find(String id) {
        return productRepository.findByIdAndDealer_Id(id, CurrentUser.dealerId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "product_not_found"));
    }
}
