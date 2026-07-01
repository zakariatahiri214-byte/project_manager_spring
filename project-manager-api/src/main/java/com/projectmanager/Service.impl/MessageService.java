package com.projectmanager.service.impl;

import com.projectmanager.dto.*;
import com.projectmanager.entity.*;
import com.projectmanager.exception.ForbiddenException;
import com.projectmanager.exception.ResourceNotFoundException;
import com.projectmanager.repository.*;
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
public class MessageService {

    private final MessageRepository messageRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final ProjectMemberRepository memberRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public List<MessageDto> getProjectMessages(Long projectId, Long userId) {
        if (!memberRepository.existsByProjectIdAndUserId(projectId, userId))
            throw new ForbiddenException("Access denied");
        return messageRepository.findByProjectIdOrderBySentAtAsc(projectId)
                .stream().map(this::mapToDto).collect(Collectors.toList());
    }

    public MessageDto sendMessage(Long projectId, MessageDto.CreateRequest request, Long userId) {
        if (!memberRepository.existsByProjectIdAndUserId(projectId, userId))
            throw new ForbiddenException("Access denied");

        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
        User sender = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Message message = Message.builder()
                .content(request.getContent())
                .project(project)
                .sender(sender)
                .build();

        message = messageRepository.save(message);
        MessageDto dto = mapToDto(message);
        messagingTemplate.convertAndSend("/topic/project/" + projectId + "/messages", dto);
        return dto;
    }

    private MessageDto mapToDto(Message message) {
        MessageDto dto = new MessageDto();
        dto.setId(message.getId());
        dto.setContent(message.getContent());
        dto.setProjectId(message.getProject().getId());
        dto.setSentAt(message.getSentAt());
        UserDto senderDto = new UserDto();
        senderDto.setId(message.getSender().getId());
        senderDto.setFullName(message.getSender().getFullName());
        senderDto.setAvatarUrl(message.getSender().getAvatarUrl());
        dto.setSender(senderDto);
        return dto;
    }
}