package com.projectmanager.service.impl;

import com.projectmanager.dto.*;
import com.projectmanager.entity.*;
import com.projectmanager.exception.ForbiddenException;
import com.projectmanager.exception.ResourceNotFoundException;
import com.projectmanager.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class TaskService {

    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final ProjectMemberRepository memberRepository;
    private final CommentRepository commentRepository;
    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public List<TaskDto> getProjectTasks(Long projectId, Long userId) {
        checkAccess(projectId, userId);
        return taskRepository.findByProjectId(projectId)
                .stream().map(this::mapToDto).collect(Collectors.toList());
    }

    public TaskDto getTask(Long taskId, Long userId) {
        Task task = findTask(taskId);
        checkAccess(task.getProject().getId(), userId);
        return mapToDto(task);
    }

    public TaskDto createTask(TaskDto.CreateRequest request, Long userId) {
        checkAccess(request.getProjectId(), userId);
        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
        User creator = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Task task = Task.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .priority(request.getPriority())
                .dueDate(request.getDueDate())
                .project(project)
                .createdBy(creator)
                .build();

        if (request.getAssigneeId() != null) {
            User assignee = userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Assignee not found"));
            task.setAssignee(assignee);
        }

        task = taskRepository.save(task);

        // Notify assignee
        if (task.getAssignee() != null && !task.getAssignee().getId().equals(userId)) {
            createNotification(task.getAssignee(), task, project,
                    "Task Assigned", "You've been assigned to: " + task.getTitle(),
                    Notification.NotificationType.TASK_ASSIGNED);
        }

        return mapToDto(task);
    }

    public TaskDto updateTask(Long taskId, TaskDto.UpdateRequest request, Long userId) {
        Task task = findTask(taskId);
        checkAccess(task.getProject().getId(), userId);

        if (request.getTitle() != null) task.setTitle(request.getTitle());
        if (request.getDescription() != null) task.setDescription(request.getDescription());
        if (request.getStatus() != null) task.setStatus(request.getStatus());
        if (request.getPriority() != null) task.setPriority(request.getPriority());
        if (request.getDueDate() != null) task.setDueDate(request.getDueDate());

        if (request.getAssigneeId() != null) {
            User assignee = userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Assignee not found"));
            boolean isNewAssignee = task.getAssignee() == null || !task.getAssignee().getId().equals(request.getAssigneeId());
            task.setAssignee(assignee);
            if (isNewAssignee && !assignee.getId().equals(userId)) {
                createNotification(assignee, task, task.getProject(),
                        "Task Assigned", "You've been assigned to: " + task.getTitle(),
                        Notification.NotificationType.TASK_ASSIGNED);
            }
        }

        task = taskRepository.save(task);
        // Broadcast task update via WebSocket
        messagingTemplate.convertAndSend("/topic/project/" + task.getProject().getId() + "/tasks", mapToDto(task));
        return mapToDto(task);
    }

    public void deleteTask(Long taskId, Long userId) {
        Task task = findTask(taskId);
        checkAccess(task.getProject().getId(), userId);
        taskRepository.delete(task);
    }

    public List<CommentDto> getTaskComments(Long taskId, Long userId) {
        Task task = findTask(taskId);
        checkAccess(task.getProject().getId(), userId);
        return commentRepository.findByTaskIdOrderByCreatedAtDesc(taskId)
                .stream().map(this::mapCommentToDto).collect(Collectors.toList());
    }

    public CommentDto addComment(Long taskId, CommentDto.CreateRequest request, Long userId) {
        Task task = findTask(taskId);
        checkAccess(task.getProject().getId(), userId);
        User author = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Comment comment = Comment.builder()
                .content(request.getContent())
                .task(task)
                .author(author)
                .build();

        comment = commentRepository.save(comment);

        // Notify task assignee
        if (task.getAssignee() != null && !task.getAssignee().getId().equals(userId)) {
            createNotification(task.getAssignee(), task, task.getProject(),
                    "New Comment", author.getFullName() + " commented on: " + task.getTitle(),
                    Notification.NotificationType.COMMENT_ADDED);
        }

        CommentDto dto = mapCommentToDto(comment);
        messagingTemplate.convertAndSend("/topic/task/" + taskId + "/comments", dto);
        return dto;
    }

    private void createNotification(User recipient, Task task, Project project, String title, String message, Notification.NotificationType type) {
        Notification notification = Notification.builder()
                .title(title)
                .message(message)
                .type(type)
                .recipient(recipient)
                .task(task)
                .project(project)
                .build();
        notificationRepository.save(notification);
        messagingTemplate.convertAndSendToUser(recipient.getEmail(), "/queue/notifications",
                mapNotificationToDto(notification));
    }

    private void checkAccess(Long projectId, Long userId) {
        if (!memberRepository.existsByProjectIdAndUserId(projectId, userId)) {
            throw new ForbiddenException("Access denied");
        }
    }

    private Task findTask(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
    }

    public TaskDto mapToDto(Task task) {
        TaskDto dto = new TaskDto();
        dto.setId(task.getId());
        dto.setTitle(task.getTitle());
        dto.setDescription(task.getDescription());
        dto.setStatus(task.getStatus());
        dto.setPriority(task.getPriority());
        dto.setDueDate(task.getDueDate());
        dto.setProjectId(task.getProject().getId());
        dto.setCreatedAt(task.getCreatedAt());
        dto.setUpdatedAt(task.getUpdatedAt());
        if (task.getAssignee() != null) dto.setAssignee(mapUserToDto(task.getAssignee()));
        if (task.getCreatedBy() != null) dto.setCreatedBy(mapUserToDto(task.getCreatedBy()));
        return dto;
    }

    private CommentDto mapCommentToDto(Comment comment) {
        CommentDto dto = new CommentDto();
        dto.setId(comment.getId());
        dto.setContent(comment.getContent());
        dto.setTaskId(comment.getTask().getId());
        dto.setAuthor(mapUserToDto(comment.getAuthor()));
        dto.setCreatedAt(comment.getCreatedAt());
        dto.setUpdatedAt(comment.getUpdatedAt());
        return dto;
    }

    private NotificationDto mapNotificationToDto(Notification n) {
        NotificationDto dto = new NotificationDto();
        dto.setId(n.getId());
        dto.setTitle(n.getTitle());
        dto.setMessage(n.getMessage());
        dto.setType(n.getType());
        dto.setIsRead(n.getIsRead());
        dto.setCreatedAt(n.getCreatedAt());
        return dto;
    }

    private UserDto mapUserToDto(User user) {
        UserDto dto = new UserDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setFullName(user.getFullName());
        dto.setAvatarUrl(user.getAvatarUrl());
        return dto;
    }
}