package hu.csongor.demo.exception;

import org.springframework.http.HttpStatus;

// Üzleti hiba, amit a kliens is megkap(HTTP állapotkóddal és üzenettel).
public class ApiException extends RuntimeException {



    private final HttpStatus status;
    private final String field;

    public ApiException(HttpStatus status, String field, String message) {
        super(message);
        this.status = status;
        this.field = field;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getField() {
        return field;
    }
}