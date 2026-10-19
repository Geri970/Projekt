package hu.csongor.demo.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

// Az iskola meghívó linkje: aki a kóddal érkezik, jóváhagyás nélkül lesz az iskola tagja.
// Egy iskolának egyszerre egy érvényes meghívója van (az újonnan generált a régit visszavonja).
@Entity
@Table(name = "iskola_meghivok")
public class SchoolInvite {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "school_id")
    private Integer schoolId;

    // A link végén lévő véletlen kód (pl. K7X9-Q2MA-4RT8)
    @Column(name = "code")
    private String code;

    // Az a tanár, aki a meghívót létrehozta (a fogadó oldalon ő hív meg)
    @Column(name = "created_by")
    private Integer createdBy;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

    // Ha ki van töltve, a meghívó vissza van vonva
    @Column(name = "revoked_at")
    private LocalDateTime revokedAt;

    public Integer getId() { return id; }

    public Integer getSchoolId() { return schoolId; }
    public void setSchoolId(Integer schoolId) { this.schoolId = schoolId; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public Integer getCreatedBy() { return createdBy; }
    public void setCreatedBy(Integer createdBy) { this.createdBy = createdBy; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }

    public LocalDateTime getRevokedAt() { return revokedAt; }
    public void setRevokedAt(LocalDateTime revokedAt) { this.revokedAt = revokedAt; }

    // Érvényes: nincs visszavonva és még nem járt le
    public boolean isValidAt(LocalDateTime moment) {
        return revokedAt == null && expiresAt.isAfter(moment);
    }
}
