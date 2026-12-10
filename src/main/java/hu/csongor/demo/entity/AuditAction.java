package hu.csongor.demo.entity;

// A naplóban rögzített műveletek kulcsai (a naplo.action oszlopban szövegként tárolva). A front-end ezekhez rendel magyar feliratot.
public final class AuditAction {

    public static final String SCHOOL_APPROVED = "SCHOOL_APPROVED";
    public static final String SCHOOL_REJECTED = "SCHOOL_REJECTED";
    public static final String SCHOOL_SUSPENDED = "SCHOOL_SUSPENDED";
    public static final String SCHOOL_UNSUSPENDED = "SCHOOL_UNSUSPENDED";
    public static final String ROLE_GRANTED = "ROLE_GRANTED";
    public static final String ROLE_REVOKED = "ROLE_REVOKED";
    public static final String USER_BANNED = "USER_BANNED";
    public static final String USER_UNBANNED = "USER_UNBANNED";
    public static final String USER_DELETED = "USER_DELETED";
    public static final String ADMIN_LOGIN = "ADMIN_LOGIN";
    public static final String LOGIN_2FA_FAILED = "LOGIN_2FA_FAILED";
    public static final String TWO_FACTOR_ENABLED = "TWO_FACTOR_ENABLED";
    public static final String TWO_FACTOR_DISABLED = "TWO_FACTOR_DISABLED";

    public static final String TARGET_SCHOOL = "SCHOOL";
    public static final String TARGET_USER = "USER";

    private AuditAction() {
    }
}
