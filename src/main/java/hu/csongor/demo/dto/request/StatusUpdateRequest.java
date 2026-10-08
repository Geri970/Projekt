package hu.csongor.demo.dto.request;

// Tanári döntés egy jelentkezésről: { "teacherId": 3, "statusz": "JOVAHAGYVA" } (vagy "ELUTASITVA", "FUGGOBEN")
public class StatusUpdateRequest {

    private Integer teacherId;
    private String statusz;

    public Integer getTeacherId() { return teacherId; }
    public void setTeacherId(Integer teacherId) { this.teacherId = teacherId; }

    public String getStatusz() { return statusz; }
    public void setStatusz(String statusz) { this.statusz = statusz; }
}
