package com.planlab.user;

import java.util.ArrayList;
import java.util.List;

/** Password rules of IU_7: at least 10 characters with an uppercase, a lowercase, a digit and a special character. */
final class PasswordRules {

    static final int MIN_LENGTH = 10;

    private PasswordRules() {}

    /** Throws InvalidPasswordException (400) listing the rules that are not met. */
    static void check(String password) {
        List<String> missing = new ArrayList<>();
        if (password.length() < MIN_LENGTH) {
            missing.add("at least " + MIN_LENGTH + " characters");
        }
        if (password.chars().noneMatch(Character::isUpperCase)) {
            missing.add("an uppercase letter");
        }
        if (password.chars().noneMatch(Character::isLowerCase)) {
            missing.add("a lowercase letter");
        }
        if (password.chars().noneMatch(Character::isDigit)) {
            missing.add("a digit");
        }
        if (password.chars().allMatch(Character::isLetterOrDigit)) {
            missing.add("a special character");
        }
        if (!missing.isEmpty()) {
            throw new InvalidPasswordException("The password needs " + String.join(", ", missing));
        }
    }
}
