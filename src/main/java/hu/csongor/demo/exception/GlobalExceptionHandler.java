package hu.csongor.demo.exception;

import hu.csongor.demo.dto.response.ErrorResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

// Egy helyen alakítja a hibákat egységes JSON-válasszá, így a controllerekben nincs try/catch.JSON kezelés
@RestControllerAdvice
public class GlobalExceptionHandler {

    // Saját üzleti hibák (foglalt név, hibás jelszó stb.)
    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ErrorResponse> handleApiException(ApiException exception) {
        return ResponseEntity
                .status(exception.getStatus())
                .body(new ErrorResponse(exception.getField(), exception.getMessage()));
    }

    // Hibás vagy hiányzó JSON a kérésben
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadableRequest(HttpMessageNotReadableException exception) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(new ErrorResponse(null, "Hibás kérés."));
    }

    // A feltöltött fájl nagyobb a beállított korlátnál (application.properties: spring.servlet.multipart.max-file-size)
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleTooLargeUpload(MaxUploadSizeExceededException exception) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(new ErrorResponse("document", "A fájl legfeljebb 5 MB lehet"));
    }

    // A multipart kérésből hiányzik egy kötelező rész (pl. nincs "document")
    @ExceptionHandler(MissingServletRequestPartException.class)
    public ResponseEntity<ErrorResponse> handleMissingPart(MissingServletRequestPartException exception) {
        String field = "document".equals(exception.getRequestPartName()) ? "document" : null;
        String message = field == null ? "Hibás kérés." : "Tölts fel igazoló dokumentumot";
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(new ErrorResponse(field, message));
    }
}
