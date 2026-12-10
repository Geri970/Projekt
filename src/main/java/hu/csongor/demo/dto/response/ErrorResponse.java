package hu.csongor.demo.dto.response;

// Hibaválasz a kliensnek.
//   field   – melyik mezőre vonatkozik ("username", "email", "password", "credentials"); általános hibánál 0
//   message – magyar szöveg a felhasználónak
public record ErrorResponse(
        String field,
        String message) {
}