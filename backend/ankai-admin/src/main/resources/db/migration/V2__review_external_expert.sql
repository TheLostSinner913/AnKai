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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评审专家分类表';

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='编外评审专家表';

INSERT INTO rv_expert_category
    (id, category_name, category_code, sort, status, remark, create_by)
VALUES
    (1, '安全评价专家', 'SAFETY_ASSESSMENT', 1, 1, '编外专家分类，不对应OA岗位', 1),
    (2, '职业卫生专家', 'OCCUPATIONAL_HEALTH', 2, 1, '编外专家分类，不对应OA岗位', 1),
    (3, '标准化评审专家', 'STANDARD_REVIEW', 3, 1, '编外专家分类，不对应OA岗位', 1);

INSERT INTO rv_review_expert
    (id, category_id, expert_name, phone, email, company, expert_title, specialty, certificate_no, current_task_count, total_review_count, status, remark, create_by)
VALUES
    (1, 1, '张建设', '13800010001', 'zhangjianshe@example.com', '天津安全技术专家库', '高级工程师', '安全评价、现场核查', 'TJ-AQ-2024-001', 1, 12, 1, '编外评审专家，不属于OA内部岗位', 1),
    (2, 2, '林晓月', '13800010002', 'linxiaoyue@example.com', '职业卫生专家库', '主任医师', '职业卫生评价、检测报告核验', 'TJ-ZW-2024-006', 2, 18, 1, '编外评审专家，不属于OA内部岗位', 1),
    (3, 3, '周文博', '13800010003', 'zhouwenbo@example.com', '标准化评审专家库', '注册安全工程师', '安全生产标准化、整改复查', 'TJ-BZ-2024-011', 0, 9, 1, '编外评审专家，不属于OA内部岗位', 1);

INSERT INTO sys_menu (id, parent_id, menu_name, menu_type, path, component, permission, icon, sort, visible, status, remark, create_by)
VALUES
    (320, 300, '评审专家管理', 'C', '/review/experts', 'review/experts/index', 'review:expert:list', 'person', 2, 1, 1, '管理编外评审专家资料，不对应OA岗位', 1),
    (321, 320, '专家新增', 'F', NULL, NULL, 'review:expert:add', NULL, 1, 1, 1, NULL, 1),
    (322, 320, '专家编辑', 'F', NULL, NULL, 'review:expert:edit', NULL, 2, 1, 1, NULL, 1),
    (323, 320, '专家删除', 'F', NULL, NULL, 'review:expert:remove', NULL, 3, 1, 1, NULL, 1),
    (324, 320, '专家分类维护', 'F', NULL, NULL, 'review:expert-category:manage', NULL, 4, 1, 1, NULL, 1);

INSERT INTO sys_role_menu (role_id, menu_id)
SELECT r.id, m.id
FROM sys_role r
JOIN sys_menu m ON m.id IN (320, 321, 322, 323, 324)
WHERE r.role_key IN ('admin', 'center_manager', 'manager');

UPDATE sys_post
SET del_flag = 1, remark = '评审专家已改为编外专家资料管理，不再作为OA内部岗位'
WHERE post_code = 'EXPERT' AND del_flag = 0;
