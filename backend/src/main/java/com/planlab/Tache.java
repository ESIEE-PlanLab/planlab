package com.planlab;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
public class Tache {

    public enum Type {
        GESTION,
        EXPERIMENTALE
    }

    public enum Statut {
        A_FAIRE,
        EN_COURS,
        TERMINEE
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    public String nom;

    @Enumerated(EnumType.STRING)
    public Type type = Type.GESTION;

    @Enumerated(EnumType.STRING)
    public Statut statut = Statut.A_FAIRE;

    @JsonIgnore
    @ManyToOne(optional = false)
    public Project project;

    public Long getProjectId() {
        return project == null ? null : project.id;
    }
}
