package com.vibemap.controller;

import com.fasterxml.jackson.annotation.JsonProperty;

public class VibeResponse {
    private String action;
    private String category;
    
    @JsonProperty("intensity")
    private Integer energyImpact;
    
    @JsonProperty("latency")
    private Integer focusDepth;
    
    private Integer duration;
    private String response;

    // Getters and Setters
    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public Integer getEnergyImpact() { return energyImpact; }
    public void setEnergyImpact(Integer energyImpact) { this.energyImpact = energyImpact; }

    public Integer getFocusDepth() { return focusDepth; }
    public void setFocusDepth(Integer focusDepth) { this.focusDepth = focusDepth; }

    public Integer getDuration() { return duration; }
    public void setDuration(Integer duration) { this.duration = duration; }

    public String getResponse() { return response; }
    public void setResponse(String response) { this.response = response; }
}
