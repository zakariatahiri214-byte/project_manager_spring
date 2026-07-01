package com.projectmanager.controller;

import com.projectmanager.dto.*;
import com.projectmanager.repository.UserRepository;
import com.projectmanager.service.impl.MessageService;
import com.projectmanager.service.impl.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class CommunicationController {

    private final MessageService messageService;
    private final NotificationService notificationService;
    private final UserRepository userRepository;

    private Long getCurrentUserId(UserDetails userDetails) {
        return userRepository.findByEmail(userDetails.getUsername()).orElseThrow().getId();
    }

    // Messages
    @GetMapping("/api/projects/{projectId}/messages")
    public ResponseEntity<List<MessageDto>> getMessages(@PathVariable Long projectId,
                                                        @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(messageService.getProjectMessages(projectId, getCurrentUserId(userDetails)));
    }

    @PostMapping("/api/projects/{projectId}/messages")
    public ResponseEntity<MessageDto> sendMessage(@PathVariable Long projectId,
                                                  @RequestBody MessageDto.CreateRequest request,
                                                  @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(messageService.sendMessage(projectId, request, getCurrentUserId(userDetails)));
    }

    // Notifications
    @GetMapping("/api/notifications")
    public ResponseEntity<List<NotificationDto>> getNotifications(@AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(notificationService.getUserNotifications(getCurrentUserId(userDetails)));
    }

    @GetMapping("/api/notifications/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(@AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(Map.of("count", notificationService.getUnreadCount(getCurrentUserId(userDetails))));
    }

    @PatchMapping("/api/notifications/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        notificationService.markAsRead(id, getCurrentUserId(userDetails));
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/api/notifications/read-all")
    public ResponseEntity<Void> markAllAsRead(@AuthenticationPrincipal UserDetails userDetails) {
        notificationService.markAllAsRead(getCurrentUserId(userDetails));
        return ResponseEntity.ok().build();
    }
}