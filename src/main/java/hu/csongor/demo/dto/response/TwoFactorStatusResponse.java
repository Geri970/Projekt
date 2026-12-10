package hu.csongor.demo.dto.response;

// Be van-e kapcsolva a kétlépcsős bejelentkezés a felhasználónál.
public record TwoFactorStatusResponse(boolean enabled) {
}