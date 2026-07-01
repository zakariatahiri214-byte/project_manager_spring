package com.projectmanager.dto;

import com.projectmanager.entity.ProjectMember;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class ProjectMemberDto {
    private Long id;
    private UserDto user;
    private ProjectMember.Role role;
    private LocalDateTime joinedAt;

    @Data
    public static class AddMemberRequest {
        private Long userId;
        private ProjectMember.Role role = ProjectMember.Role.MEMBER;
    }

    @Data
    public static class UpdateRoleRequest {
        private ProjectMember.Role role;
    }
}