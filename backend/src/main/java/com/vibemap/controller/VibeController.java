package com.vibemap.controller;

import com.vibemap.model.Activity;
import com.vibemap.repository.ActivityRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class VibeController {

    private final ChatClient chatClient;
    private final ActivityRepository activityRepository;
    private final ObjectMapper objectMapper;

    public VibeController(ChatClient.Builder chatClientBuilder, ActivityRepository activityRepository,
            ObjectMapper objectMapper) {
        this.chatClient = chatClientBuilder.build();
        this.activityRepository = activityRepository;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/vibe")
    public List<Activity> handleVibe(@RequestBody Map<String, String> payload,
            @RequestHeader(value = "X-User-ID", defaultValue = "anonymous") String userId) {
        String input = payload.get("input");

        String extractionPrompt = """
            Analyze the following text and extract every distinct activity as a JSON array of objects.
            
            Text: "%s"
            
            For EACH activity, provide:
            - "action": Short title (2-3 words).
            - "category": One of [PHYSICAL, MENTAL, SOCIAL, PRODUCTIVITY, REST].
            - "intensity": Energy impact (-5 to 5).
            - "latency": Focus depth (1 to 10).
            - "duration": Minutes (estimate if not mentioned).
            - "response": A very short, encouraging sentence to the user about this activity.
            
            Return ONLY a valid JSON array of objects. No other text.
            """.formatted(input);

        List<Activity> savedActivities = new ArrayList<>();
        try {
            String jsonOutput = chatClient.prompt(extractionPrompt).call().content();
            System.out.println("AI RAW OUTPUT: " + jsonOutput);
            jsonOutput = cleanJson(jsonOutput);

            // Resilient Parsing: Handle both single object and array
            List<VibeResponse> responses;
            if (jsonOutput.trim().startsWith("{")) {
                VibeResponse single = objectMapper.readValue(jsonOutput, VibeResponse.class);
                responses = List.of(single);
            } else {
                responses = objectMapper.readValue(jsonOutput, 
                    objectMapper.getTypeFactory().constructCollectionType(List.class, VibeResponse.class));
            }

            for (VibeResponse res : responses) {
                Activity activity = new Activity();
                activity.setUserId(userId);
                activity.setAction(res.getAction() != null ? res.getAction() : "Abstract Vibe");
                activity.setCategory(res.getCategory() != null ? res.getCategory() : "PRODUCTIVITY");
                activity.setEnergyImpact(res.getEnergyImpact() != null ? res.getEnergyImpact() : 0);
                activity.setFocusDepth(res.getFocusDepth() != null ? res.getFocusDepth() : 5);
                activity.setDuration(res.getDuration() != null ? res.getDuration() : 30);
                activity.setAiResponse(res.getResponse());
                savedActivities.add(activityRepository.save(activity));
            }
        } catch (Exception e) {
            System.err.println("Failed to process one-shot extraction");
            e.printStackTrace();
        }

        return savedActivities;
    }

    private String cleanJson(String raw) {
        String clean = raw.replace("```json", "").replace("```", "").trim();
        
        int startObj = clean.indexOf('{');
        int startArr = clean.indexOf('[');
        int lastObj = clean.lastIndexOf('}');
        int lastArr = clean.lastIndexOf(']');

        int start = -1;
        int end = -1;

        // If both exist, pick the one that starts earliest
        if (startObj != -1 && (startArr == -1 || startObj < startArr)) {
            start = startObj;
            end = lastObj;
        } else if (startArr != -1) {
            start = startArr;
            end = lastArr;
        }

        if (start != -1 && end != -1 && end > start) {
            String result = clean.substring(start, end + 1);
            System.out.println("CLEANED JSON: " + result);
            return result;
        }
        return clean;
    }

    @GetMapping("/activities")
    public List<Activity> getActivities(@RequestHeader(value = "X-User-ID", defaultValue = "anonymous") String userId) {
        return activityRepository.findByUserId(userId);
    }

    @GetMapping("/summary")
    public String getSummary(@RequestHeader(value = "X-User-ID", defaultValue = "anonymous") String userId) {
        List<Activity> activities = activityRepository.findByUserId(userId);
        if (activities.isEmpty()) {
            return "No activities recorded. Start your journey by mapping a vibe.";
        }

        java.time.LocalDateTime startOfToday = java.time.LocalDate.now().atStartOfDay();
        List<Activity> todayActivities = activities.stream()
                .filter(a -> a.getTimestamp() != null && a.getTimestamp().isAfter(startOfToday))
                .collect(java.util.stream.Collectors.toList());

        if (todayActivities.isEmpty()) {
            return "No activities logged today yet. Start mapping your vibes to unlock your personalised Neural Synthesis!";
        }

        String data = todayActivities.stream()
                .map(a -> String.format("- %s [%s] (Energy Impact: %d, Focus Depth: %d, Duration: %d min)",
                        a.getAction(), a.getCategory(), a.getEnergyImpact(), a.getFocusDepth(), a.getDuration()))
                .reduce("", (a, b) -> a + "\n" + b);

        String prompt = """
                You are a supportive, encouraging friend reviewing a user's day.
                Keep it CRISP, SIMPLE, and VERY SHORT. Do not use complex jargon.

                Their activities today:
                %s

                Write a quick, highly encouraging summary using bullet points:
                - **The Win**: Give them a warm, simple compliment about what they did well today based on their vibes. Make them feel great about their effort!
                - **The Growth Area**: Gently point out one small, realistic thing they could improve or balance better, and give a very simple tip for it.

                Rules:
                - Talk directly to them using "you".
                - Keep the vocabulary simple and relatable (no complex jargon).
                - Use a few warm, positive emojis (like 😊, ✨, or 🌟) to make them smile and feel good.
                - Use markdown bullet points for the two sections.
                - Keep it very crisp, maximum 2 sentences per bullet point.
                """
                .formatted(data);

        try {
            return chatClient.prompt(prompt).call().content();
        } catch (Exception e) {
            return "Neural Link interrupted. You have " + activities.size() + " vibes logged today.";
        }
    }

    @GetMapping("/seed")
    public String seedData(@RequestHeader(value = "X-User-ID", defaultValue = "anonymous") String userId) {
        activityRepository.deleteAll(); // Clear for clean test

        // TODAY
        Activity a1 = new Activity();
        a1.setUserId(userId);
        a1.setAction("Neural Coding Session");
        a1.setCategory("PRODUCTIVITY");
        a1.setEnergyImpact(-3);
        a1.setFocusDepth(9);
        a1.setDuration(120);
        a1.setAiResponse("Deep flow state achieved in Java.");
        activityRepository.save(a1);

        Activity a2 = new Activity();
        a2.setUserId(userId);
        a2.setAction("Morning Yoga");
        a2.setCategory("PHYSICAL");
        a2.setEnergyImpact(4);
        a2.setFocusDepth(4);
        a2.setDuration(30);
        a2.setAiResponse("Centered and ready for the day.");
        activityRepository.save(a2);

        // YESTERDAY
        Activity a3 = new Activity();
        a3.setUserId(userId);
        a3.setAction("Technical Interview");
        a3.setCategory("MENTAL");
        a3.setEnergyImpact(-5);
        a3.setFocusDepth(10);
        a3.setDuration(60);
        a3.setAiResponse("Incredible performance on complex algorithms.");
        a3.setTimestamp(java.time.LocalDateTime.now().minusDays(1));
        activityRepository.save(a3);

        Activity a4 = new Activity();
        a4.setUserId(userId);
        a4.setAction("Coffee with Designer");
        a4.setCategory("SOCIAL");
        a4.setEnergyImpact(3);
        a4.setFocusDepth(5);
        a4.setDuration(60);
        a4.setAiResponse("Valuable collaborative energy.");
        a4.setTimestamp(java.time.LocalDateTime.now().minusDays(1));
        activityRepository.save(a4);

        return "Neural Seed Synchronized for " + userId + ". Refresh your browser.";
    }
}
