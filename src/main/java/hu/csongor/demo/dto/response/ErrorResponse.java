package hu.csongor.demo.dto.response;

// Hibaválasz a kliensnek.
//   field   – melyik mezőre vonatkozik ("username", "email", "password", "credentials"); általános hibánál null
//   message – a felhasználónak megjeleníthető magyar szöveg
public record ErrorResponse(
        String field,
        String message) {
}