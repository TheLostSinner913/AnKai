package com.ankai.approval.admin.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.ankai.approval.common.core.Result;
import com.ankai.approval.common.exception.BusinessException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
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
@RequestMapping("/api/v1/review")
public class ReviewExpertController {

    private static final Logger log = LoggerFactory.getLogger(ReviewExpertController.class);

    private final JdbcTemplate jdbcTemplate;

    public ReviewExpertController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/experts")
    public Result<List<ExpertRow>> experts() {
        checkPermission("review:expert:list");
        List<ExpertRow> rows = queryExperts(false);
        log.info("查询评审专家列表成功：共{}条", rows.size());
        return Result.ok(rows);
    }

    @GetMapping("/experts/options")
    public Result<List<ExpertRow>> expertOptions() {
        checkAnyPermission("review:review:add", "review:expert:list");
        List<ExpertRow> rows = queryExperts(true);
        log.info("查询评审专家候选成功：共{}条", rows.size());
        return Result.ok(rows);
    }

    private List<ExpertRow> queryExperts(boolean enabledOnly) {
        String enabledCondition = enabledOnly ? " AND e.status = 1\n" : "";
        List<ExpertRow> rows = jdbcTemplate.query(
            ("""
                SELECT e.id, e.category_id, COALESCE(c.category_name, '') category_name,
                       e.expert_name, COALESCE(e.phone, '') phone, COALESCE(e.email, '') email,
                       COALESCE(e.company, '') company, COALESCE(e.expert_title, '') expert_title,
                       COALESCE(e.specialty, '') specialty, COALESCE(e.certificate_no, '') certificate_no,
                       e.current_task_count, e.total_review_count, e.daily_fee, e.status, COALESCE(e.remark, '') remark
                FROM rv_review_expert e
                LEFT JOIN rv_expert_category c ON c.id = e.category_id AND c.del_flag = 0
                WHERE e.del_flag = 0
                """ + enabledCondition + """
                ORDER BY e.status DESC, e.current_task_count, e.id
                """),
            (rs, rowNum) -> new ExpertRow(
                rs.getLong("id"),
                nullableLong(rs, "category_id"),
                rs.getString("category_name"),
                rs.getString("expert_name"),
                rs.getString("phone"),
                rs.getString("email"),
                rs.getString("company"),
                rs.getString("expert_title"),
                rs.getString("specialty"),
                rs.getString("certificate_no"),
                rs.getInt("current_task_count"),
                rs.getInt("total_review_count"),
                rs.getBigDecimal("daily_fee"),
                statusLabel(rs.getInt("status")),
                rs.getInt("status"),
                rs.getString("remark")
            )
        );
        return rows;
    }

    @PostMapping("/experts")
    @Transactional
    public Result<ExpertRow> createExpert(@Valid @RequestBody ExpertRequest request) {
        checkPermission("review:expert:add");
        ensureCategoryUsable(request.categoryId());
        Long currentUserId = StpUtil.getLoginIdAsLong();
        Long id;
        try {
            KeyHolder keyHolder = new GeneratedKeyHolder();
            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(
                    """
                        INSERT INTO rv_review_expert
                            (category_id, expert_name, phone, email, company, expert_title, specialty, certificate_no,
                             current_task_count, total_review_count, daily_fee, status, remark, create_by)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                    Statement.RETURN_GENERATED_KEYS
                );
                fillExpertStatement(ps, request, currentUserId);
                return ps;
            }, keyHolder);
            Number key = keyHolder.getKey();
            if (key == null) {
                throw new BusinessException("创建评审专家失败：未获取到专家ID");
            }
            id = key.longValue();
        } catch (DuplicateKeyException ex) {
            log.warn("创建评审专家失败：唯一键冲突，专家姓名={}", request.name());
            throw new BusinessException(400, "专家信息已存在，请检查手机号或证书编号");
        }
        log.info("创建评审专家成功：专家ID={}，专家姓名={}，操作人ID={}", id, request.name(), currentUserId);
        return Result.ok(findExpertRow(id));
    }

    @PutMapping("/experts/{id}")
    @Transactional
    public Result<ExpertRow> updateExpert(@PathVariable Long id, @Valid @RequestBody ExpertRequest request) {
        checkPermission("review:expert:edit");
        ensureExpertExists(id);
        ensureCategoryUsable(request.categoryId());
        Long currentUserId = StpUtil.getLoginIdAsLong();
        try {
            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(
                    """
                        UPDATE rv_review_expert
                        SET category_id = ?, expert_name = ?, phone = ?, email = ?, company = ?, expert_title = ?,
                            specialty = ?, certificate_no = ?, current_task_count = ?,
                            total_review_count = ?, daily_fee = ?, status = ?, remark = ?, update_by = ?
                        WHERE id = ? AND del_flag = 0
                        """
                );
                fillExpertStatement(ps, request, currentUserId);
                ps.setLong(15, id);
                return ps;
            });
        } catch (DuplicateKeyException ex) {
            log.warn("更新评审专家失败：唯一键冲突，专家ID={}，专家姓名={}", id, request.name());
            throw new BusinessException(400, "专家信息已存在，请检查手机号或证书编号");
        }
        log.info("更新评审专家成功：专家ID={}，操作人ID={}", id, currentUserId);
        return Result.ok(findExpertRow(id));
    }

    @DeleteMapping("/experts/{id}")
    @Transactional
    public Result<Void> deleteExpert(@PathVariable Long id) {
        checkPermission("review:expert:remove");
        ensureExpertExists(id);
        Long currentUserId = StpUtil.getLoginIdAsLong();
        jdbcTemplate.update("UPDATE rv_review_expert SET del_flag = 1, update_by = ? WHERE id = ?", currentUserId, id);
        log.info("删除评审专家成功：专家ID={}，操作人ID={}", id, currentUserId);
        return Result.ok();
    }

    @GetMapping("/expert-categories")
    public Result<List<CategoryRow>> categories() {
        checkPermission("review:expert:list");
        List<CategoryRow> rows = jdbcTemplate.query(
            """
                SELECT c.id, c.category_name, c.category_code, c.sort, c.status, COALESCE(c.remark, '') remark,
                       COUNT(e.id) expert_count
                FROM rv_expert_category c
                LEFT JOIN rv_review_expert e ON e.category_id = c.id AND e.del_flag = 0
                WHERE c.del_flag = 0
                GROUP BY c.id, c.category_name, c.category_code, c.sort, c.status, c.remark
                ORDER BY c.sort, c.id
                """,
            (rs, rowNum) -> new CategoryRow(
                rs.getLong("id"),
                rs.getString("category_name"),
                rs.getString("category_code"),
                rs.getInt("sort"),
                rs.getInt("expert_count"),
                statusLabel(rs.getInt("status")),
                rs.getInt("status"),
                rs.getString("remark")
            )
        );
        log.info("查询评审专家分类成功：共{}条", rows.size());
        return Result.ok(rows);
    }

    @PostMapping("/expert-categories")
    @Transactional
    public Result<CategoryRow> createCategory(@Valid @RequestBody CategoryRequest request) {
        checkPermission("review:expert-category:manage");
        Long currentUserId = StpUtil.getLoginIdAsLong();
        Long id;
        try {
            KeyHolder keyHolder = new GeneratedKeyHolder();
            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(
                    """
                        INSERT INTO rv_expert_category
                            (category_name, category_code, sort, status, remark, create_by)
                        VALUES (?, ?, ?, ?, ?, ?)
                        """,
                    Statement.RETURN_GENERATED_KEYS
                );
                fillCategoryStatement(ps, request, currentUserId);
                return ps;
            }, keyHolder);
            Number key = keyHolder.getKey();
            if (key == null) {
                throw new BusinessException("创建专家分类失败：未获取到分类ID");
            }
            id = key.longValue();
        } catch (DuplicateKeyException ex) {
            log.warn("创建专家分类失败：分类编码已存在，分类编码={}", request.code());
            throw new BusinessException(400, "分类编码已存在，请更换编码");
        }
        log.info("创建专家分类成功：分类ID={}，分类编码={}，操作人ID={}", id, request.code(), currentUserId);
        return Result.ok(findCategoryRow(id));
    }

    @PutMapping("/expert-categories/{id}")
    @Transactional
    public Result<CategoryRow> updateCategory(@PathVariable Long id, @Valid @RequestBody CategoryRequest request) {
        checkPermission("review:expert-category:manage");
        ensureCategoryExists(id);
        Long currentUserId = StpUtil.getLoginIdAsLong();
        try {
            jdbcTemplate.update(
                """
                    UPDATE rv_expert_category
                    SET category_name = ?, category_code = ?, sort = ?, status = ?, remark = ?, update_by = ?
                    WHERE id = ? AND del_flag = 0
                    """,
                request.name().trim(),
                request.code().trim(),
                request.sort() == null ? 0 : request.sort(),
                normalizeStatus(request.status()),
                blankToNull(request.remark()),
                currentUserId,
                id
            );
        } catch (DuplicateKeyException ex) {
            log.warn("更新专家分类失败：分类编码已存在，分类ID={}，分类编码={}", id, request.code());
            throw new BusinessException(400, "分类编码已存在，请更换编码");
        }
        log.info("更新专家分类成功：分类ID={}，操作人ID={}", id, currentUserId);
        return Result.ok(findCategoryRow(id));
    }

    @DeleteMapping("/expert-categories/{id}")
    @Transactional
    public Result<Void> deleteCategory(@PathVariable Long id) {
        checkPermission("review:expert-category:manage");
        ensureCategoryExists(id);
        Integer count = jdbcTemplate.queryForObject(
            "SELECT COUNT(1) FROM rv_review_expert WHERE category_id = ? AND del_flag = 0",
            Integer.class,
            id
        );
        if (count != null && count > 0) {
            throw new BusinessException(400, "分类下存在评审专家，不能删除");
        }
        Long currentUserId = StpUtil.getLoginIdAsLong();
        jdbcTemplate.update("UPDATE rv_expert_category SET del_flag = 1, update_by = ? WHERE id = ?", currentUserId, id);
        log.info("删除专家分类成功：分类ID={}，操作人ID={}", id, currentUserId);
        return Result.ok();
    }

    private void fillExpertStatement(PreparedStatement ps, ExpertRequest request, Long userId) throws java.sql.SQLException {
        ps.setObject(1, request.categoryId());
        ps.setString(2, request.name().trim());
        ps.setString(3, blankToNull(request.phone()));
        ps.setString(4, blankToNull(request.email()));
        ps.setString(5, blankToNull(request.company()));
        ps.setString(6, blankToNull(request.title()));
        ps.setString(7, blankToNull(request.specialty()));
        ps.setString(8, blankToNull(request.certificateNo()));
        ps.setInt(9, request.currentTaskCount() == null ? 0 : Math.max(0, request.currentTaskCount()));
        ps.setInt(10, request.totalReviewCount() == null ? 0 : Math.max(0, request.totalReviewCount()));
        ps.setBigDecimal(11, normalizeDailyFee(request.dailyFee()));
        ps.setInt(12, normalizeStatus(request.status()));
        ps.setString(13, blankToNull(request.remark()));
        ps.setLong(14, userId);
    }

    private void fillCategoryStatement(PreparedStatement ps, CategoryRequest request, Long userId) throws java.sql.SQLException {
        ps.setString(1, request.name().trim());
        ps.setString(2, request.code().trim());
        ps.setInt(3, request.sort() == null ? 0 : request.sort());
        ps.setInt(4, normalizeStatus(request.status()));
        ps.setString(5, blankToNull(request.remark()));
        ps.setLong(6, userId);
    }

    private ExpertRow findExpertRow(Long id) {
        return experts().data().stream().filter(item -> item.id().equals(id)).findFirst()
            .orElseThrow(() -> new BusinessException(404, "评审专家不存在"));
    }

    private CategoryRow findCategoryRow(Long id) {
        return categories().data().stream().filter(item -> item.id().equals(id)).findFirst()
            .orElseThrow(() -> new BusinessException(404, "专家分类不存在"));
    }

    private void ensureExpertExists(Long id) {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(1) FROM rv_review_expert WHERE id = ? AND del_flag = 0", Integer.class, id);
        if (count == null || count == 0) {
            throw new BusinessException(404, "评审专家不存在");
        }
    }

    private void ensureCategoryExists(Long id) {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(1) FROM rv_expert_category WHERE id = ? AND del_flag = 0", Integer.class, id);
        if (count == null || count == 0) {
            throw new BusinessException(404, "专家分类不存在");
        }
    }

    private void ensureCategoryUsable(Long id) {
        if (id == null) {
            return;
        }
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(1) FROM rv_expert_category WHERE id = ? AND status = 1 AND del_flag = 0", Integer.class, id);
        if (count == null || count == 0) {
            throw new BusinessException(400, "专家分类不存在或已停用");
        }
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
            log.warn("评审专家权限校验失败：用户ID={}，权限={}", userId, permission);
            throw new BusinessException(403, "无权限执行该操作");
        }
    }

    private void checkAnyPermission(String... permissions) {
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
        for (String permission : permissions) {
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
            if (count != null && count > 0) {
                return;
            }
        }
        log.warn("评审专家候选权限校验失败：用户ID={}，权限候选={}", userId, String.join(",", permissions));
        throw new BusinessException(403, "无权限查询评审专家候选");
    }

    private Long nullableLong(java.sql.ResultSet rs, String column) throws java.sql.SQLException {
        long value = rs.getLong(column);
        return rs.wasNull() ? null : value;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private int normalizeStatus(Integer status) {
        return status == null ? 1 : status == 0 ? 0 : 1;
    }

    private BigDecimal normalizeDailyFee(BigDecimal fee) {
        if (fee == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        if (fee.signum() < 0) {
            throw new BusinessException(400, "每日费用不能为负数");
        }
        return fee.setScale(2, RoundingMode.HALF_UP);
    }

    private String statusLabel(Integer status) {
        return status != null && status == 0 ? "停用" : "正常";
    }

    public record ExpertRow(
        Long id,
        Long categoryId,
        String categoryName,
        String name,
        String phone,
        String email,
        String company,
        String title,
        String specialty,
        String certificateNo,
        Integer currentTaskCount,
        Integer totalReviewCount,
        BigDecimal dailyFee,
        String status,
        Integer statusValue,
        String remark
    ) {
    }

    public record CategoryRow(Long id, String name, String code, Integer sort, Integer expertCount, String status, Integer statusValue, String remark) {
    }

    public record ExpertRequest(
        Long categoryId,
        @NotBlank(message = "专家姓名不能为空") @Size(max = 50, message = "专家姓名不能超过50个字符") String name,
        String phone,
        String email,
        String company,
        String title,
        String specialty,
        String certificateNo,
        Integer currentTaskCount,
        Integer totalReviewCount,
        BigDecimal dailyFee,
        Integer status,
        String remark
    ) {
    }

    public record CategoryRequest(
        @NotBlank(message = "分类名称不能为空") @Size(max = 80, message = "分类名称不能超过80个字符") String name,
        @NotBlank(message = "分类编码不能为空") @Size(max = 64, message = "分类编码不能超过64个字符") String code,
        Integer sort,
        Integer status,
        String remark
    ) {
    }
}
