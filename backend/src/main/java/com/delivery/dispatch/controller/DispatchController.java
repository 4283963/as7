package com.delivery.dispatch.controller;

import com.delivery.dispatch.dto.ApiResponse;
import com.delivery.dispatch.dto.DispatchRequest;
import com.delivery.dispatch.model.DispatchResult;
import com.delivery.dispatch.model.Order;
import com.delivery.dispatch.model.Rider;
import com.delivery.dispatch.service.DispatchService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import javax.annotation.Resource;
import javax.validation.Valid;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/dispatch")
@Validated
public class DispatchController {
    @Resource
    private DispatchService dispatchService;

    @PostMapping("/match")
    public ApiResponse<DispatchResult> matchRider(@Valid @RequestBody DispatchRequest request) {
        log.info("收到派单请求: {}", request);
        DispatchResult result = dispatchService.matchRider(request);
        return ApiResponse.success(result);
    }

    @GetMapping("/riders")
    public ApiResponse<List<Rider>> getAllRiders() {
        return ApiResponse.success(dispatchService.getAllRiders());
    }

    @GetMapping("/riders/{riderId}")
    public ApiResponse<Rider> getRiderById(@PathVariable String riderId) {
        Rider rider = dispatchService.getRiderById(riderId);
        if (rider == null) {
            return ApiResponse.error(404, "骑手不存在");
        }
        return ApiResponse.success(rider);
    }

    @GetMapping("/orders")
    public ApiResponse<List<Order>> getAllOrders() {
        return ApiResponse.success(dispatchService.getAllOrders());
    }
}
