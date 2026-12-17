package com.planlab.user;

import org.springframework.core.MethodParameter;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

/**
 * Gives a CurrentUser to every controller method that declares one, from the X-User-Id header.
 * A method without a CurrentUser parameter never reads the header.
 * Missing header, invalid id, unknown or disabled user: 401.
 */
@Component
class CurrentUserResolver implements HandlerMethodArgumentResolver {

    static final String HEADER = "X-User-Id";

    private final UserService users;

    CurrentUserResolver(UserService users) {
        this.users = users;
    }

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.getParameterType() == CurrentUser.class;
    }

    @Override
    public CurrentUser resolveArgument(
            MethodParameter parameter,
            ModelAndViewContainer mavContainer,
            NativeWebRequest request,
            WebDataBinderFactory binderFactory) {
        String header = request.getHeader(HEADER);
        if (header == null || header.isBlank()) {
            throw new NotAuthenticatedException("Not logged in");
        }
        long id;
        try {
            id = Long.parseLong(header.trim());
        } catch (NumberFormatException e) {
            throw new NotAuthenticatedException("Invalid user id");
        }
        return users.findActive(id).orElseThrow(() -> new NotAuthenticatedException("Unknown or disabled user"));
    }
}
