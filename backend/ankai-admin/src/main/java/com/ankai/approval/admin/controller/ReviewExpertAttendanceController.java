package com.ankai.approval.admin.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.ankai.approval.common.core.Result;
import com.ankai.approval.common.exception.BusinessException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 评审专家考勤与详情控制器
 * - 详情聚合：基本信息 + 当月考勤 + 关联评审 + 应付汇总
 * - 考勤 CRUD：单专家月历、跨专家月历、录入、编辑、删除
 * - 评审下拉：录入考勤时关联评审任务
 */
@Validated
@RestController
@RequestMapping("/api/v1/review")
public class ReviewExpertAttendanceController {

    private static final Logger log = LoggerFactory.getLogger(ReviewExpertAttendanceController.class);
    private static final DateTimeFormatter MONTH_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM");

    private final JdbcTemplate jdbcTemplate;

    public ReviewExpertAttendanceController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // ============================================================
    // 一、专家详情聚合
    // ============================================================

    @GetMapping("/experts/{id}/detail")
    public Result<ExpertDetail> detail(@PathVariable Long id, @RequestParam(required = false) String yearMonth) {
        checkPermission("review:expert:detail");
        ExpertSummary expert = loadExpertSummary(id);
        YearMonth month = parseMonth(yearMonth);
        List<AttendanceRow> attendances = loadAttendances(id, month);
        MonthlySummary summary = summarize(month, attendances);
        List<ReviewBrief> reviews = loadRelatedReviews(attendances);
        log.info("查询评审专家详情成功：专家ID={}，月份={}，考勤{}条", id, month, attendances.size());
        return Result.ok(new ExpertDetail(expert, summary, attendances, reviews));
    }

    // ============================================================
    // 二、考勤 CRUD
    // ============================================================

    @GetMapping("/experts/{id}/attendances")
    public Result<List<AttendanceRow>> listByExpert(@PathVariable Long id, @RequestParam(required = false) String yearMonth) {
        checkPermission("review:expert:attendance:list");
        ensureExpertExists(id);
        List<AttendanceRow> rows = loadAttendances(id, parseMonth(yearMonth));
        log.info("查询专家月度考勤成功：专家ID={}，月份={}，{}条", id, yearMonth, rows.size());
        return Result.ok(rows);
    }

    @GetMapping("/expert-attendances")
    public Result<List<AttendanceRow>> listAll(@RequestParam(required = false) String yearMonth, @RequestParam(required = false) Long expertId) {
        checkPermission("review:expert:attendance:list");
        YearMonth month = parseMonth(yearMonth);
        StringBuilder sql = new StringBuilder(BASE_ATTENDANCE_SQL);
        List<Object> params = new ArrayList<>();
        sql.append(" AND a.attend_date >= ? AND a.attend_date < ?");
        params.add(Date.valueOf(month.atDay(1)));
        params.add(Date.valueOf(month.plusMonths(1).atDay(1)));
        if (expertId != null) {
            sql.append(" AND a.expert_id = ?");
            params.add(expertId);
        }
        sql.append(" ORDER BY a.attend_date, a.expert_id, a.id");
        List<AttendanceRow> rows = jdbcTemplate.query(sql.toString(), this::mapAttendance, params.toArray());
        log.info("查询全员考勤成功：月份={}，专家ID={}，{}条", yearMonth, expertId, rows.size());
        return Result.ok(rows);
    }

    @PostMapping("/experts/{id}/attendances")
    @Transactional
    public Result<AttendanceRow> create(@PathVariable Long id, @Valid @RequestBody AttendanceRequest request) {
        checkPermission("review:expert:attendance:edit");
        ExpertSummary expert = loadExpertSummary(id);
        AttendanceContext ctx = buildContext(expert, request);
        Long currentUserId = StpUtil.getLoginIdAsLong();
        Long aid;
        try {
            KeyHolder keyHolder = new GeneratedKeyHolder();
            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(
                    """
                        INSERT INTO rv_review_expert_attendance
                            (expert_id, attend_date, attend_type, review_id, review_no, hours, fee_snapshot, remark, create_by)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                    Statement.RETURN_GENERATED_KEYS
                );
                ps.setLong(1, id);
                ps.setDate(2, Date.valueOf(ctx.attendDate));
                ps.setString(3, ctx.attendType);
                if (ctx.reviewId != null) ps.setLong(4, ctx.reviewId); else ps.setNull(4, java.sql.Types.BIGINT);
                ps.setString(5, ctx.reviewNo);
                ps.setBigDecimal(6, ctx.hours);
                ps.setBigDecimal(7, ctx.feeSnapshot);
                ps.setString(8, blankToNull(request.remark()));
                ps.setLong(9, currentUserId);
                return ps;
            }, keyHolder);
            Number key = keyHolder.getKey();
            if (key == null) throw new BusinessException("创建考勤失败：未获取到考勤ID");
            aid = key.longValue();
        } catch (DuplicateKeyException ex) {
            log.warn("创建考勤失败：唯一键冲突，专家ID={}，日期={}", id, request.attendDate());
            throw new BusinessException(400, "该专家当日同一评审已存在考勤记录");
        }
        log.info("创建考勤成功：考勤ID={}，专家ID={}，日期={}，类型={}，操作人ID={}", aid, id, ctx.attendDate, ctx.attendType, currentUserId);
        return Result.ok(loadAttendanceById(aid));
    }

    @PutMapping("/expert-attendances/{aid}")
    @Transactional
    public Result<AttendanceRow> update(@PathVariable Long aid, @Valid @RequestBody AttendanceRequest request) {
        checkPermission("review:expert:attendance:edit");
        AttendanceRow existing = loadAttendanceById(aid);
        ExpertSummary expert = loadExpertSummary(existing.expertId());
        AttendanceContext ctx = buildContext(expert, request);
        Long currentUserId = StpUtil.getLoginIdAsLong();
        try {
            jdbcTemplate.update(
                """
                    UPDATE rv_review_expert_attendance
                    SET attend_date = ?, attend_type = ?, review_id = ?, review_no = ?,
                        hours = ?, fee_snapshot = ?, remark = ?, update_by = ?
                    WHERE id = ? AND del_flag = 0
                    """,
                Date.valueOf(ctx.attendDate),
                ctx.attendType,
                ctx.reviewId,
                ctx.reviewNo,
                ctx.hours,
                ctx.feeSnapshot,
                blankToNull(request.remark()),
                currentUserId,
                aid
            );
        } catch (DuplicateKeyException ex) {
            log.warn("更新考勤失败：唯一键冲突，考勤ID={}", aid);
            throw new BusinessException(400, "该专家当日同一评审已存在考勤记录");
        }
        log.info("更新考勤成功：考勤ID={}，操作人ID={}", aid, currentUserId);
        return Result.ok(loadAttendanceById(aid));
    }

    @DeleteMapping("/expert-attendances/{aid}")
    @Transactional
    public Result<Void> delete(@PathVariable Long aid) {
        checkPermission("review:expert:attendance:remove");
        loadAttendanceById(aid); // 校验存在
        Long currentUserId = StpUtil.getLoginIdAsLong();
        jdbcTemplate.update("UPDATE rv_review_expert_attendance SET del_flag = 1, update_by = ? WHERE id = ?", currentUserId, aid);
        log.info("删除考勤成功：考勤ID={}，操作人ID={}", aid, currentUserId);
        return Result.ok();
    }

    // ============================================================
    // 三、评审下拉（录入考勤选关联评审用）
    // ============================================================

    @GetMapping("/reviews/options")
    public Result<List<ReviewBrief>> reviewOptions() {
        checkPermission("review:expert:attendance:list");
        List<ReviewBrief> rows = jdbcTemplate.query(
            """
                SELECT id, review_no, project_name, COALESCE(enterprise_name, '') enterprise_name,
                       review_status, COALESCE(current_node_name, '') current_node_name
                FROM rv_review
                WHERE del_flag = 0
                ORDER BY id DESC
                LIMIT 50
                """,
            (rs, rowNum) -> new ReviewBrief(
                rs.getLong("id"),
                rs.getString("review_no"),
                rs.getString("project_name"),
                rs.getString("enterprise_name"),
                rs.getString("review_status"),
                rs.getString("current_node_name"),
                0
            )
        );
        log.info("查询评审下拉成功：共{}条", rows.size());
        return Result.ok(rows);
    }

    // ============================================================
    // 内部：SQL 与映射
    // ============================================================

    private static final String BASE_ATTENDANCE_SQL = """
        SELECT a.id, a.expert_id, e.expert_name, a.attend_date, a.attend_type,
               a.review_id, COALESCE(a.review_no, '') review_no,
               COALESCE(r.project_name, '') project_name,
               a.hours, a.fee_snapshot, COALESCE(a.remark, '') remark,
               a.create_time
        FROM rv_review_expert_attendance a
        JOIN rv_review_expert e ON e.id = a.expert_id AND e.del_flag = 0
        LEFT JOIN rv_review r ON r.id = a.review_id AND r.del_flag = 0
        WHERE a.del_flag = 0
        """;

    private List<AttendanceRow> loadAttendances(Long expertId, YearMonth month) {
        return jdbcTemplate.query(
            BASE_ATTENDANCE_SQL + " AND a.expert_id = ? AND a.attend_date >= ? AND a.attend_date < ? ORDER BY a.attend_date, a.id",
            this::mapAttendance,
            expertId,
            Date.valueOf(month.atDay(1)),
            Date.valueOf(month.plusMonths(1).atDay(1))
        );
    }

    private AttendanceRow loadAttendanceById(Long aid) {
        List<AttendanceRow> rows = jdbcTemplate.query(BASE_ATTENDANCE_SQL + " AND a.id = ?", this::mapAttendance, aid);
        if (rows.isEmpty()) throw new BusinessException(404, "考勤记录不存在");
        return rows.get(0);
    }

    private AttendanceRow mapAttendance(java.sql.ResultSet rs, int rowNum) throws java.sql.SQLException {
        long reviewIdVal = rs.getLong("review_id");
        Long reviewId = rs.wasNull() ? null : reviewIdVal;
        return new AttendanceRow(
            rs.getLong("id"),
            rs.getLong("expert_id"),
            rs.getString("expert_name"),
            rs.getDate("attend_date").toLocalDate().toString(),
            rs.getString("attend_type"),
            attendTypeLabel(rs.getString("attend_type")),
            reviewId,
            rs.getString("review_no"),
            rs.getString("project_name"),
            rs.getBigDecimal("hours"),
            rs.getBigDecimal("fee_snapshot"),
            rs.getString("remark")
        );
    }

    private ExpertSummary loadExpertSummary(Long id) {
        List<ExpertSummary> rows = jdbcTemplate.query(
            """
                SELECT e.id, e.category_id, COALESCE(c.category_name, '') category_name,
                       e.expert_name, COALESCE(e.phone, '') phone, COALESCE(e.email, '') email,
                       COALESCE(e.company, '') company, COALESCE(e.expert_title, '') expert_title,
                       COALESCE(e.specialty, '') specialty, COALESCE(e.certificate_no, '') certificate_no,
                       e.current_task_count, e.total_review_count, e.daily_fee, e.status, COALESCE(e.remark, '') remark
                FROM rv_review_expert e
                LEFT JOIN rv_expert_category c ON c.id = e.category_id AND c.del_flag = 0
                WHERE e.id = ? AND e.del_flag = 0
                """,
            (rs, rowNum) -> new ExpertSummary(
                rs.getLong("id"),
                (Long) rs.getObject("category_id"),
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
                rs.getInt("status") == 0 ? "停用" : "正常",
                rs.getInt("status"),
                rs.getString("remark")
            ),
            id
        );
        if (rows.isEmpty()) throw new BusinessException(404, "评审专家不存在");
        return rows.get(0);
    }

    private void ensureExpertExists(Long id) {
        Integer count = jdbcTemplate.queryForObject(
            "SELECT COUNT(1) FROM rv_review_expert WHERE id = ? AND del_flag = 0", Integer.class, id);
        if (count == null || count == 0) throw new BusinessException(404, "评审专家不存在");
    }

    private List<ReviewBrief> loadRelatedReviews(List<AttendanceRow> attendances) {
        Map<Long, ReviewBrief> grouped = new LinkedHashMap<>();
        Map<Long, Integer> counts = new LinkedHashMap<>();
        for (AttendanceRow row : attendances) {
            if (row.reviewId() == null) continue;
            counts.merge(row.reviewId(), 1, Integer::sum);
        }
        if (counts.isEmpty()) return List.of();
        StringBuilder ids = new StringBuilder();
        for (Long id : counts.keySet()) {
            if (ids.length() > 0) ids.append(',');
            ids.append(id);
        }
        List<ReviewBrief> reviews = jdbcTemplate.query(
            "SELECT id, review_no, project_name, COALESCE(enterprise_name, '') enterprise_name, review_status, " +
                "COALESCE(current_node_name, '') current_node_name FROM rv_review WHERE del_flag = 0 AND id IN (" + ids + ")",
            (rs, rowNum) -> new ReviewBrief(
                rs.getLong("id"),
                rs.getString("review_no"),
                rs.getString("project_name"),
                rs.getString("enterprise_name"),
                rs.getString("review_status"),
                rs.getString("current_node_name"),
                counts.getOrDefault(rs.getLong("id"), 0)
            )
        );
        for (ReviewBrief brief : reviews) grouped.put(brief.id(), brief);
        return new ArrayList<>(grouped.values());
    }

    private MonthlySummary summarize(YearMonth month, List<AttendanceRow> rows) {
        BigDecimal duty = BigDecimal.ZERO;
        BigDecimal overtime = BigDecimal.ZERO;
        BigDecimal leave = BigDecimal.ZERO;
        BigDecimal absent = BigDecimal.ZERO;
        BigDecimal totalFee = BigDecimal.ZERO;
        for (AttendanceRow row : rows) {
            BigDecimal hours = row.hours() == null ? BigDecimal.ZERO : row.hours();
            switch (row.attendType()) {
                case "duty" -> duty = duty.add(hours);
                case "overtime" -> overtime = overtime.add(hours);
                case "leave" -> leave = leave.add(hours);
                case "absent" -> absent = absent.add(hours);
                default -> {}
            }
            if (row.feeSnapshot() != null) totalFee = totalFee.add(row.feeSnapshot());
        }
        return new MonthlySummary(
            month.format(MONTH_FORMAT),
            duty.setScale(1, RoundingMode.HALF_UP),
            overtime.setScale(1, RoundingMode.HALF_UP),
            leave.setScale(1, RoundingMode.HALF_UP),
            absent.setScale(1, RoundingMode.HALF_UP),
            totalFee.setScale(2, RoundingMode.HALF_UP)
        );
    }

    private AttendanceContext buildContext(ExpertSummary expert, AttendanceRequest request) {
        LocalDate date;
        try {
            date = LocalDate.parse(request.attendDate());
        } catch (DateTimeParseException ex) {
            throw new BusinessException(400, "考勤日期格式应为 yyyy-MM-dd");
        }
        String type = request.attendType() == null ? "duty" : request.attendType().trim();
        if (!List.of("duty", "overtime", "leave", "absent").contains(type)) {
            throw new BusinessException(400, "考勤类型非法");
        }
        BigDecimal hours = request.hours() == null ? BigDecimal.ONE : request.hours();
        if (hours.signum() <= 0 || hours.compareTo(BigDecimal.valueOf(2)) > 0) {
            throw new BusinessException(400, "工时应在 (0, 2] 之间");
        }
        hours = hours.setScale(1, RoundingMode.HALF_UP);
        Long reviewId = request.reviewId();
        String reviewNo = null;
        if (reviewId != null) {
            List<String> nos = jdbcTemplate.queryForList(
                "SELECT review_no FROM rv_review WHERE id = ? AND del_flag = 0", String.class, reviewId);
            if (nos.isEmpty()) throw new BusinessException(400, "关联的评审任务不存在");
            reviewNo = nos.get(0);
        }
        BigDecimal feeSnapshot = BigDecimal.ZERO;
        BigDecimal dailyFee = expert.dailyFee() == null ? BigDecimal.ZERO : expert.dailyFee();
        if ("duty".equals(type) || "overtime".equals(type)) {
            feeSnapshot = dailyFee.multiply(hours).setScale(2, RoundingMode.HALF_UP);
        }
        return new AttendanceContext(date, type, reviewId, reviewNo, hours, feeSnapshot);
    }

    private YearMonth parseMonth(String yearMonth) {
        if (yearMonth == null || yearMonth.isBlank()) return YearMonth.now();
        try {
            return YearMonth.parse(yearMonth.trim(), MONTH_FORMAT);
        } catch (DateTimeParseException ex) {
            throw new BusinessException(400, "yearMonth 参数格式应为 yyyy-MM");
        }
    }

    private String attendTypeLabel(String type) {
        return switch (type == null ? "duty" : type) {
            case "overtime" -> "加班";
            case "leave" -> "请假";
            case "absent" -> "缺勤";
            default -> "出勤";
        };
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private void checkPermission(String permission) {
        StpUtil.checkLogin();
        Long userId = StpUtil.getLoginIdAsLong();
        List<String> roles = jdbcTemplate.queryForList(
            "SELECT r.role_key FROM sys_user_role ur JOIN sys_role r ON r.id = ur.role_id WHERE ur.user_id = ? AND r.status = 1 AND r.del_flag = 0",
            String.class, userId);
        if (roles.contains("admin")) return;
        Integer count = jdbcTemplate.queryForObject(
            """
                SELECT COUNT(1) FROM sys_user_role ur
                JOIN sys_role_menu rm ON rm.role_id = ur.role_id
                JOIN sys_menu m ON m.id = rm.menu_id
                WHERE ur.user_id = ? AND m.permission = ? AND m.status = 1 AND m.del_flag = 0
                """,
            Integer.class, userId, permission);
        if (count == null || count == 0) {
            log.warn("评审专家考勤权限校验失败：用户ID={}，权限={}", userId, permission);
            throw new BusinessException(403, "无权限执行该操作");
        }
    }

    // ============================================================
    // DTO
    // ============================================================

    public record ExpertDetail(ExpertSummary expert, MonthlySummary monthlySummary, List<AttendanceRow> attendances, List<ReviewBrief> reviews) {}

    public record ExpertSummary(
        Long id, Long categoryId, String categoryName, String name, String phone, String email,
        String company, String title, String specialty, String certificateNo,
        Integer currentTaskCount, Integer totalReviewCount, BigDecimal dailyFee,
        String status, Integer statusValue, String remark
    ) {}

    public record AttendanceRow(
        Long id, Long expertId, String expertName, String attendDate, String attendType, String attendTypeLabel,
        Long reviewId, String reviewNo, String projectName, BigDecimal hours, BigDecimal feeSnapshot, String remark
    ) {}

    public record MonthlySummary(
        String yearMonth, BigDecimal dutyDays, BigDecimal overtimeHours, BigDecimal leaveDays, BigDecimal absentDays, BigDecimal totalFee
    ) {}

    public record ReviewBrief(
        Long id, String reviewNo, String projectName, String enterpriseName, String reviewStatus, String currentNodeName, Integer attendanceCount
    ) {}

    public record AttendanceRequest(
        @NotBlank(message = "考勤日期不能为空") String attendDate,
        @NotBlank(message = "考勤类型不能为空") String attendType,
        Long reviewId,
        @NotNull(message = "工时不能为空") BigDecimal hours,
        String remark
    ) {}

    private record AttendanceContext(LocalDate attendDate, String attendType, Long reviewId, String reviewNo, BigDecimal hours, BigDecimal feeSnapshot) {}
}
