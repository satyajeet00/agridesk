package com.agridesk.common;

import org.springframework.http.HttpStatus;

/** Indian mobile numbers: stored as 10 digits starting 6-9. Accepts +91 / 91 / 0 prefixes and spaces. */
public final class Phones {
    private Phones() {}

    public static String normalize(String raw) {
        if (raw == null) throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_phone");
        String digits = raw.replaceAll("\\D", "");
        if (digits.length() == 12 && digits.startsWith("91")) digits = digits.substring(2);
        else if (digits.length() == 11 && digits.startsWith("0")) digits = digits.substring(1);
        if (!digits.matches("[6-9]\\d{9}")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_phone");
        }
        return digits;
    }
}
