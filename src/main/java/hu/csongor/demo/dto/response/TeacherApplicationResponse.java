package hu.csongor.demo.dto.response;

import java.time.LocalDateTime;

// Egy jelentkezés a tanár nézetében: ki jelentkezett melyik szakkörére, és mi az állapota.
public class TeacherApplicationResponse {

    private final Integer id;
    private final Integer clubId;
    private final String clubName;
    private final Integer userId;
    private final String userName;
    private final String userEmail;
    private final String statusz;
    private final LocalDateTime jelentkezesDatum;

    public TeacherApplicationResponse(
            Integer id,
            Integer clubId,
            String clubName,
            Integer userId,
            String userName,
            String userEmail,
            String statusz,
            LocalDateTime jelentkezesDatum) {

        this.id = id;
        this.clubId = clubId;
        this.clubName = clubName;
        this.userId = userId;
        this.userName = userName;
        this.userEmail = userEmail;
        this.statusz = statusz;
        this.jelentkezesDatum = jelentkezesDatum;
    }

    public Integer getId() { return id; }
    public Integer getClubId() { return clubId; }
    public String getClubName() { return clubName; }
    public Integer getUserId() { return userId; }
    public String getUserName() { return userName; }
    public String getUserEmail() { return userEmail; }
    public String getStatusz() { return statusz; }
    public LocalDateTime getJelentkezesDatum() { return jelentkezesDatum; }
}
