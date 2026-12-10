package hu.csongor.demo.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

// Egy felhasználó kapcsolata egy iskolával (csatlakozási kérelem, majd tagság). Egy felhasználó egy iskolával legfeljebb egy sort kap.
@Entity
@Table(name = "iskola_tagsagok")
public class SchoolMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "school_id")
    private Integer schoolId;

    @Column(name = "user_id")
    private Integer userId;

    // DIAK / TANAR (lásd Role): az iskolán belüli szerepkör
    @Column(name = "role")
    private String role;

    // Az iskola alapítója (az admin jóváhagyásakor kapja a tanári rangot)
    @Column(name = "is_founder")
    private Boolean founder;

    // PENDING / ACTIVE / REJECTED (lásd MembershipStatus)
    @Column(name = "status")
    private String status;

    @Column(name = "requested_at")
    private LocalDateTime requestedAt;

    @Column(name = "decided_at")
    private LocalDateTime decidedAt;

    // Aki a kérelemről döntött (felhasználó azonosító)
    @Column(name = "decided_by")
    private Integer decidedBy;

    // A meghívó, amellyel a tag csatlakozott (kérelemmel csatlakozóknál üres)
    @Column(name = "invite_id")
    private Integer inviteId;

    public Integer getId() { return id; }

    public Integer getSchoolId() { return schoolId; }
    public void setSchoolId(Integer schoolId) { this.schoolId = schoolId; }

    public Integer getUserId() { return userId; }
    public void setUserId(Integer userId) { this.userId = userId; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public Boolean getFounder() { return founder; }
    public void setFounder(Boolean founder) { this.founder = founder; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getRequestedAt() { return requestedAt; }
    public void setRequestedAt(LocalDateTime requestedAt) { this.requestedAt = requestedAt; }

    public LocalDateTime getDecidedAt() { return decidedAt; }
    public void setDecidedAt(LocalDateTime decidedAt) { this.decidedAt = decidedAt; }

    public Integer getDecidedBy() { return decidedBy; }
    public void setDecidedBy(Integer decidedBy) { this.decidedBy = decidedBy; }

    public Integer getInviteId() { return inviteId; }
    public void setInviteId(Integer inviteId) { this.inviteId = inviteId; }
}
