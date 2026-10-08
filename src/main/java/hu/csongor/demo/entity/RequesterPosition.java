package hu.csongor.demo.entity;

import java.util.Set;

// A kérelmező beosztása az iskolában (az iskola_kerelmek.requester_position oszlopban szövegként tárolva).
public final class RequesterPosition {

    public static final Set<String> ALL = Set.of("TANAR", "IGAZGATO", "IGAZGATOHELYETTES", "TITKAR", "EGYEB");

    private RequesterPosition() {
    }
}
