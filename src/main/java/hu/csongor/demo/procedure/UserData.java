package hu.csongor.demo.procedure;

import java.time.LocalDateTime;

// Egy fiók teljes adata az sp_user_get eljárásokból (adathordozó, nem JPA entitás).
// passwordHash és totpSecret csak a szerveren belül használt, a válaszokba soha nem kerül.
public record UserData(
        Integer id,
        String name,
        String email,
        String passwordHash,
        String role,
        LocalDateTime createdAt,
        String bio,
        String avatar,
        String avatarColor,
        Integer schoolId,
        String className,
        boolean banned,
        boolean deleted,
        String totpSecret,
        boolean totpEnabled,
        Long totpLastStep,
        String schoolName) {

    public boolean hasTwoFactor() {
        return totpEnabled;
    }
}
