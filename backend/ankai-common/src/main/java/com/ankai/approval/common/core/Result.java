package com.ankai.approval.common.core;

import java.time.Instant;

public record Result<T>(int code, String msg, T data, long timestamp) {

    public static <T> Result<T> ok(T data) {
        return new Result<>(200, "操作成功", data, Instant.now().toEpochMilli());
    }

    public static Result<Void> ok() {
        return ok(null);
    }

    public static Result<Void> fail(int code, String msg) {
        return new Result<>(code, msg, null, Instant.now().toEpochMilli());
    }
}
