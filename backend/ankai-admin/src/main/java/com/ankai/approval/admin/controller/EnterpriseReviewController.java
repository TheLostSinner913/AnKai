package com.ankai.approval.admin.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ankai.approval.common.core.Result;
import com.ankai.approval.common.exception.BusinessException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@Validated
@RestController
@RequestMapping("/api/v1/review")
public class EnterpriseReviewController {

    private static final Logger log = LoggerFactory.getLogger(EnterpriseReviewController.class);
    private static final DateTimeFormatter REVIEW_NO_FORMAT = DateTimeFormatter.ofPattern("yyyyMMddHHmmssSSS");
    private static final DateTimeFormatter DISPLAY_TIME_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;
    private final Path reviewFileRoot;

    public EnterpriseReviewController(
        JdbcTemplate jdbcTemplate,
        ObjectMapper objectMapper,
        @Value("${ankai.review.file-root:/opt/标准化评审}") String reviewFileRoot
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
        this.reviewFileRoot = Paths.get(reviewFileRoot);
    }

    @GetMapping("/reviews")
    public Result<List<ReviewRow>> list() {
        checkPermission("review:review:list");
        List<ReviewRow> rows = jdbcTemplate.query(
            """
                SELECT r.id, r.review_no, r.enterprise_name, COALESCE(r.zone, '') zone,
                       r.project_name, COALESCE(r.amount, 0) amount, COALESCE(r.reason, '') reason,
                       r.review_status, COALESCE(r.current_node_name, '') current_node_name,
                       r.applicant_name, COALESCE(r.dept_name, '') dept_name, r.submit_time
                FROM rv_review r
                WHERE r.del_flag = 0
                ORDER BY r.id DESC
                LIMIT 100
                """,
            (rs, rowNum) -> new ReviewRow(
                rs.getLong("id"),
                rs.getString("review_no"),
                rs.getString("project_name"),
                rs.getString("enterprise_name"),
                rs.getString("zone"),
                rs.getString("applicant_name"),
                rs.getString("dept_name"),
                rs.getBigDecimal("amount"),
                statusLabel(rs.getString("review_status")),
                rs.getString("review_status"),
                rs.getString("current_node_name"),
                formatTime(rs.getTimestamp("submit_time")),
                rs.getString("reason"),
                loadReviewers(rs.getLong("id")),
                List.of()
            )
        );
        log.info("查询企业标准化评审列表成功：共{}条", rows.size());
        return Result.ok(rows);
    }

    @GetMapping("/reviews/{id}")
    public Result<ReviewRow> detail(@PathVariable Long id) {
        checkPermission("review:review:list");
        ReviewRow row = loadReview(id);
        log.info("查询企业标准化评审详情成功：评审ID={}，评审编号={}", id, row.reviewNo());
        return Result.ok(row);
    }

    @PostMapping(value = "/reviews", consumes = MediaType.APPLICATION_JSON_VALUE)
    @Transactional
    public Result<ReviewRow> create(@Valid @RequestBody ReviewCreateRequest request) {
        return createReview(request, List.of(), List.of(), List.of(), List.of());
    }

    @PostMapping(value = "/reviews", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public Result<ReviewRow> createMultipart(
        @RequestPart("payload") String payload,
        @RequestPart(value = "planFiles", required = false) List<MultipartFile> planFiles,
        @RequestPart(value = "reportFiles", required = false) List<MultipartFile> reportFiles,
        @RequestPart(value = "recheckFiles", required = false) List<MultipartFile> recheckFiles,
        @RequestPart(value = "rectifyFiles", required = false) List<MultipartFile> rectifyFiles
    ) {
        try {
            ReviewCreateRequest request = objectMapper.readValue(payload, ReviewCreateRequest.class);
            return createReview(request, safeFiles(planFiles), safeFiles(reportFiles), safeFiles(recheckFiles), safeFiles(rectifyFiles));
        } catch (JsonProcessingException ex) {
            log.warn("创建企业标准化评审失败：表单数据解析失败");
            throw new BusinessException(400, "评审申请数据格式不正确");
        }
    }

    private Result<ReviewRow> createReview(
        @Valid ReviewCreateRequest request,
        List<MultipartFile> planUploads,
        List<MultipartFile> reportUploads,
        List<MultipartFile> recheckUploads,
        List<MultipartFile> rectifyUploads
    ) {
        checkPermission("review:review:add");
        Long currentUserId = StpUtil.getLoginIdAsLong();
        Applicant applicant = loadApplicant(currentUserId);
        Long enterpriseId = upsertEnterprise(request, currentUserId);
        List<ExpertSnapshot> experts = loadSelectedExperts(request.reviewers());
        if (experts.isEmpty()) {
            throw new BusinessException(400, "请至少选择一名可用评审专家");
        }

        String reviewNo = "REV-" + LocalDateTime.now().format(REVIEW_NO_FORMAT);
        String projectName = request.enterpriseName().trim() + "标准化评审";
        Long reviewId = insertReview(request, currentUserId, applicant, enterpriseId, reviewNo, projectName);
        insertReviewExperts(reviewId, experts, currentUserId);
        insertAttachments(reviewId, request, currentUserId);
        insertUploadedAttachments(reviewId, request.enterpriseName(), "plan", 2, planUploads, currentUserId);
        insertUploadedAttachments(reviewId, request.enterpriseName(), "report", 3, reportUploads, currentUserId);
        insertUploadedAttachments(reviewId, request.enterpriseName(), "recheck", 4, recheckUploads, currentUserId);
        insertUploadedAttachments(reviewId, request.enterpriseName(), "rectify", 4, rectifyUploads, currentUserId);

        log.info("创建企业标准化评审成功：评审ID={}，评审编号={}，企业={}，专家{}人，操作人ID={}",
            reviewId, reviewNo, request.enterpriseName(), experts.size(), currentUserId);
        return Result.ok(loadReview(reviewId));
    }

    private Long insertReview(
        ReviewCreateRequest request,
        Long currentUserId,
        Applicant applicant,
        Long enterpriseId,
        String reviewNo,
        String projectName
    ) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(
                """
                    INSERT INTO rv_review
                        (review_no, enterprise_id, enterprise_name, zone, review_type, project_name,
                         amount, reason, auditor_name, review_status, current_node_name,
                         applicant_id, applicant_name, dept_id, dept_name, submit_time, create_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)
                    """,
                Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, reviewNo);
            ps.setLong(2, enterpriseId);
            ps.setString(3, request.enterpriseName().trim());
            ps.setString(4, blankToNull(request.zone()));
            ps.setString(5, "企业标准化评审");
            ps.setString(6, projectName);
            ps.setBigDecimal(7, BigDecimal.ZERO);
            ps.setString(8, blankToNull(request.reason()));
            ps.setString(9, blankToNull(request.auditor()));
            ps.setString(10, "processing");
            ps.setString(11, "专家评审");
            ps.setLong(12, currentUserId);
            ps.setString(13, applicant.name());
            if (applicant.deptId() == null) ps.setNull(14, java.sql.Types.BIGINT); else ps.setLong(14, applicant.deptId());
            ps.setString(15, applicant.deptName());
            ps.setLong(16, currentUserId);
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new BusinessException("创建企业标准化评审失败：未获取到评审ID");
        }
        return key.longValue();
    }

    private Long upsertEnterprise(ReviewCreateRequest request, Long currentUserId) {
        String creditCode = blankToNull(request.creditCode());
        List<Long> existing;
        if (creditCode != null) {
            existing = jdbcTemplate.queryForList(
                "SELECT id FROM rv_enterprise WHERE credit_code = ? AND del_flag = 0 ORDER BY id DESC LIMIT 1",
                Long.class,
                creditCode
            );
        } else {
            existing = jdbcTemplate.queryForList(
                "SELECT id FROM rv_enterprise WHERE enterprise_name = ? AND del_flag = 0 ORDER BY id DESC LIMIT 1",
                Long.class,
                request.enterpriseName().trim()
            );
        }
        if (!existing.isEmpty()) {
            Long id = existing.get(0);
            jdbcTemplate.update(
                """
                    UPDATE rv_enterprise
                    SET enterprise_name = ?, credit_code = ?, remark = ?, update_by = ?
                    WHERE id = ? AND del_flag = 0
                    """,
                request.enterpriseName().trim(),
                creditCode,
                blankToNull(request.zone()),
                currentUserId,
                id
            );
            return id;
        }

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(
                """
                    INSERT INTO rv_enterprise
                        (enterprise_name, credit_code, remark, create_by)
                    VALUES (?, ?, ?, ?)
                    """,
                Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, request.enterpriseName().trim());
            ps.setString(2, creditCode);
            ps.setString(3, blankToNull(request.zone()));
            ps.setLong(4, currentUserId);
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new BusinessException("创建受评企业失败：未获取到企业ID");
        }
        return key.longValue();
    }

    private List<ExpertSnapshot> loadSelectedExperts(List<String> names) {
        List<String> cleanNames = names == null ? List.of() : names.stream()
            .filter(name -> name != null && !name.isBlank())
            .map(String::trim)
            .distinct()
            .toList();
        if (cleanNames.isEmpty()) {
            return List.of();
        }
        Map<String, ExpertSnapshot> byName = new LinkedHashMap<>();
        for (String name : cleanNames) {
            List<ExpertSnapshot> rows = jdbcTemplate.query(
                """
                    SELECT e.id, e.expert_name, COALESCE(c.category_name, '') category_name
                    FROM rv_review_expert e
                    LEFT JOIN rv_expert_category c ON c.id = e.category_id AND c.del_flag = 0
                    WHERE e.expert_name = ? AND e.status = 1 AND e.del_flag = 0
                    ORDER BY e.id
                    LIMIT 1
                    """,
                (rs, rowNum) -> new ExpertSnapshot(
                    rs.getLong("id"),
                    rs.getString("expert_name"),
                    rs.getString("category_name")
                ),
                name
            );
            if (rows.isEmpty()) {
                throw new BusinessException(400, "评审专家不存在或已停用：" + name);
            }
            byName.put(name, rows.get(0));
        }
        return new ArrayList<>(byName.values());
    }

    private void insertReviewExperts(Long reviewId, List<ExpertSnapshot> experts, Long currentUserId) {
        for (ExpertSnapshot expert : experts) {
            jdbcTemplate.update(
                """
                    INSERT INTO rv_review_external_expert
                        (review_id, expert_id, expert_name, category_name, create_by)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                reviewId,
                expert.id(),
                expert.name(),
                blankToNull(expert.categoryName()),
                currentUserId
            );
            jdbcTemplate.update(
                "UPDATE rv_review_expert SET current_task_count = current_task_count + 1, update_by = ? WHERE id = ?",
                currentUserId,
                expert.id()
            );
        }
    }

    private void insertAttachments(Long reviewId, ReviewCreateRequest request, Long currentUserId) {
        insertAttachments(reviewId, "plan", 2, request.planFiles(), currentUserId);
        insertAttachments(reviewId, "report", 3, request.reportFiles(), currentUserId);
        insertAttachments(reviewId, "recheck", 4, request.recheckFiles(), currentUserId);
        insertAttachments(reviewId, "rectify", 4, request.rectifyFiles(), currentUserId);
    }

    private void insertAttachments(Long reviewId, String materialType, int stepNo, List<FileMeta> files, Long currentUserId) {
        if (files == null || files.isEmpty()) {
            return;
        }
        for (FileMeta file : files) {
            if (file == null || file.name() == null || file.name().isBlank()) {
                continue;
            }
            jdbcTemplate.update(
                """
                    INSERT INTO rv_review_attachment
                        (review_id, file_id, file_name, file_url, material_type, step_no, create_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                reviewId,
                0L,
                file.name().trim(),
                blankToNull(file.url()),
                materialType,
                stepNo,
                currentUserId
            );
        }
    }

    private void insertUploadedAttachments(
        Long reviewId,
        String enterpriseName,
        String materialType,
        int stepNo,
        List<MultipartFile> files,
        Long currentUserId
    ) {
        if (files.isEmpty()) {
            return;
        }
        Path enterpriseDir = reviewFileRoot.resolve(safePathName(enterpriseName));
        try {
            Files.createDirectories(enterpriseDir);
        } catch (IOException ex) {
            log.warn("创建评审附件目录失败：目录={}", enterpriseDir);
            throw new BusinessException("创建评审附件目录失败，请检查服务器存储权限");
        }
        int index = 0;
        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) {
                continue;
            }
            index++;
            StoredFile stored = storeFile(enterpriseDir, materialType, index, file, currentUserId);
            jdbcTemplate.update(
                """
                    INSERT INTO rv_review_attachment
                        (review_id, file_id, file_name, file_url, material_type, step_no, create_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                reviewId,
                stored.fileId(),
                stored.originalName(),
                stored.fileUrl(),
                materialType,
                stepNo,
                currentUserId
            );
        }
    }

    private StoredFile storeFile(Path enterpriseDir, String materialType, int index, MultipartFile file, Long currentUserId) {
        String originalName = safeFileName(file.getOriginalFilename());
        String storageName = materialType + "-" + LocalDateTime.now().format(REVIEW_NO_FORMAT) + "-" + index + "-" + originalName;
        Path target = enterpriseDir.resolve(storageName).normalize();
        if (!target.startsWith(enterpriseDir.normalize())) {
            throw new BusinessException(400, "附件文件名不合法");
        }
        try {
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            log.warn("保存评审附件失败：文件={}，目录={}", originalName, enterpriseDir);
            throw new BusinessException("保存评审附件失败，请检查服务器存储权限");
        }
        String fileUrl = target.toAbsolutePath().toString();
        Long fileId = insertSysFile(originalName, storageName, enterpriseDir.toAbsolutePath().toString(), fileUrl, file.getSize(), file.getContentType(), currentUserId);
        log.info("保存评审附件成功：文件={}，路径={}", originalName, fileUrl);
        return new StoredFile(fileId, originalName, fileUrl);
    }

    private Long insertSysFile(
        String originalName,
        String storageName,
        String objectKey,
        String fileUrl,
        long fileSize,
        String contentType,
        Long currentUserId
    ) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(
                """
                    INSERT INTO sys_file
                        (original_name, storage_name, bucket_name, object_key, file_url, file_size, content_type, upload_user_id)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, originalName);
            ps.setString(2, storageName);
            ps.setString(3, "local");
            ps.setString(4, objectKey);
            ps.setString(5, fileUrl);
            ps.setLong(6, fileSize);
            ps.setString(7, blankToNull(contentType));
            ps.setLong(8, currentUserId);
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new BusinessException("保存附件记录失败：未获取到文件ID");
        }
        return key.longValue();
    }

    private ReviewRow loadReview(Long id) {
        List<ReviewRow> rows = jdbcTemplate.query(
            """
                SELECT r.id, r.review_no, r.enterprise_name, COALESCE(r.zone, '') zone,
                       r.project_name, COALESCE(r.amount, 0) amount, COALESCE(r.reason, '') reason,
                       r.review_status, COALESCE(r.current_node_name, '') current_node_name,
                       r.applicant_name, COALESCE(r.dept_name, '') dept_name, r.submit_time
                FROM rv_review r
                WHERE r.id = ? AND r.del_flag = 0
                """,
            (rs, rowNum) -> new ReviewRow(
                rs.getLong("id"),
                rs.getString("review_no"),
                rs.getString("project_name"),
                rs.getString("enterprise_name"),
                rs.getString("zone"),
                rs.getString("applicant_name"),
                rs.getString("dept_name"),
                rs.getBigDecimal("amount"),
                statusLabel(rs.getString("review_status")),
                rs.getString("review_status"),
                rs.getString("current_node_name"),
                formatTime(rs.getTimestamp("submit_time")),
                rs.getString("reason"),
                loadReviewers(rs.getLong("id")),
                loadAttachments(rs.getLong("id"))
            ),
            id
        );
        if (rows.isEmpty()) {
            throw new BusinessException(404, "企业标准化评审不存在");
        }
        return rows.get(0);
    }

    private List<String> loadReviewers(Long reviewId) {
        return jdbcTemplate.queryForList(
            """
                SELECT expert_name
                FROM rv_review_external_expert
                WHERE review_id = ? AND del_flag = 0
                ORDER BY id
                """,
            String.class,
            reviewId
        );
    }

    private List<AttachmentRow> loadAttachments(Long reviewId) {
        return jdbcTemplate.query(
            """
                SELECT id, file_name, COALESCE(file_url, '') file_url, material_type, step_no
                FROM rv_review_attachment
                WHERE review_id = ? AND del_flag = 0
                ORDER BY step_no, id
                """,
            (rs, rowNum) -> new AttachmentRow(
                rs.getLong("id"),
                rs.getString("file_name"),
                rs.getString("file_url"),
                rs.getString("material_type"),
                rs.getInt("step_no")
            ),
            reviewId
        );
    }

    private Applicant loadApplicant(Long userId) {
        List<Applicant> rows = jdbcTemplate.query(
            """
                SELECT u.nickname, u.dept_id, COALESCE(d.dept_name, '') dept_name
                FROM sys_user u
                LEFT JOIN sys_dept d ON d.id = u.dept_id AND d.del_flag = 0
                WHERE u.id = ? AND u.del_flag = 0
                """,
            (rs, rowNum) -> new Applicant(
                rs.getString("nickname"),
                (Long) rs.getObject("dept_id"),
                rs.getString("dept_name")
            ),
            userId
        );
        if (rows.isEmpty()) {
            return new Applicant("用户" + userId, null, "");
        }
        return rows.get(0);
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
            log.warn("企业标准化评审权限校验失败：用户ID={}，权限={}", userId, permission);
            throw new BusinessException(403, "无权限执行该操作");
        }
    }

    private String statusLabel(String status) {
        return switch (status == null ? "" : status) {
            case "approved" -> "已通过";
            case "pending", "todo" -> "待我审批";
            default -> "处理中";
        };
    }

    private String formatTime(Timestamp timestamp) {
        if (timestamp == null) {
            return "";
        }
        return timestamp.toLocalDateTime().format(DISPLAY_TIME_FORMAT);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private List<MultipartFile> safeFiles(List<MultipartFile> files) {
        return files == null ? List.of() : files;
    }

    private String safePathName(String value) {
        String name = value == null || value.isBlank() ? "未命名企业" : value.trim();
        return name.replaceAll("[\\\\/:*?\"<>|\\r\\n]", "_");
    }

    private String safeFileName(String value) {
        String name = value == null || value.isBlank() ? "未命名附件" : Paths.get(value).getFileName().toString();
        return name.replaceAll("[\\\\/:*?\"<>|\\r\\n]", "_");
    }

    public record ReviewCreateRequest(
        @NotBlank(message = "企业名称不能为空") String enterpriseName,
        String creditCode,
        String zone,
        String reason,
        List<String> reviewers,
        String auditor,
        List<FileMeta> planFiles,
        List<FileMeta> reportFiles,
        List<FileMeta> recheckFiles,
        List<FileMeta> rectifyFiles
    ) {}

    public record FileMeta(String name, Long size, String type, String url) {}

    public record ReviewRow(
        Long numericId,
        String reviewNo,
        String title,
        String enterpriseName,
        String zone,
        String applicant,
        String department,
        BigDecimal amount,
        String status,
        String statusValue,
        String currentNode,
        String time,
        String reason,
        List<String> reviewers,
        List<AttachmentRow> attachments
    ) {}

    public record AttachmentRow(Long id, String name, String url, String materialType, Integer stepNo) {}

    private record Applicant(String name, Long deptId, String deptName) {}

    private record ExpertSnapshot(Long id, String name, String categoryName) {}

    private record StoredFile(Long fileId, String originalName, String fileUrl) {}
}
