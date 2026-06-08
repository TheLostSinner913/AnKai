package com.ankai.approval.admin.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.ankai.approval.common.core.Result;
import com.ankai.approval.common.exception.BusinessException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/system")
public class SystemUserController {

    private static final Logger log = LoggerFactory.getLogger(SystemUserController.class);
    private static final String ADMIN_USERNAME = "admin";
    private static final String ADMIN_ROLE_KEY = "admin";

    private final JdbcTemplate jdbcTemplate;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public SystemUserController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/users")
    public Result<List<UserRow>> users() {
        checkPermission("system:user:list");
        List<UserRow> rows = queryUsers(null);
        log.info("查询用户列表成功：共{}条", rows.size());
        return Result.ok(rows);
    }

    @PostMapping("/users")
    @Transactional
    public Result<UserRow> createUser(@Valid @RequestBody CreateUserRequest request) {
        checkPermission("system:user:add");
        Long currentUserId = StpUtil.getLoginIdAsLong();
        ensureNotReservedAdminUsername(request.username());
        ensureNoAdminRole(request.roleIds());
        String encodedPassword = passwordEncoder.encode(request.password());
        KeyHolder keyHolder = new GeneratedKeyHolder();
        try {
            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(
                    """
                        INSERT INTO sys_user
                            (username, password, nickname, dept_id, phone, email, gender, status, remark, create_by)
                        VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
                        """,
                    Statement.RETURN_GENERATED_KEYS
                );
                ps.setString(1, request.username().trim());
                ps.setString(2, encodedPassword);
                ps.setString(3, request.nickname().trim());
                ps.setObject(4, request.deptId());
                ps.setString(5, blankToNull(request.phone()));
                ps.setString(6, blankToNull(request.email()));
                ps.setInt(7, normalizeStatus(request.status()));
                ps.setString(8, blankToNull(request.remark()));
                ps.setLong(9, currentUserId);
                return ps;
            }, keyHolder);
        } catch (DuplicateKeyException ex) {
            log.warn("创建用户失败：账号已存在，账号={}", request.username());
            throw new BusinessException(400, "账号已存在，请更换账号");
        }

        Long userId = requireGeneratedId(keyHolder, "创建用户失败：未获取到用户ID");
        replaceUserRoles(userId, request.roleIds());
        if (request.postIds() != null) {
            replaceUserPosts(userId, request.postIds());
        }
        log.info("创建用户成功：账号={}，用户ID={}，创建人ID={}", request.username(), userId, currentUserId);
        return Result.ok(findUserRow(userId));
    }

    @PutMapping("/users/{id}")
    @Transactional
    public Result<UserRow> updateUser(@PathVariable Long id, @Valid @RequestBody UpdateUserRequest request) {
        checkPermission("system:user:edit");
        ensureExists("sys_user", id, "用户不存在");
        Long currentUserId = StpUtil.getLoginIdAsLong();
        ensureUserIsNotAdmin(id, "系统管理员账号受保护，不能编辑");
        ensureNoAdminRole(request.roleIds());
        try {
            if (request.password() == null || request.password().isBlank()) {
                jdbcTemplate.update(
                    """
                        UPDATE sys_user
                        SET nickname = ?, dept_id = ?, phone = ?, email = ?, status = ?, remark = ?, update_by = ?
                        WHERE id = ? AND del_flag = 0
                        """,
                    request.nickname().trim(),
                    request.deptId(),
                    blankToNull(request.phone()),
                    blankToNull(request.email()),
                    normalizeStatus(request.status()),
                    blankToNull(request.remark()),
                    currentUserId,
                    id
                );
            } else {
                jdbcTemplate.update(
                    """
                        UPDATE sys_user
                        SET nickname = ?, dept_id = ?, phone = ?, email = ?, status = ?, remark = ?, password = ?, update_by = ?
                        WHERE id = ? AND del_flag = 0
                        """,
                    request.nickname().trim(),
                    request.deptId(),
                    blankToNull(request.phone()),
                    blankToNull(request.email()),
                    normalizeStatus(request.status()),
                    blankToNull(request.remark()),
                    passwordEncoder.encode(request.password()),
                    currentUserId,
                    id
                );
            }
        } catch (DuplicateKeyException ex) {
            log.warn("更新用户失败：唯一键冲突，用户ID={}", id);
            throw new BusinessException(400, "用户信息已存在，请检查账号或联系方式");
        }
        replaceUserRoles(id, request.roleIds());
        replaceUserPosts(id, request.postIds() == null ? List.of() : request.postIds());
        log.info("更新用户成功：用户ID={}，操作人ID={}", id, currentUserId);
        return Result.ok(findUserRow(id));
    }

    @DeleteMapping("/users/{id}")
    @Transactional
    public Result<Void> deleteUser(@PathVariable Long id) {
        checkPermission("system:user:remove");
        Long currentUserId = StpUtil.getLoginIdAsLong();
        if (id.equals(currentUserId)) {
            throw new BusinessException(400, "不能删除当前登录用户");
        }
        ensureExists("sys_user", id, "用户不存在");
        ensureUserIsNotAdmin(id, "系统管理员账号受保护，不能删除");
        jdbcTemplate.update("UPDATE sys_user SET del_flag = 1, update_by = ? WHERE id = ?", currentUserId, id);
        jdbcTemplate.update("DELETE FROM sys_user_role WHERE user_id = ?", id);
        jdbcTemplate.update("DELETE FROM sys_user_post WHERE user_id = ?", id);
        log.info("删除用户成功：用户ID={}，操作人ID={}", id, currentUserId);
        return Result.ok();
    }

    @GetMapping("/roles")
    public Result<List<RoleRow>> roles() {
        checkPermission("system:user:list");
        List<RoleRow> rows = jdbcTemplate.query(
            """
                SELECT r.id, r.role_name, r.role_key, r.sort, r.data_scope, r.status, COALESCE(r.remark, '') remark,
                       COUNT(u.id) user_count
                FROM sys_role r
                LEFT JOIN sys_user_role ur ON ur.role_id = r.id
                LEFT JOIN sys_user u ON u.id = ur.user_id AND u.del_flag = 0
                WHERE r.del_flag = 0
                GROUP BY r.id, r.role_name, r.role_key, r.sort, r.data_scope, r.status, r.remark
                ORDER BY r.sort, r.id
                """,
            (rs, rowNum) -> new RoleRow(
                rs.getLong("id"),
                rs.getString("role_name"),
                rs.getString("role_key"),
                rs.getInt("sort"),
                dataScopeLabel(rs.getInt("data_scope")),
                rs.getInt("data_scope"),
                rs.getInt("user_count"),
                statusLabel(rs.getInt("status")),
                rs.getInt("status"),
                rs.getString("remark"),
                queryRoleMenuIds(rs.getLong("id"))
            )
        );
        log.info("查询角色列表成功：共{}条", rows.size());
        return Result.ok(rows);
    }

    @PostMapping("/roles")
    @Transactional
    public Result<RoleRow> createRole(@Valid @RequestBody RoleRequest request) {
        checkPermission("system:role:add");
        Long currentUserId = StpUtil.getLoginIdAsLong();
        ensureRoleKeyIsNotAdmin(request.key());
        Long id;
        try {
            KeyHolder keyHolder = new GeneratedKeyHolder();
            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(
                    """
                        INSERT INTO sys_role (role_name, role_key, sort, data_scope, status, remark, create_by)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                    Statement.RETURN_GENERATED_KEYS
                );
                ps.setString(1, request.name().trim());
                ps.setString(2, request.key().trim());
                ps.setInt(3, request.sort() == null ? 0 : request.sort());
                ps.setInt(4, normalizeDataScope(request.dataScope()));
                ps.setInt(5, normalizeStatus(request.status()));
                ps.setString(6, blankToNull(request.remark()));
                ps.setLong(7, currentUserId);
                return ps;
            }, keyHolder);
            id = requireGeneratedId(keyHolder, "创建角色失败：未获取到角色ID");
        } catch (DuplicateKeyException ex) {
            log.warn("创建角色失败：角色编码已存在，角色编码={}", request.key());
            throw new BusinessException(400, "角色编码已存在，请更换编码");
        }
        replaceRoleMenus(id, request.menuIds() == null ? List.of() : request.menuIds());
        log.info("创建角色成功：角色ID={}，角色编码={}，操作人ID={}", id, request.key(), currentUserId);
        return Result.ok(findRoleRow(id));
    }

    @PutMapping("/roles/{id}")
    @Transactional
    public Result<RoleRow> updateRole(@PathVariable Long id, @Valid @RequestBody RoleRequest request) {
        checkPermission("system:role:edit");
        ensureExists("sys_role", id, "角色不存在");
        Long currentUserId = StpUtil.getLoginIdAsLong();
        ensureRoleIsNotAdmin(id, "系统管理员角色受保护，不能编辑");
        ensureRoleKeyIsNotAdmin(request.key());
        try {
            jdbcTemplate.update(
                """
                    UPDATE sys_role
                    SET role_name = ?, role_key = ?, sort = ?, data_scope = ?, status = ?, remark = ?, update_by = ?
                    WHERE id = ? AND del_flag = 0
                    """,
                request.name().trim(),
                request.key().trim(),
                request.sort() == null ? 0 : request.sort(),
                normalizeDataScope(request.dataScope()),
                normalizeStatus(request.status()),
                blankToNull(request.remark()),
                currentUserId,
                id
            );
        } catch (DuplicateKeyException ex) {
            log.warn("更新角色失败：角色编码已存在，角色ID={}，角色编码={}", id, request.key());
            throw new BusinessException(400, "角色编码已存在，请更换编码");
        }
        replaceRoleMenus(id, request.menuIds() == null ? List.of() : request.menuIds());
        log.info("更新角色成功：角色ID={}，操作人ID={}", id, currentUserId);
        return Result.ok(findRoleRow(id));
    }

    @DeleteMapping("/roles/{id}")
    @Transactional
    public Result<Void> deleteRole(@PathVariable Long id) {
        checkPermission("system:role:remove");
        if (id == 1L) {
            throw new BusinessException(400, "系统管理员角色不能删除");
        }
        ensureExists("sys_role", id, "角色不存在");
        Long count = jdbcTemplate.queryForObject(
            """
                SELECT COUNT(1)
                FROM sys_user_role ur
                INNER JOIN sys_user u ON u.id = ur.user_id AND u.del_flag = 0
                WHERE ur.role_id = ?
                """,
            Long.class,
            id
        );
        if (count != null && count > 0) {
            throw new BusinessException(400, "角色已分配用户，不能删除");
        }
        Long currentUserId = StpUtil.getLoginIdAsLong();
        jdbcTemplate.update("UPDATE sys_role SET del_flag = 1, update_by = ? WHERE id = ?", currentUserId, id);
        jdbcTemplate.update("DELETE FROM sys_role_menu WHERE role_id = ?", id);
        jdbcTemplate.update("DELETE FROM sys_role_dept WHERE role_id = ?", id);
        log.info("删除角色成功：角色ID={}，操作人ID={}", id, currentUserId);
        return Result.ok();
    }

    @GetMapping("/menus")
    public Result<List<MenuRow>> menus() {
        checkPermission("system:user:list");
        List<MenuRow> rows = jdbcTemplate.query(
            """
                SELECT id, parent_id, menu_name, menu_type, path, component, permission, icon, sort, visible, status, COALESCE(remark, '') remark
                FROM sys_menu
                WHERE del_flag = 0
                ORDER BY parent_id, sort, id
                """,
            (rs, rowNum) -> new MenuRow(
                rs.getLong("id"),
                rs.getLong("parent_id"),
                rs.getString("menu_name"),
                menuTypeLabel(rs.getString("menu_type")),
                rs.getString("menu_type"),
                rs.getString("path"),
                rs.getString("component"),
                rs.getString("permission"),
                rs.getString("icon"),
                rs.getInt("sort"),
                visibleLabel(rs.getInt("visible")),
                rs.getInt("visible"),
                statusLabel(rs.getInt("status")),
                rs.getInt("status"),
                rs.getString("remark")
            )
        );
        log.info("查询菜单列表成功：共{}条", rows.size());
        return Result.ok(rows);
    }

    @PostMapping("/menus")
    @Transactional
    public Result<MenuRow> createMenu(@Valid @RequestBody MenuRequest request) {
        checkPermission("system:menu:add");
        Long currentUserId = StpUtil.getLoginIdAsLong();
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(
                """
                    INSERT INTO sys_menu
                        (parent_id, menu_name, menu_type, path, component, permission, icon, sort, visible, status, remark, create_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                Statement.RETURN_GENERATED_KEYS
            );
            ps.setLong(1, request.parentId() == null ? 0L : request.parentId());
            ps.setString(2, request.name().trim());
            ps.setString(3, normalizeMenuType(request.type()));
            ps.setString(4, blankToNull(request.path()));
            ps.setString(5, blankToNull(request.component()));
            ps.setString(6, blankToNull(request.permission()));
            ps.setString(7, blankToNull(request.icon()));
            ps.setInt(8, request.sort() == null ? 0 : request.sort());
            ps.setInt(9, normalizeVisible(request.visible()));
            ps.setInt(10, normalizeStatus(request.status()));
            ps.setString(11, blankToNull(request.remark()));
            ps.setLong(12, currentUserId);
            return ps;
        }, keyHolder);
        Long id = requireGeneratedId(keyHolder, "创建菜单失败：未获取到菜单ID");
        log.info("创建菜单成功：菜单ID={}，菜单名称={}，操作人ID={}", id, request.name(), currentUserId);
        return Result.ok(findMenuRow(id));
    }

    @PutMapping("/menus/{id}")
    @Transactional
    public Result<MenuRow> updateMenu(@PathVariable Long id, @Valid @RequestBody MenuRequest request) {
        checkPermission("system:menu:edit");
        ensureExists("sys_menu", id, "菜单不存在");
        if (request.parentId() != null && request.parentId().equals(id)) {
            throw new BusinessException(400, "上级菜单不能选择自己");
        }
        Long currentUserId = StpUtil.getLoginIdAsLong();
        jdbcTemplate.update(
            """
                UPDATE sys_menu
                SET parent_id = ?, menu_name = ?, menu_type = ?, path = ?, component = ?, permission = ?, icon = ?,
                    sort = ?, visible = ?, status = ?, remark = ?, update_by = ?
                WHERE id = ? AND del_flag = 0
                """,
            request.parentId() == null ? 0L : request.parentId(),
            request.name().trim(),
            normalizeMenuType(request.type()),
            blankToNull(request.path()),
            blankToNull(request.component()),
            blankToNull(request.permission()),
            blankToNull(request.icon()),
            request.sort() == null ? 0 : request.sort(),
            normalizeVisible(request.visible()),
            normalizeStatus(request.status()),
            blankToNull(request.remark()),
            currentUserId,
            id
        );
        log.info("更新菜单成功：菜单ID={}，操作人ID={}", id, currentUserId);
        return Result.ok(findMenuRow(id));
    }

    @DeleteMapping("/menus/{id}")
    @Transactional
    public Result<Void> deleteMenu(@PathVariable Long id) {
        checkPermission("system:menu:remove");
        ensureExists("sys_menu", id, "菜单不存在");
        Long childCount = jdbcTemplate.queryForObject("SELECT COUNT(1) FROM sys_menu WHERE parent_id = ? AND del_flag = 0", Long.class, id);
        if (childCount != null && childCount > 0) {
            throw new BusinessException(400, "存在子菜单，不能删除");
        }
        Long currentUserId = StpUtil.getLoginIdAsLong();
        jdbcTemplate.update("UPDATE sys_menu SET del_flag = 1, update_by = ? WHERE id = ?", currentUserId, id);
        jdbcTemplate.update("DELETE FROM sys_role_menu WHERE menu_id = ?", id);
        log.info("删除菜单成功：菜单ID={}，操作人ID={}", id, currentUserId);
        return Result.ok();
    }

    @GetMapping("/depts")
    public Result<List<DeptRow>> depts() {
        checkPermission("system:user:list");
        List<DeptRow> rows = jdbcTemplate.query(
            """
                SELECT id, parent_id, ancestors, dept_name, dept_code, leader_name, phone, email, sort, status
                FROM sys_dept
                WHERE del_flag = 0
                ORDER BY parent_id, sort, id
                """,
            (rs, rowNum) -> new DeptRow(
                rs.getLong("id"),
                rs.getLong("parent_id"),
                rs.getString("ancestors"),
                rs.getString("dept_name"),
                rs.getString("dept_code"),
                rs.getString("leader_name"),
                rs.getString("phone"),
                rs.getString("email"),
                rs.getInt("sort"),
                statusLabel(rs.getInt("status")),
                rs.getInt("status")
            )
        );
        log.info("查询部门列表成功：共{}条", rows.size());
        return Result.ok(rows);
    }

    @PostMapping("/depts")
    @Transactional
    public Result<DeptRow> createDept(@Valid @RequestBody DeptRequest request) {
        checkPermission("system:dept:add");
        Long parentId = request.parentId() == null ? 0L : request.parentId();
        String ancestors = buildAncestors(parentId);
        Long currentUserId = StpUtil.getLoginIdAsLong();
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(
                """
                    INSERT INTO sys_dept
                        (parent_id, ancestors, dept_name, dept_code, leader_name, phone, email, sort, status, create_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                Statement.RETURN_GENERATED_KEYS
            );
            ps.setLong(1, parentId);
            ps.setString(2, ancestors);
            ps.setString(3, request.name().trim());
            ps.setString(4, blankToNull(request.code()));
            ps.setString(5, blankToNull(request.leader()));
            ps.setString(6, blankToNull(request.phone()));
            ps.setString(7, blankToNull(request.email()));
            ps.setInt(8, request.sort() == null ? 0 : request.sort());
            ps.setInt(9, normalizeStatus(request.status()));
            ps.setLong(10, currentUserId);
            return ps;
        }, keyHolder);
        Long id = requireGeneratedId(keyHolder, "创建部门失败：未获取到部门ID");
        log.info("创建部门成功：部门ID={}，部门名称={}，操作人ID={}", id, request.name(), currentUserId);
        return Result.ok(findDeptRow(id));
    }

    @PutMapping("/depts/{id}")
    @Transactional
    public Result<DeptRow> updateDept(@PathVariable Long id, @Valid @RequestBody DeptRequest request) {
        checkPermission("system:dept:edit");
        ensureExists("sys_dept", id, "部门不存在");
        Long parentId = request.parentId() == null ? 0L : request.parentId();
        if (parentId.equals(id)) {
            throw new BusinessException(400, "上级部门不能选择自己");
        }
        String ancestors = buildAncestors(parentId);
        Long currentUserId = StpUtil.getLoginIdAsLong();
        jdbcTemplate.update(
            """
                UPDATE sys_dept
                SET parent_id = ?, ancestors = ?, dept_name = ?, dept_code = ?, leader_name = ?, phone = ?, email = ?,
                    sort = ?, status = ?, update_by = ?
                WHERE id = ? AND del_flag = 0
                """,
            parentId,
            ancestors,
            request.name().trim(),
            blankToNull(request.code()),
            blankToNull(request.leader()),
            blankToNull(request.phone()),
            blankToNull(request.email()),
            request.sort() == null ? 0 : request.sort(),
            normalizeStatus(request.status()),
            currentUserId,
            id
        );
        log.info("更新部门成功：部门ID={}，操作人ID={}", id, currentUserId);
        return Result.ok(findDeptRow(id));
    }

    @DeleteMapping("/depts/{id}")
    @Transactional
    public Result<Void> deleteDept(@PathVariable Long id) {
        checkPermission("system:dept:remove");
        ensureExists("sys_dept", id, "部门不存在");
        Long childCount = jdbcTemplate.queryForObject("SELECT COUNT(1) FROM sys_dept WHERE parent_id = ? AND del_flag = 0", Long.class, id);
        if (childCount != null && childCount > 0) {
            throw new BusinessException(400, "存在子部门，不能删除");
        }
        Long userCount = jdbcTemplate.queryForObject("SELECT COUNT(1) FROM sys_user WHERE dept_id = ? AND del_flag = 0", Long.class, id);
        if (userCount != null && userCount > 0) {
            throw new BusinessException(400, "部门下存在用户，不能删除");
        }
        Long currentUserId = StpUtil.getLoginIdAsLong();
        jdbcTemplate.update("UPDATE sys_dept SET del_flag = 1, update_by = ? WHERE id = ?", currentUserId, id);
        log.info("删除部门成功：部门ID={}，操作人ID={}", id, currentUserId);
        return Result.ok();
    }

    @GetMapping("/posts")
    public Result<List<PostRow>> posts() {
        checkPermission("system:user:list");
        List<PostRow> rows = jdbcTemplate.query(
            """
                SELECT p.id, p.post_code, p.post_name, p.sort, p.status, COALESCE(p.remark, '') remark,
                       COUNT(u.id) user_count
                FROM sys_post p
                LEFT JOIN sys_user_post up ON up.post_id = p.id
                LEFT JOIN sys_user u ON u.id = up.user_id AND u.del_flag = 0
                WHERE p.del_flag = 0
                GROUP BY p.id, p.post_code, p.post_name, p.sort, p.status, p.remark
                ORDER BY p.sort, p.id
                """,
            (rs, rowNum) -> new PostRow(
                rs.getLong("id"),
                rs.getString("post_code"),
                rs.getString("post_name"),
                rs.getInt("sort"),
                rs.getInt("user_count"),
                statusLabel(rs.getInt("status")),
                rs.getInt("status"),
                rs.getString("remark")
            )
        );
        log.info("查询岗位列表成功：共{}条", rows.size());
        return Result.ok(rows);
    }

    @PostMapping("/posts")
    @Transactional
    public Result<PostRow> createPost(@Valid @RequestBody PostRequest request) {
        checkPermission("system:post:add");
        Long currentUserId = StpUtil.getLoginIdAsLong();
        Long id;
        try {
            KeyHolder keyHolder = new GeneratedKeyHolder();
            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(
                    """
                        INSERT INTO sys_post (post_code, post_name, sort, status, remark, create_by)
                        VALUES (?, ?, ?, ?, ?, ?)
                        """,
                    Statement.RETURN_GENERATED_KEYS
                );
                ps.setString(1, request.code().trim());
                ps.setString(2, request.name().trim());
                ps.setInt(3, request.sort() == null ? 0 : request.sort());
                ps.setInt(4, normalizeStatus(request.status()));
                ps.setString(5, blankToNull(request.remark()));
                ps.setLong(6, currentUserId);
                return ps;
            }, keyHolder);
            id = requireGeneratedId(keyHolder, "创建岗位失败：未获取到岗位ID");
        } catch (DuplicateKeyException ex) {
            log.warn("创建岗位失败：岗位编码已存在，岗位编码={}", request.code());
            throw new BusinessException(400, "岗位编码已存在，请更换编码");
        }
        log.info("创建岗位成功：岗位ID={}，岗位编码={}，操作人ID={}", id, request.code(), currentUserId);
        return Result.ok(findPostRow(id));
    }

    @PutMapping("/posts/{id}")
    @Transactional
    public Result<PostRow> updatePost(@PathVariable Long id, @Valid @RequestBody PostRequest request) {
        checkPermission("system:post:edit");
        ensureExists("sys_post", id, "岗位不存在");
        Long currentUserId = StpUtil.getLoginIdAsLong();
        try {
            jdbcTemplate.update(
                """
                    UPDATE sys_post
                    SET post_code = ?, post_name = ?, sort = ?, status = ?, remark = ?, update_by = ?
                    WHERE id = ? AND del_flag = 0
                    """,
                request.code().trim(),
                request.name().trim(),
                request.sort() == null ? 0 : request.sort(),
                normalizeStatus(request.status()),
                blankToNull(request.remark()),
                currentUserId,
                id
            );
        } catch (DuplicateKeyException ex) {
            log.warn("更新岗位失败：岗位编码已存在，岗位ID={}，岗位编码={}", id, request.code());
            throw new BusinessException(400, "岗位编码已存在，请更换编码");
        }
        log.info("更新岗位成功：岗位ID={}，操作人ID={}", id, currentUserId);
        return Result.ok(findPostRow(id));
    }

    @DeleteMapping("/posts/{id}")
    @Transactional
    public Result<Void> deletePost(@PathVariable Long id) {
        checkPermission("system:post:remove");
        ensureExists("sys_post", id, "岗位不存在");
        Long userCount = jdbcTemplate.queryForObject(
            """
                SELECT COUNT(1)
                FROM sys_user_post up
                INNER JOIN sys_user u ON u.id = up.user_id AND u.del_flag = 0
                WHERE up.post_id = ?
                """,
            Long.class,
            id
        );
        if (userCount != null && userCount > 0) {
            throw new BusinessException(400, "岗位已分配用户，不能删除");
        }
        Long currentUserId = StpUtil.getLoginIdAsLong();
        jdbcTemplate.update("UPDATE sys_post SET del_flag = 1, update_by = ? WHERE id = ?", currentUserId, id);
        log.info("删除岗位成功：岗位ID={}，操作人ID={}", id, currentUserId);
        return Result.ok();
    }

    private List<UserRow> queryUsers(Long userId) {
        String baseSql = """
            SELECT u.id, u.username, u.nickname, u.dept_id, COALESCE(d.dept_name, '') dept_name,
                   COALESCE(u.phone, '') phone, COALESCE(u.email, '') email, u.status,
                   COALESCE(u.remark, '') remark,
                   COALESCE(DATE_FORMAT(u.login_date, '%Y-%m-%d %H:%i'), '') last_login,
                   COALESCE(GROUP_CONCAT(DISTINCT r.role_name ORDER BY r.sort, r.id SEPARATOR ','), '') role_names,
                   COALESCE(GROUP_CONCAT(DISTINCT r.id ORDER BY r.sort, r.id SEPARATOR ','), '') role_ids,
                   COALESCE(GROUP_CONCAT(DISTINCT p.id ORDER BY p.sort, p.id SEPARATOR ','), '') post_ids
            FROM sys_user u
            LEFT JOIN sys_dept d ON d.id = u.dept_id
            LEFT JOIN sys_user_role ur ON ur.user_id = u.id
            LEFT JOIN sys_role r ON r.id = ur.role_id AND r.del_flag = 0
            LEFT JOIN sys_user_post up ON up.user_id = u.id
            LEFT JOIN sys_post p ON p.id = up.post_id AND p.del_flag = 0
            WHERE u.del_flag = 0
            """;
        String groupSql = """
            GROUP BY u.id, u.username, u.nickname, u.dept_id, d.dept_name, u.phone, u.email, u.status, u.remark, u.login_date
            ORDER BY u.id DESC
            """;
        if (userId == null) {
            return jdbcTemplate.query(baseSql + groupSql, (rs, rowNum) -> mapUserRow(rs));
        }
        return jdbcTemplate.query(baseSql + " AND u.id = ? " + groupSql, (rs, rowNum) -> mapUserRow(rs), userId);
    }

    private UserRow mapUserRow(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new UserRow(
            rs.getLong("id"),
            rs.getString("username"),
            rs.getString("nickname"),
            rs.getObject("dept_id") == null ? null : rs.getLong("dept_id"),
            rs.getString("dept_name"),
            rs.getString("phone"),
            rs.getString("email"),
            rs.getInt("status"),
            rs.getString("last_login"),
            rs.getString("remark"),
            splitStrings(rs.getString("role_names")),
            splitLongs(rs.getString("role_ids")),
            splitLongs(rs.getString("post_ids"))
        );
    }

    private UserRow findUserRow(Long userId) {
        List<UserRow> rows = queryUsers(userId);
        if (rows.isEmpty()) {
            throw new BusinessException(404, "用户不存在");
        }
        return rows.get(0);
    }

    private RoleRow findRoleRow(Long id) {
        return roles().data().stream().filter(item -> item.id().equals(id)).findFirst()
            .orElseThrow(() -> new BusinessException(404, "角色不存在"));
    }

    private MenuRow findMenuRow(Long id) {
        return menus().data().stream().filter(item -> item.id().equals(id)).findFirst()
            .orElseThrow(() -> new BusinessException(404, "菜单不存在"));
    }

    private DeptRow findDeptRow(Long id) {
        return depts().data().stream().filter(item -> item.id().equals(id)).findFirst()
            .orElseThrow(() -> new BusinessException(404, "部门不存在"));
    }

    private PostRow findPostRow(Long id) {
        return posts().data().stream().filter(item -> item.id().equals(id)).findFirst()
            .orElseThrow(() -> new BusinessException(404, "岗位不存在"));
    }

    private List<Long> queryRoleMenuIds(Long roleId) {
        return jdbcTemplate.queryForList("SELECT menu_id FROM sys_role_menu WHERE role_id = ? ORDER BY menu_id", Long.class, roleId);
    }

    private void replaceUserRoles(Long userId, List<Long> roleIds) {
        jdbcTemplate.update("DELETE FROM sys_user_role WHERE user_id = ?", userId);
        for (Long roleId : roleIds) {
            jdbcTemplate.update("INSERT INTO sys_user_role (user_id, role_id) VALUES (?, ?)", userId, roleId);
        }
    }

    private void replaceUserPosts(Long userId, List<Long> postIds) {
        jdbcTemplate.update("DELETE FROM sys_user_post WHERE user_id = ?", userId);
        for (Long postId : postIds) {
            jdbcTemplate.update("INSERT INTO sys_user_post (user_id, post_id) VALUES (?, ?)", userId, postId);
        }
    }

    private void replaceRoleMenus(Long roleId, List<Long> menuIds) {
        jdbcTemplate.update("DELETE FROM sys_role_menu WHERE role_id = ?", roleId);
        for (Long menuId : menuIds) {
            jdbcTemplate.update("INSERT INTO sys_role_menu (role_id, menu_id) VALUES (?, ?)", roleId, menuId);
        }
    }

    private void ensureNotReservedAdminUsername(String username) {
        if (ADMIN_USERNAME.equalsIgnoreCase(username == null ? "" : username.trim())) {
            log.warn("创建用户失败：系统管理员账号是唯一保留账号，账号={}", username);
            throw new BusinessException(400, "系统管理员账号是唯一保留账号，不能重复创建");
        }
    }

    private void ensureNoAdminRole(List<Long> roleIds) {
        if (roleIds == null || roleIds.isEmpty()) {
            return;
        }
        Integer count = jdbcTemplate.queryForObject(
            """
                SELECT COUNT(1)
                FROM sys_role
                WHERE role_key = ? AND del_flag = 0 AND id IN (%s)
                """.formatted(questionMarks(roleIds.size())),
            Integer.class,
            roleArgs(roleIds)
        );
        if (count != null && count > 0) {
            log.warn("保存用户失败：禁止分配系统管理员角色，角色ID列表={}", roleIds);
            throw new BusinessException(400, "系统管理员角色是唯一最高权限，不能分配给其他用户");
        }
    }

    private void ensureUserIsNotAdmin(Long userId, String message) {
        Integer count = jdbcTemplate.queryForObject(
            "SELECT COUNT(1) FROM sys_user WHERE id = ? AND username = ? AND del_flag = 0",
            Integer.class,
            userId,
            ADMIN_USERNAME
        );
        if (count != null && count > 0) {
            log.warn("操作系统管理员账号被拒绝：用户ID={}，原因={}", userId, message);
            throw new BusinessException(400, message);
        }
    }

    private void ensureRoleKeyIsNotAdmin(String roleKey) {
        if (ADMIN_ROLE_KEY.equalsIgnoreCase(roleKey == null ? "" : roleKey.trim())) {
            log.warn("保存角色失败：系统管理员角色编码受保护，角色编码={}", roleKey);
            throw new BusinessException(400, "系统管理员角色是唯一最高权限，不能创建或改为 admin");
        }
    }

    private void ensureRoleIsNotAdmin(Long roleId, String message) {
        Integer count = jdbcTemplate.queryForObject(
            "SELECT COUNT(1) FROM sys_role WHERE id = ? AND role_key = ? AND del_flag = 0",
            Integer.class,
            roleId,
            ADMIN_ROLE_KEY
        );
        if (count != null && count > 0) {
            log.warn("操作系统管理员角色被拒绝：角色ID={}，原因={}", roleId, message);
            throw new BusinessException(400, message);
        }
    }

    private String questionMarks(int size) {
        return String.join(",", java.util.Collections.nCopies(size, "?"));
    }

    private Object[] roleArgs(List<Long> roleIds) {
        Object[] args = new Object[roleIds.size() + 1];
        args[0] = ADMIN_ROLE_KEY;
        for (int i = 0; i < roleIds.size(); i += 1) {
            args[i + 1] = roleIds.get(i);
        }
        return args;
    }

    private void ensureExists(String table, Long id, String message) {
        Long count = jdbcTemplate.queryForObject("SELECT COUNT(1) FROM " + table + " WHERE id = ? AND del_flag = 0", Long.class, id);
        if (count == null || count == 0) {
            throw new BusinessException(404, message);
        }
    }

    private String buildAncestors(Long parentId) {
        if (parentId == null || parentId == 0L) {
            return "0";
        }
        DeptRow parent = findDeptRow(parentId);
        return parent.ancestors() + "," + parent.id();
    }

    private Long requireGeneratedId(KeyHolder keyHolder, String message) {
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new BusinessException(message);
        }
        return key.longValue();
    }

    private void checkPermission(String permission) {
        StpUtil.checkLogin();
        Long userId = StpUtil.getLoginIdAsLong();
        List<String> roles = jdbcTemplate.queryForList(
            """
                SELECT r.role_key
                FROM sys_user_role ur
                JOIN sys_role r ON r.id = ur.role_id
                WHERE ur.user_id = ? AND r.status = 1 AND r.del_flag = 0
                """,
            String.class,
            userId
        );
        if (roles.contains("admin")) {
            return;
        }
        Integer count = jdbcTemplate.queryForObject(
            """
                SELECT COUNT(1)
                FROM sys_user_role ur
                JOIN sys_role_menu rm ON rm.role_id = ur.role_id
                JOIN sys_menu m ON m.id = rm.menu_id
                WHERE ur.user_id = ?
                  AND m.permission = ?
                  AND m.status = 1
                  AND m.del_flag = 0
                """,
            Integer.class,
            userId,
            permission
        );
        if (count == null || count == 0) {
            log.warn("权限校验失败：用户ID={}，权限={}", userId, permission);
            throw new BusinessException(403, "无权限执行该操作");
        }
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private int normalizeStatus(Integer status) {
        return status == null ? 1 : status == 0 ? 0 : 1;
    }

    private int normalizeVisible(Integer visible) {
        return visible == null ? 1 : visible == 0 ? 0 : 1;
    }

    private int normalizeDataScope(Integer dataScope) {
        if (dataScope == null || dataScope < 1 || dataScope > 5) return 5;
        return dataScope;
    }

    private String normalizeMenuType(String type) {
        if ("M".equalsIgnoreCase(type) || "目录".equals(type)) return "M";
        if ("F".equalsIgnoreCase(type) || "按钮".equals(type)) return "F";
        return "C";
    }

    private String statusLabel(int status) {
        return status == 1 ? "正常" : "停用";
    }

    private String visibleLabel(int visible) {
        return visible == 1 ? "显示" : "隐藏";
    }

    private String dataScopeLabel(int dataScope) {
        return switch (dataScope) {
            case 1 -> "全部数据";
            case 2 -> "自定义";
            case 3 -> "本部门";
            case 4 -> "本部门及以下";
            default -> "仅本人";
        };
    }

    private String menuTypeLabel(String type) {
        return switch (type) {
            case "M" -> "目录";
            case "F" -> "按钮";
            default -> "菜单";
        };
    }

    private List<String> splitStrings(String value) {
        if (value == null || value.isBlank()) return List.of();
        return List.of(value.split(","));
    }

    private List<Long> splitLongs(String value) {
        if (value == null || value.isBlank()) return List.of();
        return List.of(value.split(",")).stream().filter(item -> !item.isBlank()).map(Long::valueOf).toList();
    }

    public record UserRow(
        Long id,
        String username,
        String nickname,
        Long deptId,
        String deptName,
        String phone,
        String email,
        Integer status,
        String lastLogin,
        String remark,
        List<String> roles,
        List<Long> roleIds,
        List<Long> postIds
    ) {
    }

    public record RoleRow(Long id, String name, String key, Integer sort, String scope, Integer dataScope, Integer userCount, String status, Integer statusValue, String remark, List<Long> menuIds) {
    }

    public record MenuRow(Long id, Long parentId, String name, String type, String typeCode, String path, String component, String permission, String icon, Integer sort, String visible, Integer visibleValue, String status, Integer statusValue, String remark) {
    }

    public record DeptRow(Long id, Long parentId, String ancestors, String name, String code, String leader, String phone, String email, Integer sort, String status, Integer statusValue) {
    }

    public record PostRow(Long id, String code, String name, Integer sort, Integer userCount, String status, Integer statusValue, String remark) {
    }

    public record CreateUserRequest(
        @NotBlank(message = "账号不能为空") @Size(max = 50, message = "账号不能超过50个字符") String username,
        @NotBlank(message = "姓名不能为空") @Size(max = 50, message = "姓名不能超过50个字符") String nickname,
        @NotBlank(message = "密码不能为空") @Size(min = 6, max = 32, message = "密码长度必须为6到32位") String password,
        Long deptId,
        String phone,
        String email,
        Integer status,
        String remark,
        @NotEmpty(message = "至少选择一个角色") List<Long> roleIds,
        List<Long> postIds
    ) {
    }

    public record UpdateUserRequest(
        @NotBlank(message = "姓名不能为空") @Size(max = 50, message = "姓名不能超过50个字符") String nickname,
        @Size(min = 6, max = 32, message = "密码长度必须为6到32位") String password,
        Long deptId,
        String phone,
        String email,
        Integer status,
        String remark,
        @NotEmpty(message = "至少选择一个角色") List<Long> roleIds,
        List<Long> postIds
    ) {
    }

    public record RoleRequest(
        @NotBlank(message = "角色名称不能为空") @Size(max = 100, message = "角色名称不能超过100个字符") String name,
        @NotBlank(message = "角色编码不能为空") @Size(max = 64, message = "角色编码不能超过64个字符") String key,
        Integer sort,
        Integer dataScope,
        Integer status,
        String remark,
        List<Long> menuIds
    ) {
    }

    public record MenuRequest(
        Long parentId,
        @NotBlank(message = "节点名称不能为空") @Size(max = 100, message = "节点名称不能超过100个字符") String name,
        @NotBlank(message = "节点类型不能为空") String type,
        String path,
        String component,
        String permission,
        String icon,
        Integer sort,
        Integer visible,
        Integer status,
        String remark
    ) {
    }

    public record DeptRequest(
        Long parentId,
        @NotBlank(message = "部门名称不能为空") @Size(max = 100, message = "部门名称不能超过100个字符") String name,
        String code,
        String leader,
        String phone,
        String email,
        Integer sort,
        Integer status
    ) {
    }

    public record PostRequest(
        @NotBlank(message = "岗位编码不能为空") @Size(max = 64, message = "岗位编码不能超过64个字符") String code,
        @NotBlank(message = "岗位名称不能为空") @Size(max = 100, message = "岗位名称不能超过100个字符") String name,
        Integer sort,
        Integer status,
        String remark
    ) {
    }
}
