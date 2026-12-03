package com.agridesk.common;

import org.springframework.http.HttpStatusCode;
import org.springframework.web.server.ResponseStatusException;

/** A ResponseStatusException whose reason is a stable, machine-readable error code (e.g. "insufficient_stock"). */
public class ApiException extends ResponseStatusException {
    public ApiException(HttpStatusCode status, String code) {
        super(status, code);
    }
}
