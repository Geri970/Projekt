package hu.csongor.demo.entity;

// Az iskola állapota (az iskolak.status oszlopban szövegként tárolva).
//   PENDING  – az alapítási kérelmet az admin még nem bírálta el
//   APPROVED – elfogadva, az iskola használható (ide lehet csatlakozni, ide lehet szakkört tenni)
//   REJECTED – elutasítva
public final class SchoolStatus {

    public static final String PENDING = "PENDING";
    public static final String APPROVED = "APPROVED";
    public static final String REJECTED = "REJECTED";

    private SchoolStatus() {
    }

    // A régi adatok kisbetűvel is tárolhatják ("approved"), ezért a kis- és nagybetű nem számít
    public static boolean isApproved(String status) {
        return APPROVED.equalsIgnoreCase(status);
    }
}