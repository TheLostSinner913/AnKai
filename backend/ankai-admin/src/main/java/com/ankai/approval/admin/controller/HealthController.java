package com.ankai.approval.admin.controller;

import com.ankai.approval.common.core.Result;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/health")
public class HealthController {

    private static final Logger log = LoggerFactory.getLogger(HealthController.class);

    @GetMapping
    public Result<Map<String, String>> health() {
        log.info("健康检查接口访问成功");
        return Result.ok(Map.of("status", "UP", "service", "ankai-approval-backend"));
    }
}
