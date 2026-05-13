package com.vibemap.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonProperty;

@Entity
@Table(name = "activities")
public class Activity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String userId; // Anonymous unique ID for multi-user isolation
    private String action;
    private String category;
    
    @Column(name = "intensity")
    @JsonProperty("energyImpact")
    private Integer energyImpact; 
    
    @Column(name = "latency")
    @JsonProperty("focusDepth")
    private Integer focusDepth;   
    
    private Integer duration;
    
    @Column(length = 1024)
    @JsonProperty("aiResponse")
    private String aiResponse;
    
    @JsonProperty("timestamp")
    private LocalDateTime timestamp;

    public Activity() {
        this.timestamp = LocalDateTime.now();
    }

    // Getters
    public Long getId() { return id; }
    public String getUserId() { return userId; }
    public String getAction() { return action; }
    public String getCategory() { return category; }
    public Integer getEnergyImpact() { return energyImpact; }
    public Integer getFocusDepth() { return focusDepth; }
    public Integer getDuration() { return duration; }
    public String getAiResponse() { return aiResponse; }
    public LocalDateTime getTimestamp() { return timestamp; }

    // Setters
    public void setId(Long id) { this.id = id; }
    public void setUserId(String userId) { this.userId = userId; }
    public void setAction(String action) { this.action = action; }
    public void setCategory(String category) { this.category = category; }
    public void setEnergyImpact(Integer energyImpact) { this.energyImpact = energyImpact; }
    public void setFocusDepth(Integer focusDepth) { this.focusDepth = focusDepth; }
    public void setDuration(Integer duration) { this.duration = duration; }
    public void setAiResponse(String aiResponse) { this.aiResponse = aiResponse; }
    public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
}
