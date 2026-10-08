package hu.csongor.demo.dto.request;

// Szakkör létrehozása / módosítása:
// { "name": "Robotika", "leiras": "...", "idopont": "Kedd 15:00–17:00", "helyszin": "204-es terem",
//   "maxLetszam": 20, "kategoria": "SZAKKOR", "teacherId": 3 }
// A schoolId elhagyható: ilyenkor a tanár eddigi szakkörének iskoláját használjuk.
public class ClubRequest {

    private String name;
    private String leiras;
    private String idopont;
    private String helyszin;
    private Integer maxLetszam;
    private String kategoria;   // "SZAKKOR" vagy "SPORT"; elhagyva SZAKKOR
    private Integer teacherId;  // a műveletet végző tanár
    private Integer schoolId;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getLeiras() { return leiras; }
    public void setLeiras(String leiras) { this.leiras = leiras; }

    public String getIdopont() { return idopont; }
    public void setIdopont(String idopont) { this.idopont = idopont; }

    public String getHelyszin() { return helyszin; }
    public void setHelyszin(String helyszin) { this.helyszin = helyszin; }

    public Integer getMaxLetszam() { return maxLetszam; }
    public void setMaxLetszam(Integer maxLetszam) { this.maxLetszam = maxLetszam; }

    public String getKategoria() { return kategoria; }
    public void setKategoria(String kategoria) { this.kategoria = kategoria; }

    public Integer getTeacherId() { return teacherId; }
    public void setTeacherId(Integer teacherId) { this.teacherId = teacherId; }

    public Integer getSchoolId() { return schoolId; }
    public void setSchoolId(Integer schoolId) { this.schoolId = schoolId; }
}

