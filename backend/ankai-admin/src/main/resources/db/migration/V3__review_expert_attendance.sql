-- V3 迭代：评审专家「每日费用」与「考勤管理」
-- 1) rv_review_expert 增加 daily_fee 字段（每日费用，¥/天）
-- 2) 新建 rv_review_expert_attendance 表（考勤记录，可关联评审）
-- 3) 新增菜单与权限节点

ALTER TABLE rv_review_expert
    ADD COLUMN daily_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '每日费用（¥/天）' AFTER total_review_count;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评审专家考勤表';

-- 演示数据：给已有专家初始化每日费用
UPDATE rv_review_expert SET daily_fee = 1500.00 WHERE id = 1 AND del_flag = 0;
UPDATE rv_review_expert SET daily_fee = 1800.00 WHERE id = 2 AND del_flag = 0;
UPDATE rv_review_expert SET daily_fee = 1200.00 WHERE id = 3 AND del_flag = 0;

-- 菜单与权限
INSERT INTO sys_menu (id, parent_id, menu_name, menu_type, path, component, permission, icon, sort, visible, status, remark, create_by) VALUES
    (325, 320, '专家详情查看', 'F', NULL, NULL, 'review:expert:detail', NULL, 5, 1, 1, '查看评审专家详情（基本信息/考勤/评审/费用）', 1),
    (326, 320, '专家考勤查询', 'F', NULL, NULL, 'review:expert:attendance:list', NULL, 6, 1, 1, '查询评审专家考勤记录', 1),
    (327, 320, '专家考勤录入', 'F', NULL, NULL, 'review:expert:attendance:edit', NULL, 7, 1, 1, '新增/编辑评审专家考勤记录', 1),
    (328, 320, '专家考勤删除', 'F', NULL, NULL, 'review:expert:attendance:remove', NULL, 8, 1, 1, '删除评审专家考勤记录', 1);

INSERT INTO sys_role_menu (role_id, menu_id)
SELECT r.id, m.id
FROM sys_role r
JOIN sys_menu m ON m.id IN (325, 326, 327, 328)
WHERE r.role_key IN ('admin', 'center_manager', 'manager');
