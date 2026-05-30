package com.delivery.dispatch.model;

import lombok.Data;

@Data
public class Order {
    private String orderId;
    private String customerName;
    private String address;
    private double pickupLat;
    private double pickupLng;
    private double deliveryLat;
    private double deliveryLng;
    private String status;
    private String riderId;
    private long createTime;
    private long expectedDeliveryTime;
}
