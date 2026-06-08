package com.ankai.approval.admin;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "com.ankai.approval")
public class AnkaiApplication {

    private static final Logger log = LoggerFactory.getLogger(AnkaiApplication.class);

    public static void main(String[] args) {
        SpringApplication.run(AnkaiApplication.class, args);
        log.info("安凯审批平台后端启动完成");
    }
}
