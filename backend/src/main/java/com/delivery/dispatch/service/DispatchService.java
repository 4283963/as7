package com.delivery.dispatch.service;

import com.delivery.dispatch.dto.DispatchRequest;
import com.delivery.dispatch.model.DispatchResult;
import com.delivery.dispatch.model.Order;
import com.delivery.dispatch.model.Rider;
import com.delivery.dispatch.util.GeoUtils;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import javax.annotation.PostConstruct;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Slf4j
@Service
public class DispatchService {
    private final Map<String, Rider> riderMap = new ConcurrentHashMap<>();
    private final Map<String, Order> orderMap = new ConcurrentHashMap<>();
    private static final double MAX_SEARCH_RADIUS_KM = 5.0;
    private static final int MAX_CANDIDATE_COUNT = 5;

    @PostConstruct
    public void initMockData() {
        initMockRiders();
        initMockOrders();
        log.info("Mock数据初始化完成，骑手数量: {}", riderMap.size());
    }

    private void initMockRiders() {
        String[] riderNames = {"张三", "李四", "王五", "赵六", "钱七", "孙八", "周九", "吴十", "郑十一", "王十二"};
        double baseLat = 39.9042;
        double baseLng = 116.4074;

        for (int i = 0; i < riderNames.length; i++) {
            Rider rider = new Rider();
            rider.setRiderId("R" + String.format("%03d", i + 1));
            rider.setRiderName(riderNames[i]);
            rider.setLatitude(baseLat + (Math.random() - 0.5) * 0.05);
            rider.setLongitude(baseLng + (Math.random() - 0.5) * 0.05);
            rider.setCurrentOrders(0);
            rider.setMaxOrders(5);
            rider.setAvgSpeed(25.0);
            rider.setOnline(true);
            rider.setLastUpdateTime(System.currentTimeMillis());
            riderMap.put(rider.getRiderId(), rider);
        }
    }

    private void initMockOrders() {
        double baseLat = 39.9042;
        double baseLng = 116.4074;

        for (int i = 1; i <= 8; i++) {
            Order order = new Order();
            order.setOrderId("O" + String.format("%03d", i));
            order.setCustomerName("顾客" + i);
            order.setPickupLat(baseLat + (Math.random() - 0.5) * 0.04);
            order.setPickupLng(baseLng + (Math.random() - 0.5) * 0.04);
            order.setDeliveryLat(baseLat + (Math.random() - 0.5) * 0.04);
            order.setDeliveryLng(baseLng + (Math.random() - 0.5) * 0.04);
            order.setStatus("DELIVERING");
            order.setCreateTime(System.currentTimeMillis());
            order.setExpectedDeliveryTime(System.currentTimeMillis() + 1800000);

            List<Rider> riders = new ArrayList<>(riderMap.values());
            if (!riders.isEmpty()) {
                Rider matchedRider = riders.get(i % riders.size());
                order.setRiderId(matchedRider.getRiderId());
                matchedRider.getOrders().add(order);
                matchedRider.setCurrentOrders(matchedRider.getCurrentOrders() + 1);
            }
            orderMap.put(order.getOrderId(), order);
        }
    }

    @Scheduled(fixedDelay = 2000)
    public void simulateRiderMovement() {
        for (Rider rider : riderMap.values()) {
            if (rider.isOnline() && !rider.getOrders().isEmpty()) {
                Order currentOrder = rider.getOrders().get(0);
                double targetLat = currentOrder.getDeliveryLat();
                double targetLng = currentOrder.getDeliveryLng();

                double moveStep = 0.0001;
                double latDiff = targetLat - rider.getLatitude();
                double lngDiff = targetLng - rider.getLongitude();
                double distance = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);

                if (distance > moveStep) {
                    rider.setLatitude(rider.getLatitude() + (latDiff / distance) * moveStep);
                    rider.setLongitude(rider.getLongitude() + (lngDiff / distance) * moveStep);
                } else {
                    rider.getOrders().remove(0);
                    rider.setCurrentOrders(rider.getCurrentOrders() - 1);
                }
                rider.setLastUpdateTime(System.currentTimeMillis());
            }
        }
    }

    public DispatchResult matchRider(DispatchRequest request) {
        DispatchResult result = new DispatchResult();
        result.setOrderId(request.getOrderId());

        List<Rider> candidates = findCandidateRiders(request.getPickupLat(), request.getPickupLng());

        if (candidates.isEmpty()) {
            result.setSuccess(false);
            result.setMessage("附近没有可用骑手");
            return result;
        }

        Rider bestRider = selectBestRider(candidates, request);

        Order order = createOrder(request, bestRider);
        bestRider.getOrders().add(order);
        bestRider.setCurrentOrders(bestRider.getCurrentOrders() + 1);

        double distance = GeoUtils.calculateDistance(
            bestRider.getLatitude(), bestRider.getLongitude(),
            request.getPickupLat(), request.getPickupLng()
        );

        result.setMatchedRiderId(bestRider.getRiderId());
        result.setMatchedRiderName(bestRider.getRiderName());
        result.setDistance(distance);
        result.setEstimatedTime(GeoUtils.estimateTime(distance, bestRider.getAvgSpeed()));
        result.setCandidateRiders(candidates);
        result.setSuccess(true);
        result.setMessage("派单成功");

        return result;
    }

    private List<Rider> findCandidateRiders(double lat, double lng) {
        return riderMap.values().stream()
            .filter(Rider::isOnline)
            .filter(r -> r.getCurrentOrders() < r.getMaxOrders())
            .map(rider -> {
                double distance = GeoUtils.calculateDistance(
                    rider.getLatitude(), rider.getLongitude(), lat, lng
                );
                return new AbstractMap.SimpleEntry<>(rider, distance);
            })
            .filter(entry -> entry.getValue() <= MAX_SEARCH_RADIUS_KM)
            .sorted(Comparator.comparingDouble(AbstractMap.SimpleEntry::getValue))
            .limit(MAX_CANDIDATE_COUNT)
            .map(AbstractMap.SimpleEntry::getKey)
            .collect(Collectors.toList());
    }

    private Rider selectBestRider(List<Rider> candidates, DispatchRequest request) {
        return candidates.stream()
            .min(Comparator.comparingDouble(rider -> {
                double distance = GeoUtils.calculateDistance(
                    rider.getLatitude(), rider.getLongitude(),
                    request.getPickupLat(), request.getPickupLng()
                );
                double loadFactor = rider.getCurrentOrders() / (double) rider.getMaxOrders();
                return distance * (1 + loadFactor * 0.5);
            }))
            .orElse(null);
    }

    private Order createOrder(DispatchRequest request, Rider rider) {
        Order order = new Order();
        order.setOrderId(request.getOrderId());
        order.setCustomerName(request.getCustomerName());
        order.setAddress(request.getAddress());
        order.setPickupLat(request.getPickupLat());
        order.setPickupLng(request.getPickupLng());
        order.setDeliveryLat(request.getDeliveryLat());
        order.setDeliveryLng(request.getDeliveryLng());
        order.setStatus("PENDING");
        order.setRiderId(rider.getRiderId());
        order.setCreateTime(System.currentTimeMillis());
        order.setExpectedDeliveryTime(System.currentTimeMillis() + 1800000);
        orderMap.put(order.getOrderId(), order);
        return order;
    }

    public List<Rider> getAllRiders() {
        return new ArrayList<>(riderMap.values());
    }

    public Rider getRiderById(String riderId) {
        return riderMap.get(riderId);
    }

    public List<Order> getAllOrders() {
        return new ArrayList<>(orderMap.values());
    }
}
