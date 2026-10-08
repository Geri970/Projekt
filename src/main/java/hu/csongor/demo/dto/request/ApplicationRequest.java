package hu.csongor.demo.dto.request;

// Jelentkezés kérés: { "userId": 1, "clubId": 5 }
public class ApplicationRequest {

    private Integer userId;
    private Integer clubId;

    public Integer getUserId() { return userId; }
    public void setUserId(Integer userId) { this.userId = userId; }

    public Integer getClubId() { return clubId; }
    public void setClubId(Integer clubId) { this.clubId = clubId; }
}