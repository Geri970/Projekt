package hu.csongor.demo.dto.request;

// Értékelés kérés: { "userId": 2, "clubId": 5, "star": 4, "opinion": "..." }
public class RatingRequest {

    private Integer userId;
    private Integer clubId;
    private Integer star;
    private String opinion;

    public Integer getUserId() { return userId; }
    public void setUserId(Integer userId) { this.userId = userId; }

    public Integer getClubId() { return clubId; }
    public void setClubId(Integer clubId) { this.clubId = clubId; }

    public Integer getStar() { return star; }
    public void setStar(Integer star) { this.star = star; }

    public String getOpinion() { return opinion; }
    public void setOpinion(String opinion) { this.opinion = opinion; }
}
