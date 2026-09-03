package com.smart.smartcomplaintportal.service;

import java.util.List;

import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;
import com.smart.smartcomplaintportal.dto.ComplaintResponseDTO;

import com.smart.smartcomplaintportal.Complaint;
import com.smart.smartcomplaintportal.dto.ComplaintDTO;
import com.smart.smartcomplaintportal.dto.ComplaintUpdateDTO;
import com.smart.smartcomplaintportal.exception.ResourceNotFoundException;
import com.smart.smartcomplaintportal.repository.ComplaintRepository;

@Service
@RequiredArgsConstructor
public class ComplaintService {

    private final ComplaintRepository complaintRepository;

    public ComplaintResponseDTO saveComplaint(ComplaintDTO complaintDTO) {

        Complaint complaint = new Complaint();

        complaint.setName(complaintDTO.getName());
        complaint.setEmail(complaintDTO.getEmail());
        complaint.setCategory(complaintDTO.getCategory());
        complaint.setDescription(complaintDTO.getDescription());
        complaint.setStatus(complaintDTO.getStatus());

        Complaint savedComplaint = complaintRepository.save(complaint);

        return new ComplaintResponseDTO(
                savedComplaint.getId(),
                savedComplaint.getName(),
                savedComplaint.getEmail(),
                savedComplaint.getCategory(),
                savedComplaint.getDescription(),
                savedComplaint.getStatus()
        );
    }

    public List<ComplaintResponseDTO> getAllComplaints() {

        List<Complaint> complaints = complaintRepository.findAll();

        return complaints.stream()
                .map(complaint -> new ComplaintResponseDTO(
                        complaint.getId(),
                        complaint.getName(),
                        complaint.getEmail(),
                        complaint.getCategory(),
                        complaint.getDescription(),
                        complaint.getStatus()
                ))
                .toList();
    }

    public ComplaintResponseDTO updateComplaint(
            Long id,
            ComplaintUpdateDTO updateDTO) {

        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                        "Complaint not found with id: " + id
                    ));

        complaint.setStatus(updateDTO.getStatus());

        Complaint updatedComplaint = complaintRepository.save(complaint);

        return new ComplaintResponseDTO(
                updatedComplaint.getId(),
                updatedComplaint.getName(),
                updatedComplaint.getEmail(),
                updatedComplaint.getCategory(),
                updatedComplaint.getDescription(),
                updatedComplaint.getStatus()
        );
    }

    public ComplaintResponseDTO getComplaintById(Long id) {

        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                        "Complaint not found with id: " + id
                    ));

        return new ComplaintResponseDTO(
                complaint.getId(),
                complaint.getName(),
                complaint.getEmail(),
                complaint.getCategory(),
                complaint.getDescription(),
                complaint.getStatus()
        );
    }

    public void deleteComplaint(Long id) {

        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                        "Complaint not found with id: " + id
                    )
                );

        complaintRepository.delete(complaint);
    }
}