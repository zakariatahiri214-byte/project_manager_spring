package com.projectmanager.service.impl;

import com.projectmanager.dto.*;
import com.projectmanager.entity.*;
import com.projectmanager.exception.BadRequestException;
import com.projectmanager.exception.ForbiddenException;
import com.projectmanager.exception.ResourceNotFoundException;
import com.projectmanager.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final ProjectMemberRepository memberRepository;
    private final TaskRepository taskRepository;

    public List<ProjectDto> getUserProjects(Long userId) {
        return projectRepository.findAllByMemberOrOwner(userId)
                .stream().map(this::mapToDto).collect(Collectors.toList());
    }

    public ProjectDto getProject(Long projectId, Long userId) {
        Project project = findProject(projectId);
        checkAccess(projectId, userId);
        return mapToDto(project);
    }

    public ProjectDto createProject(ProjectDto.CreateRequest request, Long ownerId) {
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Project project = Project.builder()
                .name(request.getName())
                .description(request.getDescription())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .owner(owner)
                .build();

        project = projectRepository.save(project);

        // Add owner as member with OWNER role
        ProjectMember ownerMember = ProjectMember.builder()
                .project(project)
                .user(owner)
                .role(ProjectMember.Role.OWNER)
                .build();
        memberRepository.save(ownerMember);

        return mapToDto(project);
    }

    public ProjectDto updateProject(Long projectId, ProjectDto.UpdateRequest request, Long userId) {
        Project project = findProject(projectId);
        checkAdminAccess(projectId, userId);

        if (request.getName() != null) project.setName(request.getName());
        if (request.getDescription() != null) project.setDescription(request.getDescription());
        if (request.getStatus() != null) project.setStatus(request.getStatus());
        if (request.getStartDate() != null) project.setStartDate(request.getStartDate());
        if (request.getEndDate() != null) project.setEndDate(request.getEndDate());

        updateProgress(project);
        return mapToDto(projectRepository.save(project));
    }

    public void deleteProject(Long projectId, Long userId) {
        Project project = findProject(projectId);
        if (!project.getOwner().getId().equals(userId)) {
            throw new ForbiddenException("Only the project owner can delete the project");
        }
        projectRepository.delete(project);
    }

    public ProjectMemberDto addMember(Long projectId, ProjectMemberDto.AddMemberRequest request, Long currentUserId) {
        checkAdminAccess(projectId, currentUserId);
        Project project = findProject(projectId);
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (memberRepository.existsByProjectIdAndUserId(projectId, request.getUserId())) {
            throw new BadRequestException("User is already a member");
        }

        ProjectMember member = ProjectMember.builder()
                .project(project)
                .user(user)
                .role(request.getRole())
                .build();

        return mapMemberToDto(memberRepository.save(member));
    }

    public void removeMember(Long projectId, Long memberId, Long currentUserId) {
        checkAdminAccess(projectId, currentUserId);
        memberRepository.deleteByProjectIdAndUserId(projectId, memberId);
    }

    public ProjectMemberDto updateMemberRole(Long projectId, Long memberId, ProjectMemberDto.UpdateRoleRequest request, Long currentUserId) {
        checkAdminAccess(projectId, currentUserId);
        ProjectMember member = memberRepository.findByProjectIdAndUserId(projectId, memberId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));
        member.setRole(request.getRole());
        return mapMemberToDto(memberRepository.save(member));
    }

    public List<ProjectMemberDto> getProjectMembers(Long projectId, Long userId) {
        checkAccess(projectId, userId);
        return memberRepository.findByProjectId(projectId)
                .stream().map(this::mapMemberToDto).collect(Collectors.toList());
    }

    private void updateProgress(Project project) {
        long total = taskRepository.countByProjectId(project.getId());
        if (total > 0) {
            long done = taskRepository.countByProjectIdAndStatus(project.getId(), Task.TaskStatus.DONE);
            project.setProgress((int) ((done * 100) / total));
        }
    }

    private Project findProject(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
    }

    private void checkAccess(Long projectId, Long userId) {
        if (!memberRepository.existsByProjectIdAndUserId(projectId, userId)) {
            throw new ForbiddenException("Access denied");
        }
    }

    private void checkAdminAccess(Long projectId, Long userId) {
        ProjectMember member = memberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ForbiddenException("Access denied"));
        if (member.getRole() == ProjectMember.Role.MEMBER || member.getRole() == ProjectMember.Role.VIEWER) {
            throw new ForbiddenException("Admin access required");
        }
    }

    public ProjectDto mapToDto(Project project) {
        ProjectDto dto = new ProjectDto();
        dto.setId(project.getId());
        dto.setName(project.getName());
        dto.setDescription(project.getDescription());
        dto.setStatus(project.getStatus());
        dto.setStartDate(project.getStartDate());
        dto.setEndDate(project.getEndDate());
        dto.setProgress(project.getProgress());
        dto.setOwner(mapUserToDto(project.getOwner()));
        dto.setCreatedAt(project.getCreatedAt());
        dto.setUpdatedAt(project.getUpdatedAt());
        return dto;
    }

    private ProjectMemberDto mapMemberToDto(ProjectMember member) {
        ProjectMemberDto dto = new ProjectMemberDto();
        dto.setId(member.getId());
        dto.setUser(mapUserToDto(member.getUser()));
        dto.setRole(member.getRole());
        dto.setJoinedAt(member.getJoinedAt());
        return dto;
    }

    private UserDto mapUserToDto(User user) {
        UserDto dto = new UserDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setFullName(user.getFullName());
        dto.setAvatarUrl(user.getAvatarUrl());
        return dto;
    }
}