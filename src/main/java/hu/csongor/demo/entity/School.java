package hu.csongor.demo.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "iskolak")
public class School {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "name")
    private String name;

    @Column(name = "city")
    private String varos;

    @Column(name = "description")
    private String leiras;

    @Column(name = "status")
    private String statusz;

    // OM azonosító (6 számjegy) és intézménytípus (lásd SchoolType); a régi iskoláknál null
    @Column(name = "om_id")
    private String omAzonosito;
    @Column(name = "institution_type")
    private String intezmenyTipus;

    // Az alapítási kérelmet benyújtó felhasználó (a jóváhagyáskor tanár lesz); a régi iskoláknál null
    @Column(name = "founder_id")
    private Integer founderId;
    @Column(name = "created_at",  updatable = false)
    private LocalDateTime createdAt;
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;
    @Column(name = "is_deleted")
    private Boolean isDeleted;

    public Integer getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getVaros() {
        return varos;
    }

    public void setVaros(String varos) {
        this.varos = varos;
    }

    public String getLeiras() {
        return leiras;
    }

    public void setLeiras(String leiras) {
        this.leiras = leiras;
    }

    public String getStatusz() {
        return statusz;
    }

    public void setStatusz(String statusz) {
        this.statusz = statusz;
    }
    public String getOmAzonosito() {return omAzonosito;}
    public void setOmAzonosito(String omAzonosito) {this.omAzonosito = omAzonosito;}
    public String getIntezmenyTipus() {return intezmenyTipus;}
    public void setIntezmenyTipus(String intezmenyTipus) {this.intezmenyTipus = intezmenyTipus;}
    public Integer getFounderId() {return founderId;}
    public void setFounderId(Integer founderId) {this.founderId = founderId;}
    public LocalDateTime getCreatedAt() {return createdAt;}
    public void setCreatedAt(LocalDateTime createdAt) {this.createdAt = createdAt;}
    public LocalDateTime getUpdatedAt() {return updatedAt;}
    public void setUpdatedAt(LocalDateTime updatedAt) {this.updatedAt = updatedAt;}
    public LocalDateTime getDeletedAt() {return deletedAt;}
    public void setDeletedAt(LocalDateTime deletedAt) {this.deletedAt = deletedAt;}
    public Boolean getIsDeleted() {return isDeleted;}
    public void setIsDeleted(Boolean isDeleted) {this.isDeleted = isDeleted;}
}
