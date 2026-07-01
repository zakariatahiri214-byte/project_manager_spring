package com.projectmanager.dto;

import com.projectmanager.entity.Notification;
import com.projectmanager.entity.ProjectMember;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class CommentDto {
    private Long id;
    private String content;
    private Long taskId;
    private UserDto author;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class CreateRequest {
        private String content;
    }
}