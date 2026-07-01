package com.projectmanager.dto;

import com.projectmanager.entity.Notification;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class NotificationDto {
    private Long id;
    private String title;
    private String message;
    private Notification.NotificationType type;
    private Boolean isRead;
    private Long taskId;
    private Long projectId;
    private LocalDateTime createdAt;
}