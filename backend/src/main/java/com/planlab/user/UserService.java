package com.planlab.user;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business rules of the accounts (CDCF IU_1 to IU_7).
 *
 * Demo authentication: the password is checked with BCrypt at login, then the frontend sends the id of the
 * user in the X-User-Id header. There is no session and no token, so this header can be forged:
 * it is only meant for demonstrations and will be replaced by Spring Security.
 *
 * Rules:
 * - only an administrator creates, deactivates, reactivates and deletes accounts (IU_1, IU_2, IU_3);
 * - an administrator cannot deactivate or delete their own account, so one administrator always remains;
 * - an inactive account, or one whose departure date is passed, cannot log in (IU_3, CDCF 2.3.5);
 * - every user changes their own name and password (IU_6, IU_7).
 */
@Service
@Transactional(readOnly = true)
public class UserService {

    private static final Sort BY_NAME = Sort.by("lastName", "firstName");

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    UserService(UserRepository users) {
        this.users = users;
    }

    /** IU_4: wrong email or password gives 401 (same message for both), a disabled account gives 403. */
    public CurrentUser authenticate(String email, String password) {
        AppUser user = users.findByEmailIgnoreCase(email.trim())
                .filter(found -> passwordEncoder.matches(password, found.getPasswordHash()))
                .orElseThrow(() -> new NotAuthenticatedException("Wrong email or password"));
        if (!user.canLogIn(LocalDate.now())) {
            throw new ForbiddenException("This account is disabled");
        }
        return CurrentUser.from(user);
    }

    /** The user with this id if they can log in. Used to read the X-User-Id header. */
    public Optional<CurrentUser> findActive(Long id) {
        LocalDate today = LocalDate.now();
        return users.findById(id).filter(user -> user.canLogIn(today)).map(CurrentUser::from);
    }

    /** Administrators see every account; the others see the active accounts (to add a collaborator, PJ_7). */
    public List<UserResponse> findAll(CurrentUser user) {
        LocalDate today = LocalDate.now();
        return users.findAll(BY_NAME).stream()
                .filter(found -> user.admin() || found.canLogIn(today))
                .map(UserResponse::from)
                .toList();
    }

    /** IU_1: the account is created active. */
    @Transactional
    public UserResponse create(UserCreateRequest request, CurrentUser by) {
        checkAdmin(by);
        String email = request.email().trim();
        if (users.existsByEmailIgnoreCase(email)) {
            throw new UserConflictException("An account already uses this email");
        }
        if (request.arrivalDate() != null
                && request.departureDate() != null
                && request.departureDate().isBefore(request.arrivalDate())) {
            throw new InvalidUserException("The departure date must not be before the arrival date");
        }
        PasswordRules.check(request.password());
        AppUser user = new AppUser();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setAdmin(request.admin());
        user.setTechnical(request.technical());
        user.setTechManager(request.techManager());
        user.setArrivalDate(request.arrivalDate());
        user.setDepartureDate(request.departureDate());
        return UserResponse.from(users.save(user));
    }

    /** IU_3: the data of the account is kept, only the status changes. */
    @Transactional
    public UserResponse setActive(Long id, boolean active, CurrentUser by) {
        checkAdmin(by);
        AppUser user = find(id);
        if (user.isActive() == active) {
            throw new UserConflictException("The account already has this status");
        }
        if (!active && id.equals(by.id())) {
            throw new UserConflictException("An administrator cannot deactivate their own account");
        }
        user.setActive(active);
        return UserResponse.from(user);
    }

    /** IU_2: the participations and assignments of the account are deleted with it (ON DELETE CASCADE). */
    @Transactional
    public void delete(Long id, CurrentUser by) {
        checkAdmin(by);
        if (id.equals(by.id())) {
            throw new UserConflictException("An administrator cannot delete their own account");
        }
        users.delete(find(id));
    }

    /** IU_6 */
    @Transactional
    public CurrentUser updateProfile(CurrentUser current, ProfileRequest request) {
        AppUser user = find(current.id());
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        return CurrentUser.from(user);
    }

    /** IU_7. The temporary block after too many failures is not handled yet. */
    @Transactional
    public void changePassword(CurrentUser current, PasswordChangeRequest request) {
        AppUser user = find(current.id());
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new InvalidPasswordException("The current password is wrong");
        }
        if (!request.newPassword().equals(request.confirmation())) {
            throw new InvalidPasswordException("The confirmation is different from the new password");
        }
        if (request.newPassword().equals(request.currentPassword())) {
            throw new InvalidPasswordException("The new password must be different from the current one");
        }
        PasswordRules.check(request.newPassword());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
    }

    private AppUser find(Long id) {
        return users.findById(id).orElseThrow(() -> new UserNotFoundException(id));
    }

    private static void checkAdmin(CurrentUser user) {
        if (!user.admin()) {
            throw new ForbiddenException("Only an administrator can manage the accounts");
        }
    }
}
