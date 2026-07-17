package com.springai.controller;

import com.springai.dto.TtsRequest;
import com.springai.service.impl.SpeechServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
public class SpeechController {

    private final SpeechServiceImpl speechService;

    @PostMapping(value = "/stt", consumes = "audio/webm")
    public Map<String, String> speechToText(@RequestBody byte[] audio) {
        String transcript = speechService.transcribe(audio);
        return Map.of("transcript", transcript);
    }

    @PostMapping("/tts")
    public ResponseEntity<byte[]> textToSpeech(@RequestBody TtsRequest request) {
        byte[] audio = speechService.synthesize(request.getText());
        return ResponseEntity.ok()
                .contentType(MediaType.valueOf("audio/mpeg"))
                .body(audio);
    }
}