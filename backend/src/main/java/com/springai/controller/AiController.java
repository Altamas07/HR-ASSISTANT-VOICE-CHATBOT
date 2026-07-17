package com.springai.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.springai.dto.ChatRequest;
import com.springai.dto.ChatResponse;
import com.springai.service.AiService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
public class AiController {

	private final AiService aiService;

	@PostMapping("/chat")
	public ChatResponse chat(@RequestBody ChatRequest chatRequest) {
		String chat = aiService.chat(chatRequest.getMessage(), chatRequest.getConversationId());
		return new ChatResponse(chat);
	}
}
