package hu.csongor.demo.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

// Egy iskola-alapítási kérelem részletei (kapcsolattartási és igazoló adatok). Külön táblában van, mert személyes adatokat
// is tartalmaz (telefon, e-mail), az iskolak tábla viszont nyilvános listákba kerül.
@Entity
@Table(name = "iskola_kerelmek")
public class SchoolRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    // Az iskola, amelyre a kérelem vonatkozik (egy iskolához egy kérelem tartozik)
    @Column(name = "school_id")
    private Integer schoolId;

    @Column(name = "maintainer")
    private String fenntarto;
    @Column(name = "website")
    private String weboldal;
    @Column(name = "postal_code")
    private String iranyitoszam;
    @Column(name = "street")
    private String utca;
    @Column(name = "office_phone")
    private String titkarsagTelefon;
    @Column(name = "school_email")
    private String iskolaEmail;

    @Column(name = "principal_name")
    private String igazgatoNev;
    @Column(name = "deputy_name")
    private String igazgatohelyettesNev;
    @Column(name = "principal_email")
    private String igazgatoEmail;

    @Column(name = "requester_name")
    private String kerelmezoNev;
    @Column(name = "requester_position")
    private String beosztas;
    @Column(name = "requester_phone")
    private String kerelmezoTelefon;
    @Column(name = "requester_email")
    private String kerelmezoEmail;

    // Az igazoló dokumentum: a lemezen tárolt (véletlen) név, a feltöltött eredeti név és a méret bájtban
    @Column(name = "document_file")
    private String dokumentumFajl;
    @Column(name = "document_name")
    private String dokumentumNev;
    @Column(name = "document_size")
    private Long dokumentumMeret;

    // Mikor fogadta el a kérelmező az adatkezelést és tette meg a nyilatkozatot
    @Column(name = "consent_at")
    private LocalDateTime consentAt;

    @Column(name = "rejection_reason")
    private String elutasitasOka;
    @Column(name = "decided_at")
    private LocalDateTime decidedAt;

    public Integer getId() { return id; }

    public Integer getSchoolId() { return schoolId; }
    public void setSchoolId(Integer schoolId) { this.schoolId = schoolId; }

    public String getFenntarto() { return fenntarto; }
    public void setFenntarto(String fenntarto) { this.fenntarto = fenntarto; }

    public String getWeboldal() { return weboldal; }
    public void setWeboldal(String weboldal) { this.weboldal = weboldal; }

    public String getIranyitoszam() { return iranyitoszam; }
    public void setIranyitoszam(String iranyitoszam) { this.iranyitoszam = iranyitoszam; }

    public String getUtca() { return utca; }
    public void setUtca(String utca) { this.utca = utca; }

    public String getTitkarsagTelefon() { return titkarsagTelefon; }
    public void setTitkarsagTelefon(String titkarsagTelefon) { this.titkarsagTelefon = titkarsagTelefon; }

    public String getIskolaEmail() { return iskolaEmail; }
    public void setIskolaEmail(String iskolaEmail) { this.iskolaEmail = iskolaEmail; }

    public String getIgazgatoNev() { return igazgatoNev; }
    public void setIgazgatoNev(String igazgatoNev) { this.igazgatoNev = igazgatoNev; }

    public String getIgazgatohelyettesNev() { return igazgatohelyettesNev; }
    public void setIgazgatohelyettesNev(String igazgatohelyettesNev) { this.igazgatohelyettesNev = igazgatohelyettesNev; }

    public String getIgazgatoEmail() { return igazgatoEmail; }
    public void setIgazgatoEmail(String igazgatoEmail) { this.igazgatoEmail = igazgatoEmail; }

    public String getKerelmezoNev() { return kerelmezoNev; }
    public void setKerelmezoNev(String kerelmezoNev) { this.kerelmezoNev = kerelmezoNev; }

    public String getBeosztas() { return beosztas; }
    public void setBeosztas(String beosztas) { this.beosztas = beosztas; }

    public String getKerelmezoTelefon() { return kerelmezoTelefon; }
    public void setKerelmezoTelefon(String kerelmezoTelefon) { this.kerelmezoTelefon = kerelmezoTelefon; }

    public String getKerelmezoEmail() { return kerelmezoEmail; }
    public void setKerelmezoEmail(String kerelmezoEmail) { this.kerelmezoEmail = kerelmezoEmail; }

    public String getDokumentumFajl() { return dokumentumFajl; }
    public void setDokumentumFajl(String dokumentumFajl) { this.dokumentumFajl = dokumentumFajl; }

    public String getDokumentumNev() { return dokumentumNev; }
    public void setDokumentumNev(String dokumentumNev) { this.dokumentumNev = dokumentumNev; }

    public Long getDokumentumMeret() { return dokumentumMeret; }
    public void setDokumentumMeret(Long dokumentumMeret) { this.dokumentumMeret = dokumentumMeret; }

    public LocalDateTime getConsentAt() { return consentAt; }
    public void setConsentAt(LocalDateTime consentAt) { this.consentAt = consentAt; }

    public String getElutasitasOka() { return elutasitasOka; }
    public void setElutasitasOka(String elutasitasOka) { this.elutasitasOka = elutasitasOka; }

    public LocalDateTime getDecidedAt() { return decidedAt; }
    public void setDecidedAt(LocalDateTime decidedAt) { this.decidedAt = decidedAt; }
}
