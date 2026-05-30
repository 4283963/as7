package com.delivery.dispatch.dto;

import lombok.Data;
import javax.validation.constraints.NotNull;

@Data
public class DispatchRequest {
    @NotNull(message = "订单ID不能为空")
    private String orderId;

    @NotNull(message = "取货纬度不能为空")
    private Double pickupLat;

    @NotNull(message = "取货经度不能为空")
    private Double pickupLng;

    @NotNull(message = "送货纬度不能为空")
    private Double deliveryLat;

    @NotNull(message = "送货经度不能为空")
    private Double deliveryLng;

    private String address;
    private String customerName;
}
