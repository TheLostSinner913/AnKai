-- V4 修正：补齐评审专家管理在工作台业务应用中的入口，并补齐中心管理员权限。
-- 说明：V2/V3 已经执行过的环境不会重跑历史迁移，因此用新迁移做一次幂等补偿。

INSERT INTO sys_app_module
    (app_code, app_name, subtitle, icon, theme_color, home_route, entry_permission, status, sort, remark, create_by)
VALUES
    ('REVIEW_EXPERT_MANAGE', '评审专家管理', '专家库、分类、考勤与费用', 'person', '#0f766e', '/apps/review-expert', 'review:expert:list', 1, 2, '工作台门户评审专家管理入口', 1)
ON DUPLICATE KEY UPDATE
    app_code = VALUES(app_code),
    app_name = VALUES(app_name),
    subtitle = VALUES(subtitle),
    icon = VALUES(icon),
    theme_color = VALUES(theme_color),
    home_route = VALUES(home_route),
    entry_permission = VALUES(entry_permission),
    status = VALUES(status),
    sort = VALUES(sort),
    remark = VALUES(remark);

INSERT INTO sys_role_menu (role_id, menu_id)
SELECT r.id, m.id
FROM sys_role r
JOIN sys_menu m ON m.id IN (320, 321, 322, 323, 324, 325, 326, 327, 328)
LEFT JOIN sys_role_menu rm ON rm.role_id = r.id AND rm.menu_id = m.id
WHERE r.role_key IN ('admin', 'center_manager', 'manager')
  AND rm.role_id IS NULL;
