package com.smart.smartcomplaintportal.dto;

public class ComplaintResponseDTO {

    private Long id;
    private String name;
    private String email;
    private String category;
    private String description;
    private String status;

    public ComplaintResponseDTO() {
    }

    public ComplaintResponseDTO(
            Long id,
            String name,
            String email,
            String category,
            String description,
            String status) {

        this.id = id;
        this.name = name;
        this.email = email;
        this.category = category;
        this.description = description;
        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getCategory() {
        return category;
    }

    public String getDescription() {
        return description;
    }

    public String getStatus() {
        return status;
    }
}
