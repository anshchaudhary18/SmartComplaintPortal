
package com.smart.smartcomplaintportal.repository;

import org.springframework.data.jpa.repository.JpaRepository;


import com.smart.smartcomplaintportal.Complaint;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

}