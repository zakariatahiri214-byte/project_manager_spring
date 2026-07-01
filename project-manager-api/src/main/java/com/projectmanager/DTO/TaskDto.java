package com.projectmanager.dto;

import com.projectmanager.entity.Task;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class TaskDto {
    private Long id;
    private String title;
    private String description;
    private Task.TaskStatus status;
    private Task.Priority priority;
    private LocalDate dueDate;
    private Long projectId;
    private UserDto assignee;
    private UserDto createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class CreateRequest {
        @NotBlank private String title;
        private String description;
        private Task.Priority priority = Task.Priority.MEDIUM;
        private LocalDate dueDate;
        @NotNull private Long projectId;
        private Long assigneeId;
    }

    @Data
    public static class UpdateRequest {
        private String title;
        private String description;
        private Task.TaskStatus status;
        private Task.Priority priority;
        private LocalDate dueDate;
        private Long assigneeId;
    }
}