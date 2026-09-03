package com.smart.smartcomplaintportal.controller;

import java.util.List;
import com.smart.smartcomplaintportal.dto.ComplaintResponseDTO;
import com.smart.smartcomplaintportal.dto.ComplaintUpdateDTO;
import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.http.ResponseEntity;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import com.smart.smartcomplaintportal.Complaint;
import com.smart.smartcomplaintportal.service.ComplaintService;
import com.smart.smartcomplaintportal.dto.ComplaintDTO;

@RestController
@RequestMapping("/complaints")
@Tag(name = "Complaint Management", description = "APIs for managing complaints")
public class ComplaintController {

    private final ComplaintService complaintService;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }
    
    @Operation(
    	    summary = "Create a new complaint",
    	    description = "Creates a new complaint and stores it in the database"
    	)
    
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Complaint created successfully"
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Invalid complaint data"
        )
    })
    @PostMapping
    public ComplaintResponseDTO createComplaint(@Valid @RequestBody ComplaintDTO complaintDTO) {
        return complaintService.saveComplaint(complaintDTO);
    }
    
    @Operation(
    	    summary = "Get all complaints",
    	    description = "Retrieves all complaints from the database"
    	)
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Complaints retrieved successfully"
        )
    })
        @GetMapping
    public List<ComplaintResponseDTO> getAllComplaints() {
        return complaintService.getAllComplaints();
    }
    
    @Operation(
    	    summary = "Get complaint by ID",
    	    description = "Retrieves a specific complaint using its ID"
    	)
    
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Complaint retrieved successfully"
        ),
        @ApiResponse(
            responseCode = "404",
            description = "Complaint not found"
        )
    })
    @GetMapping("/{id}")
    public ComplaintResponseDTO getComplaintById(@PathVariable Long id) {
        return complaintService.getComplaintById(id);
    }
    
    @Operation(
    	    summary = "Update complaint status",
    	    description = "Updates the status of an existing complaint using its ID"
    	)
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Complaint status updated successfully"
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Invalid status"
        ),
        @ApiResponse(
            responseCode = "404",
            description = "Complaint not found"
        )
    })
    @PutMapping("/{id}")
    public ComplaintResponseDTO updateComplaint(@PathVariable Long id,
                                     @Valid @RequestBody ComplaintUpdateDTO updateDTO) {
        return complaintService.updateComplaint(id, updateDTO);
    }
    
    @Operation(
    	    summary = "Delete a complaint",
    	    description = "Deletes an existing complaint using its ID"
    	)
    @ApiResponses({
        @ApiResponse(
            responseCode = "204",
            description = "Complaint deleted successfully"
        ),
        @ApiResponse(
            responseCode = "404",
            description = "Complaint not found"
        )
    })
    @DeleteMapping("/{id}")
    public void deleteComplaint(@PathVariable Long id) {
        complaintService.deleteComplaint(id);
    }
}
