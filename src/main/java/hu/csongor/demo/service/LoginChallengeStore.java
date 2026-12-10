package hu.csongor.demo.service;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

// A jelszó után, a 2FA-kód előtt álló belépések. A jelszó helyes megadása után a szerver véletlen "challenge" jegyet ad;
// a kódot csak ezzel lehet beváltani. A jegy 5 percig él, legfeljebb 5 hibás kódot bír, és csak egyszer használható.
// A jegyek a memóriában vannak: a szerver újraindításakor elvesznek (ilyenkor újra be kell jelentkezni).
@Component
public class LoginChallengeStore {

    private static final int TOKEN_BYTES = 32;
    private static final long LIFETIME_SECONDS = 300;
    private static final int MAX_ATTEMPTS = 5;

    private final Map<String, Challenge> challenges = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();

    public String create(Integer userId) {

        removeExpired();
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        challenges.put(token, new Challenge(userId, Instant.now().plusSeconds(LIFETIME_SECONDS), 0));
        return token;
    }

    // A jegyhez tartozó felhasználó azonosítója, ha a jegy érvényes. A hibás próbák számát a registerFailure növeli.
    public Optional<Integer> findUserId(String token) {

        Challenge challenge = token == null ? null : challenges.get(token);
        if (challenge == null || challenge.expiresAt().isBefore(Instant.now())) {
            challenges.remove(token == null ? "" : token);
            return Optional.empty();
        }
        return Optional.of(challenge.userId());
    }

    // Hibás kód után: a jegy elavul, ha elfogyott a próbálkozás
    public void registerFailure(String token) {

        challenges.computeIfPresent(token, (key, challenge) ->
                challenge.attempts() + 1 >= MAX_ATTEMPTS
                        ? null
                        : new Challenge(challenge.userId(), challenge.expiresAt(), challenge.attempts() + 1));
    }

    // Sikeres belépés után a jegy elfogy
    public void consume(String token) {
        challenges.remove(token);
    }

    private void removeExpired() {
        Instant now = Instant.now();
        challenges.values().removeIf(challenge -> challenge.expiresAt().isBefore(now));
    }

    private record Challenge(Integer userId, Instant expiresAt, int attempts) {
    }
}
