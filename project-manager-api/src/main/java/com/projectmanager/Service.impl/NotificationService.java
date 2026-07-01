package com.projectmanager.service.impl;

import com.projectmanager.dto.NotificationDto;
import com.projectmanager.entity.Notification;
import com.projectmanager.entity.Task;
import com.projectmanager.exception.ResourceNotFoundException;
import com.projectmanager.repository.NotificationRepository;
import com.projectmanager.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final TaskRepository taskRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public List<NotificationDto> getUserNotifications(Long userId) {
        return notificationRepository.findByRecipientIdOrderByCreatedAtDesc(userId)
                .stream().map(this::mapToDto).collect(Collectors.toList());
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository.countByRecipientIdAndIsReadFalse(userId);
    }

    public void markAsRead(Long notificationId, Long userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    public void markAllAsRead(Long userId) {
        List<Notification> notifications = notificationRepository.findByRecipientIdAndIsReadFalse(userId);
        notifications.forEach(n -> n.setIsRead(true));
        notificationRepository.saveAll(notifications);
    }

    // Every day at 8:00 AM check for due tasks
    @Scheduled(cron = "0 0 8 * * *")
    public void sendDueDateReminders() {
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        List<Task> dueTasks = taskRepository.findByDueDateBeforeAndStatusNot(tomorrow, Task.TaskStatus.DONE);
        for (Task task : dueTasks) {
            if (task.getAssignee() != null) {
                Notification notification = Notification.builder()
                        .title("Task Due Soon")
                        .message("Task '" + task.getTitle() + "' is due tomorrow!")
                        .type(Notification.NotificationType.TASK_DUE)
                        .recipient(task.getAssignee())
                        .task(task)
                        .project(task.getProject())
                        .build();
                notificationRepository.save(notification);
                messagingTemplate.convertAndSendToUser(
                        task.getAssignee().getEmail(),
                        "/queue/notifications",
                        mapToDto(notification)
                );
            }
        }
    }

    private NotificationDto mapToDto(Notification n) {
        NotificationDto dto = new NotificationDto();
        dto.setId(n.getId());
        dto.setTitle(n.getTitle());
        dto.setMessage(n.getMessage());
        dto.setType(n.getType());
        dto.setIsRead(n.getIsRead());
        if (n.getTask() != null) dto.setTaskId(n.getTask().getId());
        if (n.getProject() != null) dto.setProjectId(n.getProject().getId());
        dto.setCreatedAt(n.getCreatedAt());
        return dto;
    }
}