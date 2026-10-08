package hu.csongor.demo.dto.request;

// Hirdetmény létrehozása / módosítása:
// { "title": "Zárt nap", "content": "...", "tipus": "FONTOS", "teacherId": 3 }
// A schoolId elhagyható: ilyenkor a tanár eddigi hirdetményének iskoláját használjuk.
public class NoticeRequest {

    private String title;
    private String content;
    private String tipus;       // "FONTOS", "INFORMACIO" vagy "ESEMENY"; elhagyva INFORMACIO
    private Integer teacherId;  // a műveletet végző tanár
    private Integer schoolId;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getTipus() { return tipus; }
    public void setTipus(String tipus) { this.tipus = tipus; }

    public Integer getTeacherId() { return teacherId; }
    public void setTeacherId(Integer teacherId) { this.teacherId = teacherId; }

    public Integer getSchoolId() { return schoolId; }
    public void setSchoolId(Integer schoolId) { this.schoolId = schoolId; }
}
