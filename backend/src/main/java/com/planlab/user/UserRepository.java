package com.planlab.user;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** Database access for the users. Package-private: the rest of the application goes through UserService. */
interface UserRepository extends JpaRepository<AppUser, Long> {

    Optional<AppUser> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);
}
