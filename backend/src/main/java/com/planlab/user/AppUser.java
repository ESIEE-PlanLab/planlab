package com.planlab.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;

/** A user account of PlanLab (CDCF: profil utilisateur). Mapped to the "app_user" table (see db/migration). */
@Entity
@Table(name = "app_user")
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Login of the user (IU_4), unique whatever its case. */
    @Column(name = "email", nullable = false)
    private String email;

    /** BCrypt hash of the password, never sent by the API. */
    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "last_name", nullable = false, length = 64)
    private String lastName;

    @Column(name = "first_name", nullable = false, length = 64)
    private String firstName;

    @Column(name = "is_admin", nullable = false)
    private boolean admin;

    @Column(name = "is_technical", nullable = false)
    private boolean technical;

    @Column(name = "is_tech_manager", nullable = false)
    private boolean techManager;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "arrival_date")
    private LocalDate arrivalDate;

    /** After this date the account can no longer log in (temporary staff, CDCF 2.3.5). */
    @Column(name = "departure_date")
    private LocalDate departureDate;

    /** True if the account is active and its departure date is not passed. */
    public boolean canLogIn(LocalDate today) {
        return active && (departureDate == null || !departureDate.isBefore(today));
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public boolean isAdmin() {
        return admin;
    }

    public void setAdmin(boolean admin) {
        this.admin = admin;
    }

    public boolean isTechnical() {
        return technical;
    }

    public void setTechnical(boolean technical) {
        this.technical = technical;
    }

    public boolean isTechManager() {
        return techManager;
    }

    public void setTechManager(boolean techManager) {
        this.techManager = techManager;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public LocalDate getArrivalDate() {
        return arrivalDate;
    }

    public void setArrivalDate(LocalDate arrivalDate) {
        this.arrivalDate = arrivalDate;
    }

    public LocalDate getDepartureDate() {
        return departureDate;
    }

    public void setDepartureDate(LocalDate departureDate) {
        this.departureDate = departureDate;
    }
}
