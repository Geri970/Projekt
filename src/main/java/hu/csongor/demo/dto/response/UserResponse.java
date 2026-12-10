package hu.csongor.demo.dto.response;

import java.time.LocalDateTime;

// A felhasználó adatai a tanári felhasználókezelő oldalnak (jelszót soha nem tartalmaz).
//   role   – "DIAK", "TANAR" vagy "SUPERADMIN"
//   banned – tiltott-e a fiók
//   founder – az iskola alapítója-e (őt csak az admin kezelheti)
//   schoolName – az iskola neve; null, ha nincs iskolája
public class UserResponse {

    private final Integer id;
    private final String name;
    private final String email;
    private final String role;
    private final boolean banned;
    private final boolean founder;
    private final String schoolName;
    private final LocalDateTime createdAt;

    public UserResponse(
            Integer id,
            String name,
            String email,
            String role,
            boolean banned,
            boolean founder,
            String schoolName,
            LocalDateTime createdAt) {

        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
        this.banned = banned;
        this.founder = founder;
        this.schoolName = schoolName;
        this.createdAt = createdAt;
    }

    public Integer getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public boolean isBanned() { return banned; }
    public boolean isFounder() { return founder; }
    public String getSchoolName() { return schoolName; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
