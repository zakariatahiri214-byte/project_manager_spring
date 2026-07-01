package com.projectmanager.dto;

import com.projectmanager.entity.Project;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class ProjectDto {
    private Long id;
    private String name;
    private String description;
    private Project.ProjectStatus status;
    private LocalDate startDate;
    private LocalDate endDate;
    private Integer progress;
    private UserDto owner;
    private List<ProjectMemberDto> members;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    public static class CreateRequest {
        @NotBlank private String name;
        private String description;
        private LocalDate startDate;
        private LocalDate endDate;
    }

    @Data
    public static class UpdateRequest {
        private String name;
        private String description;
        private Project.ProjectStatus status;
        private LocalDate startDate;
        private LocalDate endDate;
    }
}