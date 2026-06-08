-- 安凯审批平台首版表结构
-- 目标库：ankai_db
-- 兼容版本：TencentDB MySQL 5.7

SET NAMES utf8mb4;

CREATE TABLE sys_dept (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '部门ID',
    parent_id BIGINT NOT NULL DEFAULT 0 COMMENT '父部门ID',
    ancestors VARCHAR(255) NOT NULL DEFAULT '0' COMMENT '祖级列表',
    dept_name VARCHAR(100) NOT NULL COMMENT '部门名称',
    dept_code VARCHAR(64) DEFAULT NULL COMMENT '部门编码',
    leader_user_id BIGINT DEFAULT NULL COMMENT '负责人用户ID',
    leader_name VARCHAR(50) DEFAULT NULL COMMENT '负责人姓名',
    phone VARCHAR(20) DEFAULT NULL COMMENT '联系电话',
    email VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
    sort INT NOT NULL DEFAULT 0 COMMENT '排序',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1启用 0停用',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    KEY idx_parent (parent_id),
    KEY idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='部门表';

CREATE TABLE sys_post (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '岗位ID',
    post_code VARCHAR(64) NOT NULL COMMENT '岗位编码',
    post_name VARCHAR(100) NOT NULL COMMENT '岗位名称',
    sort INT NOT NULL DEFAULT 0 COMMENT '排序',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1启用 0停用',
    remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    UNIQUE KEY uk_post_code (post_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='岗位表';

CREATE TABLE sys_user (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '用户ID',
    username VARCHAR(50) NOT NULL COMMENT '登录账号',
    password VARCHAR(100) NOT NULL COMMENT 'BCrypt密码密文',
    nickname VARCHAR(50) NOT NULL COMMENT '姓名',
    dept_id BIGINT DEFAULT NULL COMMENT '所属部门ID',
    phone VARCHAR(20) DEFAULT NULL COMMENT '手机号',
    email VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
    gender TINYINT NOT NULL DEFAULT 0 COMMENT '性别：0未知 1男 2女',
    avatar VARCHAR(255) DEFAULT NULL COMMENT '头像',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1启用 0停用',
    login_ip VARCHAR(64) DEFAULT NULL COMMENT '最后登录IP',
    login_date DATETIME DEFAULT NULL COMMENT '最后登录时间',
    remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    UNIQUE KEY uk_username (username),
    KEY idx_dept (dept_id),
    KEY idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

CREATE TABLE sys_role (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '角色ID',
    role_name VARCHAR(100) NOT NULL COMMENT '角色名称',
    role_key VARCHAR(64) NOT NULL COMMENT '角色标识',
    sort INT NOT NULL DEFAULT 0 COMMENT '排序',
    data_scope TINYINT NOT NULL DEFAULT 5 COMMENT '数据范围：1全部 2自定义 3本部门 4本部门及以下 5本人',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1启用 0停用',
    remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    UNIQUE KEY uk_role_key (role_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='角色表';

CREATE TABLE sys_menu (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '菜单ID',
    parent_id BIGINT NOT NULL DEFAULT 0 COMMENT '父菜单ID',
    menu_name VARCHAR(100) NOT NULL COMMENT '菜单名称',
    menu_type CHAR(1) NOT NULL COMMENT '类型：M目录 C菜单 F按钮',
    path VARCHAR(200) DEFAULT NULL COMMENT '路由地址',
    component VARCHAR(200) DEFAULT NULL COMMENT '组件路径',
    permission VARCHAR(100) DEFAULT NULL COMMENT '权限标识',
    icon VARCHAR(64) DEFAULT NULL COMMENT '图标',
    sort INT NOT NULL DEFAULT 0 COMMENT '排序',
    visible TINYINT NOT NULL DEFAULT 1 COMMENT '是否显示：1显示 0隐藏',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1启用 0停用',
    remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    KEY idx_parent (parent_id),
    KEY idx_permission (permission)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='菜单权限表';

CREATE TABLE sys_user_role (
    user_id BIGINT NOT NULL COMMENT '用户ID',
    role_id BIGINT NOT NULL COMMENT '角色ID',
    PRIMARY KEY (user_id, role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户角色关联表';

CREATE TABLE sys_user_post (
    user_id BIGINT NOT NULL COMMENT '用户ID',
    post_id BIGINT NOT NULL COMMENT '岗位ID',
    PRIMARY KEY (user_id, post_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户岗位关联表';

CREATE TABLE sys_role_menu (
    role_id BIGINT NOT NULL COMMENT '角色ID',
    menu_id BIGINT NOT NULL COMMENT '菜单ID',
    PRIMARY KEY (role_id, menu_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='角色菜单关联表';

CREATE TABLE sys_role_dept (
    role_id BIGINT NOT NULL COMMENT '角色ID',
    dept_id BIGINT NOT NULL COMMENT '部门ID',
    PRIMARY KEY (role_id, dept_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='角色部门关联表';

CREATE TABLE sys_dict_type (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '字典类型ID',
    dict_name VARCHAR(100) NOT NULL COMMENT '字典名称',
    dict_type VARCHAR(100) NOT NULL COMMENT '字典类型',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1启用 0停用',
    remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    UNIQUE KEY uk_dict_type (dict_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='字典类型表';

CREATE TABLE sys_dict_data (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '字典数据ID',
    dict_type VARCHAR(100) NOT NULL COMMENT '字典类型',
    dict_label VARCHAR(100) NOT NULL COMMENT '字典标签',
    dict_value VARCHAR(100) NOT NULL COMMENT '字典值',
    sort INT NOT NULL DEFAULT 0 COMMENT '排序',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1启用 0停用',
    remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    KEY idx_dict_type (dict_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='字典数据表';

CREATE TABLE sys_file (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '文件ID',
    original_name VARCHAR(255) NOT NULL COMMENT '原始文件名',
    storage_name VARCHAR(255) NOT NULL COMMENT '存储文件名',
    bucket_name VARCHAR(100) NOT NULL COMMENT '存储桶',
    object_key VARCHAR(500) NOT NULL COMMENT '对象路径',
    file_url VARCHAR(700) DEFAULT NULL COMMENT '访问地址',
    file_size BIGINT NOT NULL DEFAULT 0 COMMENT '文件大小',
    content_type VARCHAR(100) DEFAULT NULL COMMENT '文件类型',
    upload_user_id BIGINT DEFAULT NULL COMMENT '上传用户ID',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    KEY idx_upload_user (upload_user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文件表';

CREATE TABLE sys_login_log (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '日志ID',
    username VARCHAR(50) DEFAULT NULL COMMENT '登录账号',
    login_ip VARCHAR(64) DEFAULT NULL COMMENT '登录IP',
    login_location VARCHAR(100) DEFAULT NULL COMMENT '登录地点',
    browser VARCHAR(100) DEFAULT NULL COMMENT '浏览器',
    os VARCHAR(100) DEFAULT NULL COMMENT '操作系统',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1成功 0失败',
    msg VARCHAR(255) DEFAULT NULL COMMENT '提示信息',
    login_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '登录时间',
    PRIMARY KEY (id),
    KEY idx_username (username),
    KEY idx_login_time (login_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='登录日志表';

CREATE TABLE sys_oper_log (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '日志ID',
    title VARCHAR(100) DEFAULT NULL COMMENT '模块标题',
    business_type VARCHAR(50) DEFAULT NULL COMMENT '业务类型',
    method VARCHAR(200) DEFAULT NULL COMMENT '方法名称',
    request_method VARCHAR(20) DEFAULT NULL COMMENT '请求方式',
    oper_user_id BIGINT DEFAULT NULL COMMENT '操作人ID',
    oper_name VARCHAR(50) DEFAULT NULL COMMENT '操作人',
    oper_url VARCHAR(255) DEFAULT NULL COMMENT '请求地址',
    oper_ip VARCHAR(64) DEFAULT NULL COMMENT '操作IP',
    oper_param TEXT COMMENT '请求参数',
    json_result TEXT COMMENT '返回参数',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1成功 0失败',
    error_msg VARCHAR(1000) DEFAULT NULL COMMENT '错误消息',
    oper_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
    PRIMARY KEY (id),
    KEY idx_oper_user (oper_user_id),
    KEY idx_oper_time (oper_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='操作日志表';

CREATE TABLE sys_notice (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '通知ID',
    user_id BIGINT NOT NULL COMMENT '接收用户ID',
    notice_type VARCHAR(30) NOT NULL COMMENT '通知类型',
    title VARCHAR(100) NOT NULL COMMENT '标题',
    content VARCHAR(1000) DEFAULT NULL COMMENT '内容',
    read_flag TINYINT NOT NULL DEFAULT 0 COMMENT '是否已读：0未读 1已读',
    read_time DATETIME DEFAULT NULL COMMENT '阅读时间',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (id),
    KEY idx_user_read (user_id, read_flag)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='站内通知表';

CREATE TABLE sys_app_module (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '应用模块ID',
    app_code VARCHAR(64) NOT NULL COMMENT '业务编码',
    app_name VARCHAR(100) NOT NULL COMMENT '业务名称',
    subtitle VARCHAR(200) DEFAULT NULL COMMENT '副标题',
    icon VARCHAR(64) DEFAULT NULL COMMENT '图标键',
    theme_color VARCHAR(20) DEFAULT NULL COMMENT '主题色',
    home_route VARCHAR(200) NOT NULL COMMENT '前端入口路由',
    entry_permission VARCHAR(100) DEFAULT NULL COMMENT '入口权限',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1启用 0停用',
    sort INT NOT NULL DEFAULT 0 COMMENT '排序',
    remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    UNIQUE KEY uk_app_code (app_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='业务应用模块表';

CREATE TABLE wf_process_def (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '流程定义ID',
    def_code VARCHAR(64) NOT NULL COMMENT '流程编码',
    def_name VARCHAR(100) NOT NULL COMMENT '流程名称',
    biz_type VARCHAR(64) NOT NULL COMMENT '业务类型',
    version INT NOT NULL DEFAULT 1 COMMENT '版本号',
    form_schema TEXT COMMENT '表单结构定义，MySQL 5.7 以文本存储',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1启用 0停用',
    remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    UNIQUE KEY uk_code_version (def_code, version),
    KEY idx_biz_type (biz_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='流程定义表';

CREATE TABLE wf_process_node (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '流程节点ID',
    def_id BIGINT NOT NULL COMMENT '流程定义ID',
    node_code VARCHAR(64) NOT NULL COMMENT '节点编码',
    node_name VARCHAR(100) NOT NULL COMMENT '节点名称',
    node_type VARCHAR(20) NOT NULL COMMENT '节点类型：start/approval/cc/end',
    sort INT NOT NULL DEFAULT 0 COMMENT '排序',
    assignee_type VARCHAR(30) DEFAULT NULL COMMENT '审批人来源',
    assignee_value VARCHAR(255) DEFAULT NULL COMMENT '审批人取值',
    approve_mode VARCHAR(20) DEFAULT NULL COMMENT '审批策略：any/all/sequential',
    reject_mode VARCHAR(20) DEFAULT NULL COMMENT '驳回策略：to_start/to_prev/end',
    allow_transfer TINYINT NOT NULL DEFAULT 0 COMMENT '是否允许转交',
    allow_cc TINYINT NOT NULL DEFAULT 0 COMMENT '是否允许抄送',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    KEY idx_def (def_id),
    KEY idx_def_sort (def_id, sort)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='流程节点表';

CREATE TABLE wf_process_instance (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '流程实例ID',
    def_id BIGINT NOT NULL COMMENT '流程定义ID',
    def_code VARCHAR(64) NOT NULL COMMENT '流程编码',
    biz_type VARCHAR(64) NOT NULL COMMENT '业务类型',
    biz_id BIGINT NOT NULL COMMENT '业务单据ID',
    title VARCHAR(200) NOT NULL COMMENT '实例标题',
    initiator_id BIGINT NOT NULL COMMENT '发起人ID',
    initiator_dept_id BIGINT DEFAULT NULL COMMENT '发起人部门ID',
    current_node_id BIGINT DEFAULT NULL COMMENT '当前节点ID',
    current_node_code VARCHAR(64) DEFAULT NULL COMMENT '当前节点编码',
    instance_status VARCHAR(20) NOT NULL DEFAULT 'running' COMMENT '实例状态',
    start_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发起时间',
    end_time DATETIME DEFAULT NULL COMMENT '结束时间',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    KEY idx_biz (biz_type, biz_id),
    KEY idx_initiator (initiator_id),
    KEY idx_status (instance_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='流程实例表';

CREATE TABLE wf_task (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '任务ID',
    instance_id BIGINT NOT NULL COMMENT '流程实例ID',
    node_id BIGINT NOT NULL COMMENT '节点ID',
    node_code VARCHAR(64) NOT NULL COMMENT '节点编码',
    node_name VARCHAR(100) NOT NULL COMMENT '节点名称',
    assignee_id BIGINT NOT NULL COMMENT '处理人ID',
    assignee_name VARCHAR(50) NOT NULL COMMENT '处理人姓名',
    task_status VARCHAR(20) NOT NULL DEFAULT 'pending' COMMENT '任务状态',
    sort INT NOT NULL DEFAULT 0 COMMENT '顺序',
    arrive_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '到达时间',
    finish_time DATETIME DEFAULT NULL COMMENT '完成时间',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    KEY idx_instance (instance_id),
    KEY idx_assignee_status (assignee_id, task_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='流程任务表';

CREATE TABLE wf_task_record (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '流转记录ID',
    instance_id BIGINT NOT NULL COMMENT '流程实例ID',
    task_id BIGINT DEFAULT NULL COMMENT '任务ID',
    node_code VARCHAR(64) DEFAULT NULL COMMENT '节点编码',
    node_name VARCHAR(100) DEFAULT NULL COMMENT '节点名称',
    operator_id BIGINT DEFAULT NULL COMMENT '操作人ID',
    operator_name VARCHAR(50) DEFAULT NULL COMMENT '操作人姓名',
    action VARCHAR(20) NOT NULL COMMENT '动作',
    comment VARCHAR(500) DEFAULT NULL COMMENT '审批意见',
    attachment_ids VARCHAR(500) DEFAULT NULL COMMENT '附件ID列表',
    oper_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
    PRIMARY KEY (id),
    KEY idx_instance (instance_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='流程流转记录表';

CREATE TABLE wf_cc (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '抄送ID',
    instance_id BIGINT NOT NULL COMMENT '流程实例ID',
    node_code VARCHAR(64) DEFAULT NULL COMMENT '节点编码',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    user_name VARCHAR(50) NOT NULL COMMENT '用户姓名',
    read_flag TINYINT NOT NULL DEFAULT 0 COMMENT '是否已读：0未读 1已读',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (id),
    KEY idx_user_read (user_id, read_flag),
    KEY idx_instance (instance_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='流程抄送表';

CREATE TABLE rv_enterprise (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '企业ID',
    enterprise_name VARCHAR(200) NOT NULL COMMENT '企业名称',
    credit_code VARCHAR(64) DEFAULT NULL COMMENT '统一社会信用代码',
    legal_person VARCHAR(50) DEFAULT NULL COMMENT '法定代表人',
    contact_name VARCHAR(50) DEFAULT NULL COMMENT '联系人',
    contact_phone VARCHAR(20) DEFAULT NULL COMMENT '联系电话',
    address VARCHAR(255) DEFAULT NULL COMMENT '地址',
    industry VARCHAR(100) DEFAULT NULL COMMENT '所属行业',
    credit_rating VARCHAR(20) DEFAULT NULL COMMENT '信用评级',
    remark VARCHAR(255) DEFAULT NULL COMMENT '备注',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    KEY idx_name (enterprise_name),
    KEY idx_credit (credit_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='受评企业表';

CREATE TABLE rv_review (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '评审单ID',
    review_no VARCHAR(40) NOT NULL COMMENT '评审编号',
    enterprise_id BIGINT NOT NULL COMMENT '受评企业ID',
    enterprise_name VARCHAR(200) NOT NULL COMMENT '企业名称',
    review_type VARCHAR(64) DEFAULT NULL COMMENT '评审类型',
    project_name VARCHAR(200) NOT NULL COMMENT '评审项目名称',
    amount DECIMAL(14,2) NOT NULL DEFAULT 0.00 COMMENT '预算/费用金额',
    reason VARCHAR(1000) DEFAULT NULL COMMENT '申请说明',
    auditor_id BIGINT DEFAULT NULL COMMENT '审核人ID',
    auditor_name VARCHAR(50) DEFAULT NULL COMMENT '审核人姓名',
    instance_id BIGINT DEFAULT NULL COMMENT '流程实例ID',
    review_status VARCHAR(20) NOT NULL DEFAULT 'draft' COMMENT '评审状态',
    current_node_name VARCHAR(100) DEFAULT NULL COMMENT '当前节点名称',
    applicant_id BIGINT NOT NULL COMMENT '提交人ID',
    applicant_name VARCHAR(50) NOT NULL COMMENT '提交人姓名',
    dept_id BIGINT DEFAULT NULL COMMENT '提交部门ID',
    dept_name VARCHAR(50) DEFAULT NULL COMMENT '提交部门名称',
    submit_time DATETIME DEFAULT NULL COMMENT '提交时间',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    UNIQUE KEY uk_no (review_no),
    KEY idx_enterprise (enterprise_id),
    KEY idx_instance (instance_id),
    KEY idx_status (review_status),
    KEY idx_applicant (applicant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评审单表';

CREATE TABLE rv_review_assignee (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '评审人关联ID',
    review_id BIGINT NOT NULL COMMENT '评审单ID',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    user_name VARCHAR(50) NOT NULL COMMENT '用户姓名',
    assignee_role VARCHAR(30) NOT NULL COMMENT '角色：reviewer评审人 auditor审核人',
    review_result VARCHAR(20) NOT NULL DEFAULT 'pending' COMMENT '评审结果',
    review_comment VARCHAR(500) DEFAULT NULL COMMENT '评审意见',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    KEY idx_review (review_id),
    KEY idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评审人关联表';

CREATE TABLE rv_review_attachment (
    id BIGINT NOT NULL AUTO_INCREMENT COMMENT '评审材料ID',
    review_id BIGINT NOT NULL COMMENT '评审单ID',
    file_id BIGINT NOT NULL COMMENT '文件ID',
    file_name VARCHAR(255) NOT NULL COMMENT '文件名',
    file_url VARCHAR(700) DEFAULT NULL COMMENT '文件URL',
    material_type VARCHAR(40) NOT NULL COMMENT '材料类型',
    step_no TINYINT NOT NULL COMMENT '来源步骤',
    create_by BIGINT DEFAULT NULL COMMENT '创建人',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_by BIGINT DEFAULT NULL COMMENT '更新人',
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    del_flag TINYINT NOT NULL DEFAULT 0 COMMENT '删除标记：0正常 1删除',
    PRIMARY KEY (id),
    KEY idx_review (review_id),
    KEY idx_type (material_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评审材料表';

INSERT INTO sys_dept (id, parent_id, ancestors, dept_name, dept_code, sort, status, create_by)
VALUES
    (1, 0, '0', '天津安凯安全卫生评价检测中心', 'ANKAI_CENTER', 1, 1, 1),
    (2, 1, '0,1', '运营管理部', 'OPERATIONS', 1, 1, 1),
    (3, 1, '0,1', '评审部', 'REVIEW_DEPT', 2, 1, 1),
    (4, 1, '0,1', '综合部', 'GENERAL_DEPT', 3, 1, 1);

INSERT INTO sys_post (id, post_code, post_name, sort, status, remark, create_by)
VALUES
    (1, 'CENTER_MANAGER', '中心管理员', 1, 1, '负责平台和评审流程管理', 1),
    (2, 'REVIEW_EXPERT', '评审专家', 2, 1, '参与专家评审会签', 1),
    (3, 'REPORT_AUDIT', '报告核验岗', 3, 1, '负责报告核验节点', 1),
    (4, 'AUDITOR', '整改审核人', 4, 1, '负责复查整改审核', 1);

INSERT INTO sys_user (id, username, password, nickname, dept_id, phone, gender, status, remark, create_by)
VALUES
    (1, 'admin', '$2b$10$dZbooO1BP3jHuQVQnkv8e.E85hGisXnXKXb8jOObFG3jnuXjvvmWy', '系统管理员', 1, NULL, 0, 1, '默认密码：admin123321，首次上线后请立即修改', 1),
    (11, 'zhangjianshe', '$2b$10$sLXe7RzETa7gawR9SC2H2usVXk9BZo3d/fNB6EOWg5DYrNHv/tHpq', '张建设', 3, NULL, 1, 1, '评审专家', 1),
    (12, 'linxiaoyue', '$2b$10$sLXe7RzETa7gawR9SC2H2usVXk9BZo3d/fNB6EOWg5DYrNHv/tHpq', '林晓月', 3, NULL, 2, 1, '评审专家', 1),
    (13, 'zhouwenbo', '$2b$10$sLXe7RzETa7gawR9SC2H2usVXk9BZo3d/fNB6EOWg5DYrNHv/tHpq', '周文博', 3, NULL, 1, 1, '报告核验与审核人', 1);

INSERT INTO sys_role (id, role_name, role_key, sort, data_scope, status, remark, create_by)
VALUES
    (1, '系统管理员', 'admin', 1, 1, 1, '拥有全部权限', 1),
    (2, '中心管理员', 'center_manager', 2, 1, 1, '管理评审全流程', 1),
    (3, '评审专家', 'reviewer', 3, 5, 1, '处理分配给自己的评审任务', 1),
    (4, '审核人', 'auditor', 4, 5, 1, '处理整改审核任务', 1);

INSERT INTO sys_user_role (user_id, role_id)
VALUES (1, 1), (11, 3), (12, 3), (13, 3), (13, 4);

INSERT INTO sys_user_post (user_id, post_id)
VALUES (1, 1), (11, 2), (12, 2), (13, 2), (13, 3), (13, 4);

INSERT INTO sys_menu (id, parent_id, menu_name, menu_type, path, component, permission, icon, sort, visible, status, remark, create_by)
VALUES
    (100, 0, '平台管理', 'M', '/system', NULL, NULL, 'settings', 1, 1, 1, NULL, 1),
    (110, 100, '用户管理', 'C', '/system/users', 'system/users/index', 'system:user:list', 'user', 1, 1, 1, NULL, 1),
    (111, 110, '用户新增', 'F', NULL, NULL, 'system:user:add', NULL, 1, 1, 1, NULL, 1),
    (112, 110, '用户编辑', 'F', NULL, NULL, 'system:user:edit', NULL, 2, 1, 1, NULL, 1),
    (113, 110, '用户删除', 'F', NULL, NULL, 'system:user:remove', NULL, 3, 1, 1, NULL, 1),
    (200, 0, '审批中心', 'M', '/workflow', NULL, NULL, 'workflow', 2, 1, 1, NULL, 1),
    (210, 200, '我的待办', 'C', '/workflow/todo', 'workflow/todo/index', 'workflow:task:todo', 'todo', 1, 1, 1, NULL, 1),
    (211, 210, '审批同意', 'F', NULL, NULL, 'workflow:task:approve', NULL, 1, 1, 1, NULL, 1),
    (212, 210, '审批驳回', 'F', NULL, NULL, 'workflow:task:reject', NULL, 2, 1, 1, NULL, 1),
    (300, 0, '评审管理', 'M', '/review', NULL, NULL, 'shield', 3, 1, 1, NULL, 1),
    (310, 300, '企业标准化评审', 'C', '/apps/enterprise-review', 'review/index', 'review:review:list', 'shield', 1, 1, 1, NULL, 1),
    (311, 310, '发起评审', 'F', NULL, NULL, 'review:review:add', NULL, 1, 1, 1, NULL, 1),
    (312, 310, '提交评审', 'F', NULL, NULL, 'review:review:submit', NULL, 2, 1, 1, NULL, 1),
    (313, 310, '评审处理', 'F', NULL, NULL, 'review:review:approve', NULL, 3, 1, 1, NULL, 1);

INSERT INTO sys_role_menu (role_id, menu_id)
SELECT 1, id FROM sys_menu;

INSERT INTO sys_role_menu (role_id, menu_id)
SELECT 2, id FROM sys_menu WHERE id >= 200;

INSERT INTO sys_role_menu (role_id, menu_id)
SELECT 3, id FROM sys_menu WHERE id IN (200, 210, 211, 212, 300, 310, 313);

INSERT INTO sys_role_menu (role_id, menu_id)
SELECT 4, id FROM sys_menu WHERE id IN (200, 210, 211, 212, 300, 310, 313);

INSERT INTO sys_dict_type (id, dict_name, dict_type, status, remark, create_by)
VALUES
    (1, '评审类型', 'review_type', 1, '企业评审业务类型', 1),
    (2, '评审状态', 'review_status', 1, '评审单状态', 1),
    (3, '材料类型', 'review_material_type', 1, '评审材料类型', 1);

INSERT INTO sys_dict_data (dict_type, dict_label, dict_value, sort, status, remark, create_by)
VALUES
    ('review_type', '供应商准入评审', 'supplier_access', 1, 1, NULL, 1),
    ('review_type', '安全评价', 'safety_evaluation', 2, 1, NULL, 1),
    ('review_type', '职业卫生评价', 'occupational_health', 3, 1, NULL, 1),
    ('review_status', '草稿', 'draft', 1, 1, NULL, 1),
    ('review_status', '处理中', 'processing', 2, 1, NULL, 1),
    ('review_status', '已通过', 'approved', 3, 1, NULL, 1),
    ('review_status', '已驳回', 'rejected', 4, 1, NULL, 1),
    ('review_status', '已撤回', 'canceled', 5, 1, NULL, 1),
    ('review_material_type', '评审方案', 'plan', 1, 1, NULL, 1),
    ('review_material_type', '评审报告', 'report', 2, 1, NULL, 1),
    ('review_material_type', '复查资料', 'recheck', 3, 1, NULL, 1),
    ('review_material_type', '企业整改报告', 'rectify', 4, 1, NULL, 1);

INSERT INTO sys_app_module (id, app_code, app_name, subtitle, icon, theme_color, home_route, entry_permission, status, sort, remark, create_by)
VALUES (1, 'ENTERPRISE_REVIEW', '企业标准化评审', '安全卫生评价评审全流程', 'shield', '#0052cc', '/apps/enterprise-review', 'review:review:list', 1, 1, '工作台门户首个业务模块', 1);

INSERT INTO wf_process_def (id, def_code, def_name, biz_type, version, form_schema, status, remark, create_by)
VALUES (1, 'ENTERPRISE_REVIEW', '企业评审流程', 'ENTERPRISE_REVIEW', 1, NULL, 1, '企业标准化评审首版流程', 1);

INSERT INTO wf_process_node (id, def_id, node_code, node_name, node_type, sort, assignee_type, assignee_value, approve_mode, reject_mode, allow_transfer, allow_cc, create_by)
VALUES
    (1, 1, 'submit', '发起申请', 'start', 1, 'initiator', NULL, NULL, NULL, 0, 0, 1),
    (2, 1, 'review', '专家评审', 'approval', 2, 'initiator_pick', 'reviewers', 'all', 'to_start', 1, 1, 1),
    (3, 1, 'report', '报告核验', 'approval', 3, 'post', 'REPORT_AUDIT', 'any', 'to_prev', 1, 1, 1),
    (4, 1, 'recheck', '复查整改审核', 'approval', 4, 'initiator_pick', 'auditor', 'any', 'to_prev', 1, 1, 1),
    (5, 1, 'end', '流程结束', 'end', 5, NULL, NULL, NULL, NULL, 0, 0, 1);
