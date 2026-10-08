package hu.csongor.demo.entity;

// Az iskolai tagság állapota (az iskola_tagsagok.status oszlopban szövegként tárolva).
//   PENDING  – a csatlakozási kérelemről az iskola tanárai még nem döntöttek
//   ACTIVE   – tag
//   REJECTED – a kérelmet elutasították (újra lehet kérni)
public final class MembershipStatus {

    public static final String PENDING = "PENDING";
    public static final String ACTIVE = "ACTIVE";
    public static final String REJECTED = "REJECTED";

    private MembershipStatus() {
    }
}