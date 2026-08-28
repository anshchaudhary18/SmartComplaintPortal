package com.smart.smartcomplaintportal.dto;

import jakarta.validation.constraints.NotBlank;

public class ComplaintUpdateDTO {

    @NotBlank(message = "Status is required")
    private String status;

    public ComplaintUpdateDTO() {
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
