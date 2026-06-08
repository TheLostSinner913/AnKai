-- 企业标准化评审新增接口配套结构
-- 1) rv_review 增加分区字段
-- 2) 新建评审与编外专家关联表，用于后续专家考勤和评审处理闭环

SET @zone_column_count := (
    SELECT COUNT(1)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'rv_review'
      AND column_name = 'zone'
);
SET @zone_sql := IF(
    @zone_column_count = 0,
    'ALTER TABLE rv_review ADD COLUMN zone VARCHAR(80) DEFAULT NULL COMMENT ''分区/镇街'' AFTER enterprise_name',
    'SELECT 1'
);
PREPARE zone_stmt FROM @zone_sql;
EXECUTE zone_stmt;
DEALLOCATE PREPARE zone_stmt;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评审外部专家关联表';
