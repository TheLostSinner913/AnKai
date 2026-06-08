package com.ankai.approval.admin.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * 评审专家模块启动补偿。
 * 当前项目默认关闭 Flyway，本补偿用于避免本地或线上环境漏执行 V2/V3/V4 迁移后出现菜单权限缺失。
 */
@Component
public class ReviewExpertModuleInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ReviewExpertModuleInitializer.class);

    private final JdbcTemplate jdbcTemplate;

    public ReviewExpertModuleInitializer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!tableExists("sys_menu") || !tableExists("sys_role") || !tableExists("sys_role_menu")) {
            log.info("评审专家模块权限补偿跳过：基础权限表尚未初始化");
            return;
        }
        ensureExpertTables();
        ensureEnterpriseReviewTables();
        ensureExpertSeedData();
        ensureExpertMenus();
        ensureExpertAppEntry();
        ensureRoleMenus();
        log.info("评审专家模块权限与工作台入口补偿完成");
    }

    private void ensureExpertTables() {
        jdbcTemplate.update("""
            CREATE TABLE IF NOT EXISTS rv_expert_category (
                id BIGINT NOT NULL AUTO_INCREMENT COMMENT '专家分类ID',
                category_name VARCHAR(80) NOT NULL COMMENT '分类名称',
                category_code VARCHAR(64) NOT NULL COMMENT '分类编码',
                sort INT NOT NULL DEFAULT 0 COMMENT '排序',
                status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1启用 0停用',
                remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
                create_by BIGINT DEFAULT NULL COMMENT '创建人',
                create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
                update_by BIGINT DEFAULT NULL COMMENT '更新人',
                update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
                del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
                PRIMARY KEY (id),
                UNIQUE KEY uk_expert_category_code (category_code),
                KEY idx_status (status)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评审专家分类表'
            """);

        jdbcTemplate.update("""
            CREATE TABLE IF NOT EXISTS rv_review_expert (
                id BIGINT NOT NULL AUTO_INCREMENT COMMENT '评审专家ID',
                category_id BIGINT DEFAULT NULL COMMENT '专家分类ID',
                expert_name VARCHAR(50) NOT NULL COMMENT '专家姓名',
                phone VARCHAR(20) DEFAULT NULL COMMENT '手机号',
                email VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
                company VARCHAR(120) DEFAULT NULL COMMENT '外部单位',
                expert_title VARCHAR(80) DEFAULT NULL COMMENT '职称/资质',
                specialty VARCHAR(200) DEFAULT NULL COMMENT '专业方向',
                certificate_no VARCHAR(80) DEFAULT NULL COMMENT '证书编号',
                current_task_count INT NOT NULL DEFAULT 0 COMMENT '当前评审任务数',
                total_review_count INT NOT NULL DEFAULT 0 COMMENT '累计评审次数',
                status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1启用 0停用',
                remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
                create_by BIGINT DEFAULT NULL COMMENT '创建人',
                create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
                update_by BIGINT DEFAULT NULL COMMENT '更新人',
                update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
                del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
                PRIMARY KEY (id),
                KEY idx_status (status),
                KEY idx_category (category_id),
                KEY idx_specialty (specialty)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='编外评审专家表'
            """);

        if (!columnExists("rv_review_expert", "daily_fee")) {
            jdbcTemplate.update("""
                ALTER TABLE rv_review_expert
                ADD COLUMN daily_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '每日费用（¥/天）' AFTER total_review_count
                """);
            log.info("评审专家模块补偿：已新增每日费用字段 daily_fee");
        }

        jdbcTemplate.update("""
            CREATE TABLE IF NOT EXISTS rv_review_expert_attendance (
                id BIGINT NOT NULL AUTO_INCREMENT COMMENT '考勤ID',
                expert_id BIGINT NOT NULL COMMENT '评审专家ID',
                attend_date DATE NOT NULL COMMENT '考勤日期',
                attend_type VARCHAR(20) NOT NULL DEFAULT 'duty' COMMENT '考勤类型：duty出勤 overtime加班 leave请假 absent缺勤',
                review_id BIGINT DEFAULT NULL COMMENT '关联评审ID（可空）',
                review_no VARCHAR(40) DEFAULT NULL COMMENT '评审编号冗余（前端展示）',
                hours DECIMAL(4,1) NOT NULL DEFAULT 1.0 COMMENT '工时倍数：1=全天 0.5=半天 1.5/2=加班',
                fee_snapshot DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '当日费用快照（出勤/加班才计费）',
                remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
                create_by BIGINT DEFAULT NULL COMMENT '创建人',
                create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
                update_by BIGINT DEFAULT NULL COMMENT '更新人',
                update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
                del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
                PRIMARY KEY (id),
                KEY idx_expert_date (expert_id, attend_date),
                KEY idx_year_month (attend_date),
                KEY idx_review (review_id),
                UNIQUE KEY uk_expert_date_review (expert_id, attend_date, review_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评审专家考勤表'
            """);
    }

    private void ensureEnterpriseReviewTables() {
        if (!tableExists("rv_review")) {
            log.info("企业标准化评审补偿跳过：rv_review 表不存在");
            return;
        }
        if (!columnExists("rv_review", "zone")) {
            jdbcTemplate.update("""
                ALTER TABLE rv_review
                ADD COLUMN zone VARCHAR(80) DEFAULT NULL COMMENT '分区/镇街' AFTER enterprise_name
                """);
            log.info("企业标准化评审补偿：已新增分区字段 zone");
        }
        jdbcTemplate.update("""
            CREATE TABLE IF NOT EXISTS rv_review_external_expert (
                id BIGINT NOT NULL AUTO_INCREMENT COMMENT '评审外部专家关联ID',
                review_id BIGINT NOT NULL COMMENT '评审单ID',
                expert_id BIGINT NOT NULL COMMENT '评审专家ID',
                expert_name VARCHAR(50) NOT NULL COMMENT '专家姓名',
                category_name VARCHAR(80) DEFAULT NULL COMMENT '专家分类名称快照',
                review_result VARCHAR(20) NOT NULL DEFAULT 'pending' COMMENT '评审结果',
                review_comment VARCHAR(500) DEFAULT NULL COMMENT '评审意见',
                create_by BIGINT DEFAULT NULL COMMENT '创建人',
                create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
                update_by BIGINT DEFAULT NULL COMMENT '更新人',
                update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
                del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
                PRIMARY KEY (id),
                KEY idx_review (review_id),
                KEY idx_expert (expert_id),
                UNIQUE KEY uk_review_expert (review_id, expert_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评审外部专家关联表'
            """);
    }

    private void ensureExpertSeedData() {
        jdbcTemplate.update("""
            INSERT INTO rv_expert_category (id, category_name, category_code, sort, status, remark, create_by)
            VALUES
                (1, '安全评价专家', 'SAFETY_ASSESSMENT', 1, 1, '编外专家分类，不对应OA岗位', 1),
                (2, '职业卫生专家', 'OCCUPATIONAL_HEALTH', 2, 1, '编外专家分类，不对应OA岗位', 1),
                (3, '标准化评审专家', 'STANDARD_REVIEW', 3, 1, '编外专家分类，不对应OA岗位', 1)
            ON DUPLICATE KEY UPDATE category_name = VALUES(category_name), sort = VALUES(sort), status = VALUES(status), del_flag = 0
            """);

        jdbcTemplate.update("""
            INSERT INTO rv_review_expert
                (id, category_id, expert_name, phone, email, company, expert_title, specialty, certificate_no, current_task_count, total_review_count, daily_fee, status, remark, create_by)
            VALUES
                (1, 1, '张建设', '13800010001', 'zhangjianshe@example.com', '天津安全技术专家库', '高级工程师', '安全评价、现场核查', 'TJ-AQ-2024-001', 1, 12, 1500.00, 1, '编外评审专家，不属于OA内部岗位', 1),
                (2, 2, '林晓月', '13800010002', 'linxiaoyue@example.com', '职业卫生专家库', '主任医师', '职业卫生评价、检测报告核验', 'TJ-ZW-2024-006', 2, 18, 1800.00, 1, '编外评审专家，不属于OA内部岗位', 1),
                (3, 3, '周文博', '13800010003', 'zhouwenbo@example.com', '标准化评审专家库', '注册安全工程师', '安全生产标准化、整改复查', 'TJ-BZ-2024-011', 0, 9, 1200.00, 1, '编外评审专家，不属于OA内部岗位', 1)
            ON DUPLICATE KEY UPDATE daily_fee = VALUES(daily_fee), status = VALUES(status), del_flag = 0
            """);
    }

    private void ensureExpertMenus() {
        jdbcTemplate.update("""
            INSERT INTO sys_menu (id, parent_id, menu_name, menu_type, path, component, permission, icon, sort, visible, status, remark, create_by)
            VALUES
                (320, 300, '评审专家管理', 'C', '/review/experts', 'review/experts/index', 'review:expert:list', 'person', 2, 1, 1, '管理编外评审专家资料，不对应OA岗位', 1),
                (321, 320, '专家新增', 'F', NULL, NULL, 'review:expert:add', NULL, 1, 1, 1, NULL, 1),
                (322, 320, '专家编辑', 'F', NULL, NULL, 'review:expert:edit', NULL, 2, 1, 1, NULL, 1),
                (323, 320, '专家删除', 'F', NULL, NULL, 'review:expert:remove', NULL, 3, 1, 1, NULL, 1),
                (324, 320, '专家分类维护', 'F', NULL, NULL, 'review:expert-category:manage', NULL, 4, 1, 1, NULL, 1),
                (325, 320, '专家详情查看', 'F', NULL, NULL, 'review:expert:detail', NULL, 5, 1, 1, '查看评审专家详情（基本信息/考勤/评审/费用）', 1),
                (326, 320, '专家考勤查询', 'F', NULL, NULL, 'review:expert:attendance:list', NULL, 6, 1, 1, '查询评审专家考勤记录', 1),
                (327, 320, '专家考勤录入', 'F', NULL, NULL, 'review:expert:attendance:edit', NULL, 7, 1, 1, '新增/编辑评审专家考勤记录', 1),
                (328, 320, '专家考勤删除', 'F', NULL, NULL, 'review:expert:attendance:remove', NULL, 8, 1, 1, '删除评审专家考勤记录', 1)
            ON DUPLICATE KEY UPDATE parent_id = VALUES(parent_id), menu_name = VALUES(menu_name),
                menu_type = VALUES(menu_type), path = VALUES(path), component = VALUES(component),
                permission = VALUES(permission), icon = VALUES(icon), sort = VALUES(sort),
                visible = VALUES(visible), status = VALUES(status), remark = VALUES(remark), del_flag = 0
            """);
    }

    private void ensureExpertAppEntry() {
        if (!tableExists("sys_app_module")) {
            log.info("评审专家模块工作台入口补偿跳过：sys_app_module 表不存在");
            return;
        }
        jdbcTemplate.update("""
            INSERT INTO sys_app_module
                (app_code, app_name, subtitle, icon, theme_color, home_route, entry_permission, status, sort, remark, create_by)
            VALUES
                ('REVIEW_EXPERT_MANAGE', '评审专家管理', '专家库、分类、考勤与费用', 'person', '#0f766e', '/apps/review-expert', 'review:expert:list', 1, 2, '工作台门户评审专家管理入口', 1)
            ON DUPLICATE KEY UPDATE app_name = VALUES(app_name), subtitle = VALUES(subtitle),
                icon = VALUES(icon), theme_color = VALUES(theme_color), home_route = VALUES(home_route),
                entry_permission = VALUES(entry_permission), status = VALUES(status), sort = VALUES(sort),
                remark = VALUES(remark), del_flag = 0
            """);
    }

    private void ensureRoleMenus() {
        int inserted = jdbcTemplate.update("""
            INSERT INTO sys_role_menu (role_id, menu_id)
            SELECT r.id, m.id
            FROM sys_role r
            JOIN sys_menu m ON m.id BETWEEN 320 AND 328
            LEFT JOIN sys_role_menu rm ON rm.role_id = r.id AND rm.menu_id = m.id
            WHERE r.role_key IN ('admin', 'center_manager', 'manager')
              AND rm.role_id IS NULL
            """);
        log.info("评审专家模块补偿：新增角色权限绑定{}条", inserted);
    }

    private boolean tableExists(String tableName) {
        Integer count = jdbcTemplate.queryForObject(
            """
                SELECT COUNT(1)
                FROM information_schema.tables
                WHERE table_schema = DATABASE() AND table_name = ?
                """,
            Integer.class,
            tableName
        );
        return count != null && count > 0;
    }

    private boolean columnExists(String tableName, String columnName) {
        Integer count = jdbcTemplate.queryForObject(
            """
                SELECT COUNT(1)
                FROM information_schema.columns
                WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?
                """,
            Integer.class,
            tableName,
            columnName
        );
        return count != null && count > 0;
    }
}
