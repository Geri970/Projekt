package hu.csongor.demo.dto.response;

// A szakkör adatai a front-end számára (lista és részletek oldal is ezt használja).
public class ClubResponse {

    private final Integer id;
    private final String name;
    private final String leiras;
    private final String idopont;
    private final String helyszin;
    private final Integer maxLetszam;
    private final Long jelentkezokSzama;
    private final Double atlagErtekeles;      // null, ha még nincs értékelés
    private final Long ertekelesekSzama;
    private final String tanarNev;            // null, ha a tanár nem található
    private final String kategoria;           // "SZAKKOR" vagy "SPORT"

    public ClubResponse(
            Integer id,
            String name,
            String leiras,
            String idopont,
            String helyszin,
            Integer maxLetszam,
            Long jelentkezokSzama,
            Double atlagErtekeles,
            Long ertekelesekSzama,
            String tanarNev,
            String kategoria) {

        this.id = id;
        this.name = name;
        this.leiras = leiras;
        this.idopont = idopont;
        this.helyszin = helyszin;
        this.maxLetszam = maxLetszam;
        this.jelentkezokSzama = jelentkezokSzama;
        this.atlagErtekeles = atlagErtekeles;
        this.ertekelesekSzama = ertekelesekSzama;
        this.tanarNev = tanarNev;
        this.kategoria = kategoria;
    }

    public Integer getId() { return id; }
    public String getName() { return name; }
    public String getLeiras() { return leiras; }
    public String getIdopont() { return idopont; }
    public String getHelyszin() { return helyszin; }
    public Integer getMaxLetszam() { return maxLetszam; }
    public Long getJelentkezokSzama() { return jelentkezokSzama; }
    public Double getAtlagErtekeles() { return atlagErtekeles; }
    public Long getErtekelesekSzama() { return ertekelesekSzama; }
    public String getTanarNev() { return tanarNev; }
    public String getKategoria() { return kategoria; }
}