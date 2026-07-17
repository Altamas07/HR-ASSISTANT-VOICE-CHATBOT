package com.springai.service;

public interface SpeechService {

	 public String transcribe(byte[] audioBytes) ;
	 public byte[] synthesize(String text);
}
