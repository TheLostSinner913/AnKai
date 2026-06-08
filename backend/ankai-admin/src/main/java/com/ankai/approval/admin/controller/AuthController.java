package com.ankai.approval.admin.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.ankai.approval.common.core.Result;
import com.ankai.approval.common.exception.BusinessException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final JdbcTemplate jdbcTemplate;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AuthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostMapping("/login")
    public Result<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        Map<String, Object> user = findUser(request.username());
        String encodedPassword = String.valueOf(user.get("password"));
        if (!passwordEncoder.matches(request.password(), encodedPassword)) {
            log.warn("登录失败：账号或密码错误，账号={}", request.username());
            throw new BusinessException(401, "账号或密码错误");
        }

        Integer status = ((Number) user.get("status")).intValue();
        if (status != 1) {
            log.warn("登录失败：账号已停用，账号={}", request.username());
            throw new BusinessException(403, "账号已停用，请联系管理员");
        }

        Long userId = ((Number) user.get("id")).longValue();
        StpUtil.login(userId);

        UserInfo userInfo = buildUserInfo(user);
        List<String> roles = findRoles(userId);
        List<String> permissions = findPermissions(userId, roles);
        LoginResponse response = new LoginResponse(
            StpUtil.getTokenValue(),
            userInfo,
            roles,
            permissions
        );
        log.info("登录成功：账号={}，用户ID={}", request.username(), userId);
        return Result.ok(response);
    }

    @PostMapping("/logout")
    public Result<Void> logout() {
        if (StpUtil.isLogin()) {
            log.info("用户退出登录：用户ID={}", StpUtil.getLoginIdAsLong());
            StpUtil.logout();
        }
        return Result.ok();
    }

    @GetMapping("/userinfo")
    public Result<UserInfoResponse> userinfo() {
        StpUtil.checkLogin();
        Long userId = StpUtil.getLoginIdAsLong();
        Map<String, Object> user = findUserById(userId);
        List<String> roles = findRoles(userId);
        List<String> permissions = findPermissions(userId, roles);
        return Result.ok(new UserInfoResponse(buildUserInfo(user), roles, permissions));
    }

    private Map<String, Object> findUser(String username) {
        List<Map<String, Object>> users = jdbcTemplate.queryForList(
            """
                SELECT u.id, u.username, u.password, u.nickname, u.dept_id, u.status, d.dept_name
                FROM sys_user u
                LEFT JOIN sys_dept d ON d.id = u.dept_id
                WHERE u.username = ? AND u.del_flag = 0
                LIMIT 1
                """,
            username
        );
        if (users.isEmpty()) {
            log.warn("登录失败：账号不存在，账号={}", username);
            throw new BusinessException(401, "账号或密码错误");
        }
        return users.get(0);
    }

    private Map<String, Object> findUserById(Long userId) {
        List<Map<String, Object>> users = jdbcTemplate.queryForList(
            """
                SELECT u.id, u.username, u.password, u.nickname, u.dept_id, u.status, d.dept_name
                FROM sys_user u
                LEFT JOIN sys_dept d ON d.id = u.dept_id
                WHERE u.id = ? AND u.del_flag = 0
                LIMIT 1
                """,
            userId
        );
        if (users.isEmpty()) {
            throw new BusinessException(401, "登录用户不存在，请重新登录");
        }
        return users.get(0);
    }

    private UserInfo buildUserInfo(Map<String, Object> user) {
        return new UserInfo(
            ((Number) user.get("id")).longValue(),
            String.valueOf(user.get("username")),
            String.valueOf(user.get("nickname")),
            user.get("dept_id") == null ? null : ((Number) user.get("dept_id")).longValue(),
            user.get("dept_name") == null ? "" : String.valueOf(user.get("dept_name"))
        );
    }

    private List<String> findRoles(Long userId) {
        return jdbcTemplate.queryForList(
            """
                SELECT r.role_key
                FROM sys_user_role ur
                JOIN sys_role r ON r.id = ur.role_id
                WHERE ur.user_id = ? AND r.status = 1 AND r.del_flag = 0
                ORDER BY r.sort, r.id
                """,
            String.class,
            userId
        );
    }

    private List<String> findPermissions(Long userId, List<String> roles) {
        if (roles.contains("admin")) {
            List<String> permissions = new ArrayList<>();
            permissions.add("*:*:*");
            permissions.addAll(jdbcTemplate.queryForList(
                "SELECT permission FROM sys_menu WHERE permission IS NOT NULL AND permission <> '' AND status = 1 AND del_flag = 0 ORDER BY id",
                String.class
            ));
            return permissions;
        }

        return jdbcTemplate.queryForList(
            """
                SELECT DISTINCT m.permission
                FROM sys_user_role ur
                JOIN sys_role_menu rm ON rm.role_id = ur.role_id
                JOIN sys_menu m ON m.id = rm.menu_id
                WHERE ur.user_id = ?
                  AND m.permission IS NOT NULL
                  AND m.permission <> ''
                  AND m.status = 1
                  AND m.del_flag = 0
                ORDER BY m.permission
                """,
            String.class,
            userId
        );
    }

    public record LoginRequest(
        @NotBlank(message = "账号不能为空") String username,
        @NotBlank(message = "密码不能为空") String password
    ) {
    }

    public record UserInfo(Long id, String username, String nickname, Long deptId, String deptName) {
    }

    public record LoginResponse(String token, UserInfo user, List<String> roles, List<String> permissions) {
    }

    public record UserInfoResponse(UserInfo user, List<String> roles, List<String> permissions) {
    }
}
