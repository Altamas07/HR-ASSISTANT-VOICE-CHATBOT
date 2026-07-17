package com.springai.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.springai.service.SpeechService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class SpeechServiceImpl implements SpeechService {

    @Value("${deepgram.api-key}")
    private String apiKey;

    private final RestClient restClient = RestClient.create();
    private final ObjectMapper mapper = new ObjectMapper();

    // audioBytes: raw recorded audio (webm from browser), returns transcript text
    public String transcribe(byte[] audioBytes) {
        String responseJson = restClient.post()
                .uri("https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&language=multi")
                .header("Authorization", "Token " + apiKey)
                .header("Content-Type", "audio/webm")
                .body(audioBytes)
                .retrieve()
                .body(String.class);

        System.out.println("Deepgram raw response: " + responseJson);
        System.out.println("Audio bytes received: " + audioBytes.length);

        try {
            JsonNode root = mapper.readTree(responseJson);
            return root.path("results")
                    .path("channels").get(0)
                    .path("alternatives").get(0)
                    .path("transcript").asText();
        } catch (Exception e) {
            throw new RuntimeException("Failed to parse Deepgram STT response", e);
        }
    }

    // text: assistant's reply, returns raw mp3 audio bytes
    public byte[] synthesize(String text) {
        String requestBody = "{\"text\": " + mapper.valueToTree(text) + "}";

        return restClient.post()
                .uri("https://api.deepgram.com/v1/speak?model=aura-2-thalia-en")
                .header("Authorization", "Token " + apiKey)
                .header("Content-Type", "application/json")
                .body(requestBody)
                .retrieve()
                .body(byte[].class);
    }
}