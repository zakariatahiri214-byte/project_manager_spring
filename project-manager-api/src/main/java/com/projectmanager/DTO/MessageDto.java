package com.projectmanager.dto;

import com.projectmanager.entity.Notification;
import com.projectmanager.entity.ProjectMember;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class MessageDto {
    private Long id;
    private String content;
    private Long projectId;
    private UserDto sender;
    private LocalDateTime sentAt;

    @Data
    public static class CreateRequest {
        private String content;
    }
}