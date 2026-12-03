package com.agridesk.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Rupee arithmetic. Every stored amount is rounded HALF_UP to paise. */
public final class Money {
    private Money() {}

    public static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    public static BigDecimal of(Double v) {
        return v == null ? BigDecimal.ZERO : rupees(BigDecimal.valueOf(v));
    }

    public static BigDecimal rupees(BigDecimal v) {
        return v == null ? BigDecimal.ZERO.setScale(2) : v.setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal qty(Double v) {
        return v == null ? BigDecimal.ZERO : BigDecimal.valueOf(v).setScale(3, RoundingMode.HALF_UP);
    }

    /** amount x rate% rounded to paise. */
    public static BigDecimal percent(BigDecimal amount, BigDecimal rate) {
        if (rate == null || rate.signum() == 0) return BigDecimal.ZERO.setScale(2);
        return rupees(amount.multiply(rate).divide(HUNDRED, 6, RoundingMode.HALF_UP));
    }

    public static Double toDouble(BigDecimal v) {
        return v == null ? null : v.doubleValue();
    }
}
