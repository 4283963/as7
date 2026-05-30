package com.delivery.dispatch.model;

import lombok.Data;
import java.util.List;

@Data
public class DispatchResult {
    private String orderId;
    private String matchedRiderId;
    private String matchedRiderName;
    private double distance;
    private double estimatedTime;
    private List<Rider> candidateRiders;
    private boolean success;
    private String message;
}
