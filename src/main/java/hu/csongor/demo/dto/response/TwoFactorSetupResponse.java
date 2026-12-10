package hu.csongor.demo.dto.response;

// A 2FA beállításának első lépése: a titok (kézi beírásra, 4-es csoportokban jeleníthető meg) és az alkalmazásba importálható otpauth cím.
public record TwoFactorSetupResponse(
        String secret,
        String otpauthUrl) {
}