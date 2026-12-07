package com.agridesk.service;

import com.agridesk.common.ApiException;
import com.agridesk.common.Phones;
import com.agridesk.dto.settings.DealerResponse;
import com.agridesk.dto.settings.DealerUpdateRequest;
import com.agridesk.dto.settings.StaffRequest;
import com.agridesk.dto.settings.StaffResponse;
import com.agridesk.entity.Dealer;
import com.agridesk.entity.User;
import com.agridesk.repository.DealerRepository;
import com.agridesk.repository.UserRepository;
import com.agridesk.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SettingsService {

    private final DealerRepository dealerRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public DealerResponse getDealer() {
        return DealerResponse.from(dealer());
    }

    @Transactional
    public DealerResponse updateDealer(DealerUpdateRequest req) {
        Dealer dealer = dealer();
        dealer.setShopName(req.shopName().trim());
        if (req.phone() != null && !req.phone().isBlank()) dealer.setPhone(Phones.normalize(req.phone()));
        dealer.setEmail(AuthService.normalizeEmail(FarmerService.blankToNull(req.email())));
        dealer.setAddress(FarmerService.blankToNull(req.address()));
        dealer.setGstin(FarmerService.blankToNull(req.gstin()));
        if (req.language() != null) dealer.setLanguage(req.language());
        return DealerResponse.from(dealer);
    }

    @Transactional(readOnly = true)
    public List<StaffResponse> listStaff() {
        return userRepository.findByDealer_IdOrderByCreatedAtAsc(CurrentUser.dealerId())
                .stream().map(StaffResponse::from).toList();
    }

    @Transactional
    public StaffResponse addStaff(StaffRequest req) {
        String email = AuthService.optionalEmail(req.email());
        if (email != null && userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "email_already_exists");
        }
        String phone = Phones.normalize(req.phone());
        if (userRepository.existsByPhone(phone)) {
            throw new ApiException(HttpStatus.CONFLICT, "phone_already_exists");
        }
        User user = User.builder()
                .name(req.name().trim())
                .phone(phone)
                .email(email)
                .password(passwordEncoder.encode(req.password()))
                .role("staff")
                .dealer(dealer())
                .build();
        return StaffResponse.from(userRepository.save(user));
    }

    @Transactional
    public void removeStaff(String id) {
        User user = userRepository.findById(id)
                .filter(u -> u.getDealer().getId().equals(CurrentUser.dealerId()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "user_not_found"));
        if ("owner".equals(user.getRole())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "cannot_remove_owner");
        }
        userRepository.delete(user);
    }

    private Dealer dealer() {
        return dealerRepository.findById(CurrentUser.dealerId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "dealer_not_found"));
    }
}
