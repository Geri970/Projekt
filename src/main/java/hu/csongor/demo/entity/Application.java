package hu.csongor.demo.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
@Entity
@Table(name = "jelentkezesek")
public class Application {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "user_id")
    private Integer userId;

    @Column(name = "szakkor_id")
    private Integer clubId;

    @Column(name = "created_at")
    private LocalDateTime jelentkezesDatum;

    // FUGGOBEN / JOVAHAGYVA / ELUTASITVA (lásd ApplicationStatus)
    @Column(name = "statusz")
    private String statusz;
    public Integer getId() {
        return id;
    }

    public Integer getUserId() {
        return userId;
    }

    public void setUserId(Integer userId) {
        this.userId = userId;
    }

    // Szabványos getter/setter név: a JSON mező minden Jackson-verzióban "clubId" lesz
    // (a régi getCLubId() névből a mezőnév függött a Jackson beállításaitól).
    public Integer getClubId() {
        return clubId;
    }

    public void setClubId(Integer clubId) {
        this.clubId = clubId;
    }

    public LocalDateTime getJelentkezesDatum() {
        return jelentkezesDatum;
    }

    public void setJelentkezesDatum(
            LocalDateTime jelentkezesDatum) {

        this.jelentkezesDatum = jelentkezesDatum;
    }

    public String getStatusz() {
        return statusz;
    }

    public void setStatusz(String statusz) {
        this.statusz = statusz;
    }
}