package hu.csongor.demo.security;

// A tokennel azonosított, ellenőrzött felhasználó. A szerepkör az adatbázisból jön, nem a tokenből.
public record AuthUser(Integer id, String role) {
}
