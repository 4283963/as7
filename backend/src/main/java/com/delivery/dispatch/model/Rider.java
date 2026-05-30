package com.delivery.dispatch.model;

import lombok.Data;
import java.util.ArrayList;
import java.util.List;

@Data
public class Rider {
    private String riderId;
    private String riderName;
    private double latitude;
    private double longitude;
    private int currentOrders;
    private int maxOrders;
    private double avgSpeed;
    private List<Order> orders = new ArrayList<>();
    private boolean online;
    private long lastUpdateTime;
}
