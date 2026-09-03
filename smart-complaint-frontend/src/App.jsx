import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API_URL = "http://localhost:8081";

// ======================================================
// JWT ROLE
// ======================================================

function getRoleFromToken(token) {
  try {
    if (!token) return null;

    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const payload = JSON.parse(
      atob(
        parts[1]
          .replace(/-/g, "+")
          .replace(/_/g, "/")
      )
    );

    return (
      payload.role ||
      payload.roles?.[0] ||
      payload.authorities?.[0] ||
      null
    );
  } catch (error) {
    console.error("JWT decode error:", error);
    return null;
  }
}

// ======================================================
// NORMALIZE ROLE
// ======================================================

function normalizeRole(role) {
  if (!role) return "CUSTOMER";

  const value = String(role)
    .replace("ROLE_", "")
    .toUpperCase();

  if (value.includes("ADMIN")) {
    return "ADMIN";
  }

  return "CUSTOMER";
}

// ======================================================
// STATUS HELPERS
// ======================================================

function normalizeStatus(status) {
  const value = String(status || "PENDING")
    .toUpperCase()
    .trim();

  if (value === "IN PROGRESS") {
    return "IN_PROGRESS";
  }

  return value;
}

function getStatusLabel(status) {
  const value = normalizeStatus(status);

  if (value === "IN_PROGRESS") {
    return "In Progress";
  }

  if (value === "RESOLVED") {
    return "Resolved";
  }

  return "Pending";
}

function getStatusStep(status) {
  const value = normalizeStatus(status);

  if (value === "RESOLVED") return 3;
  if (value === "IN_PROGRESS") return 2;

  return 1;
}

// ======================================================
// APP
// ======================================================

function App() {
  // ====================================================
  // AUTH
  // ====================================================

  const [loggedIn, setLoggedIn] = useState(
    !!localStorage.getItem("token")
  );

  const [role, setRole] = useState(
    normalizeRole(localStorage.getItem("role"))
  );

  const [email, setEmail] = useState(
    localStorage.getItem("userEmail") || ""
  );

  const [password, setPassword] = useState("");

  const [showRegister, setShowRegister] =
    useState(false);

  // ====================================================
  // REGISTER
  // ====================================================

  const [registerName, setRegisterName] =
    useState("");

  const [registerEmail, setRegisterEmail] =
    useState("");

  const [registerPassword, setRegisterPassword] =
    useState("");

  const [registerLoading, setRegisterLoading] =
    useState(false);

  // ====================================================
  // LOGIN
  // ====================================================

  const [loading, setLoading] = useState(false);

  // ====================================================
  // MESSAGE
  // ====================================================

  const [message, setMessage] = useState("");

  const [messageType, setMessageType] =
    useState("success");

  // ====================================================
  // COMPLAINTS
  // ====================================================

  const [complaints, setComplaints] = useState([]);

  const [complaintLoading, setComplaintLoading] =
    useState(false);

  // ====================================================
  // CREATE COMPLAINT
  // ====================================================

  const [name, setName] = useState("");

  const [category, setCategory] =
    useState("");

  const [description, setDescription] =
    useState("");

  const [submitLoading, setSubmitLoading] =
    useState(false);

  // ====================================================
  // UX FILTERS
  // ====================================================

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState("ALL");

  const [categoryFilter, setCategoryFilter] =
    useState("ALL");

  const [sortOrder, setSortOrder] =
    useState("NEWEST");

  // ====================================================
  // SELECTED COMPLAINT
  // ====================================================

  const [selectedComplaint, setSelectedComplaint] =
    useState(null);

  // ====================================================
  // SHOW MESSAGE
  // ====================================================

  const showMessage = (
    text,
    type = "success"
  ) => {
    setMessage(text);
    setMessageType(type);

    setTimeout(() => {
      setMessage("");
    }, 3500);
  };

  // ====================================================
  // LOGIN
  // ====================================================

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const response = await axios.post(
        `${API_URL}/auth/login`,
        {
          email,
          password,
        }
      );

      console.log(
        "Login Response:",
        response.data
      );

      const token =
        response.data?.token ||
        response.data?.accessToken ||
        response.data?.jwt;

      if (!token) {
        showMessage(
          "Login successful, but token was not received.",
          "error"
        );
        return;
      }

      localStorage.setItem(
        "token",
        token
      );

      let userRole =
        response.data?.role ||
        response.data?.user?.role ||
        response.data?.userRole;

      if (!userRole) {
        userRole = getRoleFromToken(token);
      }

      userRole = normalizeRole(userRole);

      localStorage.setItem(
        "role",
        userRole
      );

      localStorage.setItem(
        "user",
        JSON.stringify(response.data)
      );

      localStorage.setItem(
        "userEmail",
        email
      );

      setRole(userRole);
      setLoggedIn(true);
      setPassword("");

      showMessage(
        `Login successful! Welcome ${userRole}.`
      );

    } catch (error) {
      console.error(
        "Login Error:",
        error
      );

      if (error.response) {
        showMessage(
          error.response.data?.message ||
            "Invalid email or password.",
          "error"
        );
      } else {
        showMessage(
          "Unable to connect to the server.",
          "error"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // ====================================================
  // REGISTER
  // ====================================================

  const handleRegister = async (e) => {
    e.preventDefault();

    setRegisterLoading(true);
    setMessage("");

    try {
      await axios.post(
        `${API_URL}/auth/register`,
        {
          name: registerName,
          email: registerEmail,
          password: registerPassword,
        }
      );

      showMessage(
        "Registration successful! Please login."
      );

      setRegisterName("");
      setRegisterEmail("");
      setRegisterPassword("");

      setShowRegister(false);

      setEmail(registerEmail);

    } catch (error) {
      console.error(
        "Register Error:",
        error
      );

      showMessage(
        error.response?.data?.message ||
          "Registration failed. Please try again.",
        "error"
      );
    } finally {
      setRegisterLoading(false);
    }
  };

  // ====================================================
  // FETCH COMPLAINTS
  // ====================================================

  const fetchComplaints = async () => {
    const token =
      localStorage.getItem("token");

    if (!token) return;

    setComplaintLoading(true);

    try {
      const response = await axios.get(
        `${API_URL}/complaints`,
        {
          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

      const data =
        Array.isArray(response.data)
          ? response.data
          : [];

      setComplaints(data);

    } catch (error) {
      console.error(
        "Fetch Complaints Error:",
        error
      );

      if (
        error.response?.status === 401 ||
        error.response?.status === 403
      ) {
        showMessage(
          "Session expired. Please login again.",
          "error"
        );

        handleLogout();
      } else {
        showMessage(
          "Unable to load complaints.",
          "error"
        );
      }
    } finally {
      setComplaintLoading(false);
    }
  };

  // ====================================================
  // LOAD DASHBOARD
  // ====================================================

  useEffect(() => {
    if (loggedIn) {
      fetchComplaints();
    }
  }, [loggedIn]);

  // ====================================================
  // DASHBOARD COMPLAINTS
  // ====================================================

  const dashboardComplaints = useMemo(() => {
    if (role === "ADMIN") {
      return complaints;
    }

    return complaints.filter(
      (complaint) =>
        String(
          complaint.email || ""
        ).toLowerCase() ===
        String(
          email || ""
        ).toLowerCase()
    );
  }, [
    complaints,
    role,
    email,
  ]);

  // ====================================================
  // VISIBLE / FILTERED COMPLAINTS
  // ====================================================

  const visibleComplaints = useMemo(() => {
    let data = [
      ...dashboardComplaints,
    ];

    // SEARCH

    if (search.trim()) {
      const query =
        search.toLowerCase().trim();

      data = data.filter(
        (complaint) =>
          String(
            complaint.id || ""
          )
            .toLowerCase()
            .includes(query) ||

          String(
            complaint.name || ""
          )
            .toLowerCase()
            .includes(query) ||

          String(
            complaint.email || ""
          )
            .toLowerCase()
            .includes(query) ||

          String(
            complaint.category || ""
          )
            .toLowerCase()
            .includes(query) ||

          String(
            complaint.description || ""
          )
            .toLowerCase()
            .includes(query)
      );
    }

    // STATUS

    if (statusFilter !== "ALL") {
      data = data.filter(
        (complaint) =>
          normalizeStatus(
            complaint.status
          ) === statusFilter
      );
    }

    // CATEGORY

    if (categoryFilter !== "ALL") {
      data = data.filter(
        (complaint) =>
          String(
            complaint.category || ""
          ).toLowerCase() ===
          categoryFilter.toLowerCase()
      );
    }

    // SORT

    data.sort((a, b) => {
      const idA =
        Number(a.id) || 0;

      const idB =
        Number(b.id) || 0;

      if (sortOrder === "OLDEST") {
        return idA - idB;
      }

      return idB - idA;
    });

    return data;
  }, [
    dashboardComplaints,
    search,
    statusFilter,
    categoryFilter,
    sortOrder,
  ]);

  // ====================================================
  // CREATE COMPLAINT
  // ====================================================

  const handleCreateComplaint = async (e) => {
    e.preventDefault();

    const token =
      localStorage.getItem("token");

    if (!token) {
      showMessage(
        "Please login first.",
        "error"
      );
      return;
    }

    setSubmitLoading(true);

    try {
      await axios.post(
        `${API_URL}/complaints`,
        {
          name,
          email,
          category,
          description,
        },
        {
          headers: {
            Authorization:
              `Bearer ${token}`,
            "Content-Type":
              "application/json",
          },
        }
      );

      showMessage(
        "Complaint submitted successfully! 🎉"
      );

      setName("");
      setCategory("");
      setDescription("");

      await fetchComplaints();

    } catch (error) {
      console.error(
        "Create Complaint Error:",
        error
      );

      if (
        error.response?.status === 401 ||
        error.response?.status === 403
      ) {
        showMessage(
          "Session expired. Please login again.",
          "error"
        );

        handleLogout();
      } else {
        showMessage(
          error.response?.data?.message ||
            "Unable to submit complaint.",
          "error"
        );
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  // ====================================================
  // UPDATE STATUS
  // ====================================================

  const handleUpdateStatus = async (
    id,
    status
  ) => {
    if (role !== "ADMIN") {
      showMessage(
        "Only admin can update complaint status.",
        "error"
      );
      return;
    }

    const token =
      localStorage.getItem("token");

    try {
      await axios.put(
        `${API_URL}/complaints/${id}`,
        {
          status,
        },
        {
          headers: {
            Authorization:
              `Bearer ${token}`,
            "Content-Type":
              "application/json",
          },
        }
      );

      showMessage(
        "Complaint status updated successfully!"
      );

      await fetchComplaints();

      if (
        selectedComplaint &&
        selectedComplaint.id === id
      ) {
        const updated =
          complaints.find(
            (c) => c.id === id
          );

        if (updated) {
          setSelectedComplaint({
            ...updated,
            status,
          });
        }
      }

    } catch (error) {
      console.error(
        "Update Status Error:",
        error
      );

      showMessage(
        error.response?.data?.message ||
          "Unable to update complaint.",
        "error"
      );
    }
  };

  // ====================================================
  // DELETE
  // ====================================================

  const handleDeleteComplaint = async (
    id
  ) => {
    if (role !== "ADMIN") {
      showMessage(
        "Only admin can delete complaints.",
        "error"
      );
      return;
    }

    const confirmed =
      window.confirm(
        "Are you sure you want to delete this complaint?"
      );

    if (!confirmed) return;

    const token =
      localStorage.getItem("token");

    try {
      await axios.delete(
        `${API_URL}/complaints/${id}`,
        {
          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

      showMessage(
        "Complaint deleted successfully!"
      );

      setSelectedComplaint(null);

      await fetchComplaints();

    } catch (error) {
      console.error(
        "Delete Error:",
        error
      );

      showMessage(
        error.response?.data?.message ||
          "Unable to delete complaint.",
        "error"
      );
    }
  };

  // ====================================================
  // LOGOUT
  // ====================================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("role");

    setLoggedIn(false);
    setRole("CUSTOMER");

    setEmail("");
    setPassword("");

    setComplaints([]);

    setName("");
    setCategory("");
    setDescription("");

    setSearch("");
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
    setSortOrder("NEWEST");

    setSelectedComplaint(null);
    setMessage("");
  };

  // ====================================================
  // CLEAR FILTERS
  // ====================================================

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
    setSortOrder("NEWEST");
  };

  // ====================================================
  // COUNTS
  // ====================================================

  const totalComplaints =
    dashboardComplaints.length;

  const pendingComplaints =
    dashboardComplaints.filter(
      (c) =>
        normalizeStatus(
          c.status
        ) === "PENDING"
    ).length;

  const progressComplaints =
    dashboardComplaints.filter(
      (c) =>
        normalizeStatus(
          c.status
        ) === "IN_PROGRESS"
    ).length;

  const resolvedComplaints =
    dashboardComplaints.filter(
      (c) =>
        normalizeStatus(
          c.status
        ) === "RESOLVED"
    ).length;

  // ====================================================
  // LOGIN / REGISTER PAGE
  // ====================================================

  if (!loggedIn) {
    return (
      <div style={styles.loginPage}>

        <div style={styles.loginCard}>

          <div style={styles.logoCircle}>
            🛡️
          </div>

          <h1 style={styles.loginTitle}>
            Smart Complaint Portal
          </h1>

          <p style={styles.loginSubtitle}>
            {showRegister
              ? "Create your account"
              : "Login to manage your complaints"}
          </p>

          {showRegister ? (

            // ==========================================
            // REGISTER
            // ==========================================

            <form
              onSubmit={handleRegister}
            >

              <label style={styles.label}>
                Full Name
              </label>

              <input
                type="text"
                placeholder="Enter your name"
                value={registerName}
                onChange={(e) =>
                  setRegisterName(
                    e.target.value
                  )
                }
                required
                style={styles.input}
              />

              <label style={styles.label}>
                Email Address
              </label>

              <input
                type="email"
                placeholder="Enter your email"
                value={registerEmail}
                onChange={(e) =>
                  setRegisterEmail(
                    e.target.value
                  )
                }
                required
                style={styles.input}
              />

              <label style={styles.label}>
                Password
              </label>

              <input
                type="password"
                placeholder="Create a password"
                value={registerPassword}
                onChange={(e) =>
                  setRegisterPassword(
                    e.target.value
                  )
                }
                required
                minLength={6}
                style={styles.input}
              />

              <button
                type="submit"
                disabled={
                  registerLoading
                }
                style={{
                  ...styles.loginButton,
                  opacity:
                    registerLoading
                      ? 0.7
                      : 1,
                }}
              >
                {registerLoading
                  ? "Creating Account..."
                  : "Create Account"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowRegister(false);
                  setMessage("");
                }}
                style={styles.secondaryButton}
              >
                ← Back to Login
              </button>

            </form>

          ) : (

            // ==========================================
            // LOGIN
            // ==========================================

            <form
              onSubmit={handleLogin}
            >

              <label style={styles.label}>
                Email Address
              </label>

              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) =>
                  setEmail(
                    e.target.value
                  )
                }
                required
                style={styles.input}
              />

              <label style={styles.label}>
                Password
              </label>

              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) =>
                  setPassword(
                    e.target.value
                  )
                }
                required
                style={styles.input}
              />

              <button
                type="submit"
                disabled={loading}
                style={{
                  ...styles.loginButton,
                  opacity:
                    loading ? 0.7 : 1,
                }}
              >
                {loading
                  ? "Logging in..."
                  : "Login"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowRegister(true);
                  setMessage("");
                }}
                style={styles.registerButton}
              >
                Don't have an account? Register
              </button>

            </form>
          )}

          {message && (
            <div
              style={{
                ...styles.message,
                color:
                  messageType === "error"
                    ? "#dc2626"
                    : "#16a34a",
              }}
            >
              {message}
            </div>
          )}

          <p style={styles.loginInfo}>
            Secure complaint management system
          </p>

        </div>
      </div>
    );
  }

  // ====================================================
  // DASHBOARD
  // ====================================================

  return (
    <div style={styles.dashboard}>

      {/* =================================================
          HEADER
      ================================================= */}

      <header style={styles.header}>

        <div style={styles.brandArea}>

          <div style={styles.headerIcon}>
            🛡️
          </div>

          <div>
            <h1 style={styles.headerTitle}>
              Smart Complaint Portal
            </h1>

            <p style={styles.headerSubtitle}>
              Complaint Management System
            </p>
          </div>

        </div>

        <div style={styles.headerRight}>

          <div style={styles.headerUser}>

            <span style={styles.userIcon}>
              👤
            </span>

            <span>
              {email}
            </span>

          </div>

          <span
            style={{
              ...styles.roleBadge,
              background:
                role === "ADMIN"
                  ? "#ede9fe"
                  : "#dbeafe",
              color:
                role === "ADMIN"
                  ? "#6d28d9"
                  : "#1d4ed8",
            }}
          >
            {role === "ADMIN"
              ? "🛡️ ADMIN"
              : "👤 CUSTOMER"}
          </span>

          <button
            onClick={handleLogout}
            style={styles.logoutButton}
          >
            Logout
          </button>

        </div>

      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main style={styles.mainContainer}>

        {/* =================================================
            WELCOME
        ================================================= */}

        <div style={styles.welcomeSection}>

          <div>

            <h2 style={styles.welcomeTitle}>
              {role === "ADMIN"
                ? "Admin Dashboard 🛡️"
                : "Welcome back! 👋"}
            </h2>

            <p style={styles.welcomeText}>
              {role === "ADMIN"
                ? "Monitor and manage all complaints."
                : "Manage and track your complaints from one place."}
            </p>

          </div>

          <div style={styles.dateBox}>
            <div style={styles.dateLabel}>
              ACCOUNT
            </div>

            <div style={styles.dateValue}>
              {role}
            </div>
          </div>

        </div>

        {/* =================================================
            MESSAGE
        ================================================= */}

        {message && (
          <div
            style={{
              ...styles.alert,
              background:
                messageType === "error"
                  ? "#fee2e2"
                  : "#dcfce7",
              color:
                messageType === "error"
                  ? "#991b1b"
                  : "#166534",
            }}
          >
            {message}
          </div>
        )}

        {/* =================================================
            STATS
        ================================================= */}

        <div style={styles.statsGrid}>

          <div style={styles.statCard}>

            <div style={styles.statIcon}>
              📋
            </div>

            <div>
              <p style={styles.statLabel}>
                Total Complaints
              </p>

              <h3 style={styles.statNumber}>
                {totalComplaints}
              </h3>
            </div>

          </div>

          <div style={styles.statCard}>

            <div style={styles.statIcon}>
              ⏳
            </div>

            <div>
              <p style={styles.statLabel}>
                Pending
              </p>

              <h3 style={styles.statNumber}>
                {pendingComplaints}
              </h3>
            </div>

          </div>

          <div style={styles.statCard}>

            <div style={styles.statIcon}>
              🔄
            </div>

            <div>
              <p style={styles.statLabel}>
                In Progress
              </p>

              <h3 style={styles.statNumber}>
                {progressComplaints}
              </h3>
            </div>

          </div>

          <div style={styles.statCard}>

            <div style={styles.statIcon}>
              ✅
            </div>

            <div>
              <p style={styles.statLabel}>
                Resolved
              </p>

              <h3 style={styles.statNumber}>
                {resolvedComplaints}
              </h3>
            </div>

          </div>

        </div>

        {/* =================================================
            ADMIN PANEL
        ================================================= */}

        {role === "ADMIN" && (
          <section style={styles.adminBanner}>

            <div style={styles.adminBannerIcon}>
              🛡️
            </div>

            <div>
              <h2 style={styles.adminBannerTitle}>
                Admin Control Panel
              </h2>

              <p style={styles.adminBannerText}>
                You can view, update and delete
                all complaints.
              </p>
            </div>

          </section>
        )}

        {/* =================================================
            CREATE COMPLAINT
        ================================================= */}

        {role !== "ADMIN" && (
          <section style={styles.sectionCard}>

            <div style={styles.sectionHeader}>

              <div>
                <h2 style={styles.sectionTitle}>
                  Submit a Complaint
                </h2>

                <p style={styles.sectionDescription}>
                  Tell us about your issue and
                  we will help resolve it.
                </p>
              </div>

              <div style={styles.sectionEmoji}>
                📝
              </div>

            </div>

            <form
              onSubmit={
                handleCreateComplaint
              }
            >

              <div style={styles.formGrid}>

                <div>

                  <label style={styles.label}>
                    Name
                  </label>

                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) =>
                      setName(
                        e.target.value
                      )
                    }
                    required
                    style={styles.input}
                  />

                </div>

                <div>

                  <label style={styles.label}>
                    Email
                  </label>

                  <input
                    type="email"
                    value={email}
                    readOnly
                    style={{
                      ...styles.input,
                      background:
                        "#f3f4f6",
                      cursor:
                        "not-allowed",
                    }}
                  />

                </div>

              </div>

              <label style={styles.label}>
                Category
              </label>

              <select
                value={category}
                onChange={(e) =>
                  setCategory(
                    e.target.value
                  )
                }
                required
                style={styles.input}
              >

                <option value="">
                  Select complaint category
                </option>

                <option value="Water">
                  Water
                </option>

                <option value="Electricity">
                  Electricity
                </option>

                <option value="Road">
                  Road
                </option>

                <option value="Cleanliness">
                  Cleanliness
                </option>

                <option value="Other">
                  Other
                </option>

              </select>

              <label style={styles.label}>
                Description
              </label>

              <textarea
                placeholder="Describe your complaint in detail..."
                value={description}
                onChange={(e) =>
                  setDescription(
                    e.target.value
                  )
                }
                required
                rows="5"
                style={styles.textarea}
              />

              <div style={styles.characterInfo}>
                {description.length} characters
              </div>

              <button
                type="submit"
                disabled={submitLoading}
                style={{
                  ...styles.submitButton,
                  opacity:
                    submitLoading
                      ? 0.7
                      : 1,
                }}
              >
                {submitLoading
                  ? "Submitting..."
                  : "Submit Complaint 🚀"}
              </button>

            </form>

          </section>
        )}

        {/* =================================================
            COMPLAINT LIST
        ================================================= */}

        <section style={styles.sectionCard}>

          <div style={styles.sectionHeader}>

            <div>

              <h2 style={styles.sectionTitle}>
                {role === "ADMIN"
                  ? "All Complaints"
                  : "My Complaints"}
              </h2>

              <p style={styles.sectionDescription}>
                {role === "ADMIN"
                  ? "View and manage all submitted complaints."
                  : "View and track your submitted complaints."}
              </p>

            </div>

            <button
              onClick={fetchComplaints}
              style={styles.refreshButton}
            >
              🔄 Refresh
            </button>

          </div>

          {/* =================================================
              FILTERS
          ================================================= */}

          <div style={styles.filterBox}>

            <input
              type="text"
              placeholder="🔎 Search complaints..."
              value={search}
              onChange={(e) =>
                setSearch(
                  e.target.value
                )
              }
              style={styles.searchInput}
            />

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value
                )
              }
              style={styles.filterSelect}
            >

              <option value="ALL">
                All Status
              </option>

              <option value="PENDING">
                Pending
              </option>

              <option value="IN_PROGRESS">
                In Progress
              </option>

              <option value="RESOLVED">
                Resolved
              </option>

            </select>

            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(
                  e.target.value
                )
              }
              style={styles.filterSelect}
            >

              <option value="ALL">
                All Categories
              </option>

              <option value="Water">
                Water
              </option>

              <option value="Electricity">
                Electricity
              </option>

              <option value="Road">
                Road
              </option>

              <option value="Cleanliness">
                Cleanliness
              </option>

              <option value="Other">
                Other
              </option>

            </select>

            <select
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(
                  e.target.value
                )
              }
              style={styles.filterSelect}
            >

              <option value="NEWEST">
                Newest First
              </option>

              <option value="OLDEST">
                Oldest First
              </option>

            </select>

            <button
              onClick={clearFilters}
              style={styles.clearButton}
            >
              Clear
            </button>

          </div>

          {/* =================================================
              RESULT INFO
          ================================================= */}

          <div style={styles.resultInfo}>
            Showing{" "}
            <strong>
              {visibleComplaints.length}
            </strong>{" "}
            of{" "}
            <strong>
              {dashboardComplaints.length}
            </strong>{" "}
            complaints
          </div>

          {/* =================================================
              LOADING
          ================================================= */}

          {complaintLoading ? (

            <div style={styles.emptyState}>

              <div style={styles.loadingIcon}>
                ⏳
              </div>

              <h3>
                Loading complaints...
              </h3>

              <p>
                Please wait a moment.
              </p>

            </div>

          ) : visibleComplaints.length === 0 ? (

            <div style={styles.emptyState}>

              <div style={styles.emptyIcon}>
                📭
              </div>

              <h3 style={styles.emptyTitle}>
                No complaints found
              </h3>

              <p style={styles.emptyText}>
                Try changing your filters
                or submit a new complaint.
              </p>

              {(search ||
                statusFilter !== "ALL" ||
                categoryFilter !== "ALL") && (
                <button
                  onClick={clearFilters}
                  style={styles.emptyButton}
                >
                  Clear Filters
                </button>
              )}

            </div>

          ) : (

            <div style={styles.complaintGrid}>

              {visibleComplaints.map(
                (complaint) => {

                  const status =
                    normalizeStatus(
                      complaint.status
                    );

                  return (

                    <div
                      key={complaint.id}
                      style={styles.complaintCard}
                    >

                      {/* CARD HEADER */}

                      <div
                        style={
                          styles.complaintHeader
                        }
                      >

                        <div>

                          <span
                            style={
                              styles.complaintNumber
                            }
                          >
                            Complaint #
                            {complaint.id}
                          </span>

                          <h3
                            style={
                              styles.complaintCategory
                            }
                          >
                            {complaint.category}
                          </h3>

                        </div>

                        <span
                          style={{
                            ...styles.statusBadge,
                            ...(status ===
                            "RESOLVED"
                              ? styles.resolvedBadge
                              : status ===
                                "IN_PROGRESS"
                              ? styles.progressBadge
                              : styles.pendingBadge),
                          }}
                        >
                          {getStatusLabel(
                            status
                          )}
                        </span>

                      </div>

                      {/* STATUS TRACKER */}

                      <div
                        style={
                          styles.statusTracker
                        }
                      >

                        <div
                          style={
                            styles.trackerLine
                          }
                        />

                        {[
                          {
                            step: 1,
                            label: "Submitted",
                            icon: "📝",
                          },
                          {
                            step: 2,
                            label: "Processing",
                            icon: "🔄",
                          },
                          {
                            step: 3,
                            label: "Resolved",
                            icon: "✅",
                          },
                        ].map((item) => {

                          const currentStep =
                            getStatusStep(
                              status
                            );

                          const active =
                            currentStep >=
                            item.step;

                          return (

                            <div
                              key={
                                item.step
                              }
                              style={
                                styles.trackerItem
                              }
                            >

                              <div
                                style={{
                                  ...styles.trackerCircle,
                                  ...(active
                                    ? styles.trackerActive
                                    : styles.trackerInactive),
                                }}
                              >
                                {item.icon}
                              </div>

                              <span
                                style={{
                                  ...styles.trackerLabel,
                                  fontWeight:
                                    active
                                      ? "700"
                                      : "500",
                                }}
                              >
                                {item.label}
                              </span>

                            </div>
                          );
                        })}

                      </div>

                      {/* DETAILS */}

                      <div
                        style={
                          styles.complaintDetails
                        }
                      >

                        <p>
                          <strong>
                            Name:
                          </strong>{" "}
                          {complaint.name}
                        </p>

                        <p>
                          <strong>
                            Email:
                          </strong>{" "}
                          {complaint.email}
                        </p>

                        <p>
                          <strong>
                            Description:
                          </strong>{" "}
                          {complaint.description}
                        </p>

                      </div>

                      {/* VIEW DETAILS */}

                      <button
                        onClick={() =>
                          setSelectedComplaint(
                            complaint
                          )
                        }
                        style={
                          styles.detailsButton
                        }
                      >
                        👁️ View Details
                      </button>

                      {/* ADMIN ACTIONS */}

                      {role === "ADMIN" && (
                        <div
                          style={
                            styles.cardActions
                          }
                        >

                          <select
                            value={status}
                            onChange={(e) =>
                              handleUpdateStatus(
                                complaint.id,
                                e.target.value
                              )
                            }
                            style={
                              styles.statusSelect
                            }
                          >

                            <option value="PENDING">
                              PENDING
                            </option>

                            <option value="IN_PROGRESS">
                              IN_PROGRESS
                            </option>

                            <option value="RESOLVED">
                              RESOLVED
                            </option>

                          </select>

                          <button
                            onClick={() =>
                              handleDeleteComplaint(
                                complaint.id
                              )
                            }
                            style={
                              styles.deleteButton
                            }
                          >
                            🗑️ Delete
                          </button>

                        </div>
                      )}

                    </div>
                  );
                }
              )}

            </div>
          )}

        </section>

      </main>

      {/* =================================================
          FOOTER
      ================================================= */}

      <footer style={styles.footer}>
        <strong>
          Smart Complaint Portal
        </strong>
        <br />
        Phase 4 • Secure Complaint Management
        System
      </footer>

      {/* =================================================
          COMPLAINT DETAILS MODAL
      ================================================= */}

      {selectedComplaint && (

        <div
          style={styles.modalOverlay}
          onClick={() =>
            setSelectedComplaint(null)
          }
        >

          <div
            style={styles.modalCard}
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div style={styles.modalHeader}>

              <div>
                <span
                  style={
                    styles.complaintNumber
                  }
                >
                  Complaint #
                  {selectedComplaint.id}
                </span>

                <h2
                  style={
                    styles.modalTitle
                  }
                >
                  {selectedComplaint.category}
                </h2>
              </div>

              <button
                onClick={() =>
                  setSelectedComplaint(null)
                }
                style={styles.closeButton}
              >
                ✕
              </button>

            </div>

            {/* MODAL STATUS */}

            <div
              style={
                styles.modalStatus
              }
            >

              <span>
                Current Status
              </span>

              <span
                style={{
                  ...styles.statusBadge,
                  ...(normalizeStatus(
                    selectedComplaint.status
                  ) === "RESOLVED"
                    ? styles.resolvedBadge
                    : normalizeStatus(
                        selectedComplaint.status
                      ) === "IN_PROGRESS"
                    ? styles.progressBadge
                    : styles.pendingBadge),
                }}
              >
                {getStatusLabel(
                  selectedComplaint.status
                )}
              </span>

            </div>

            {/* MODAL TRACKER */}

            <div
              style={
                styles.modalTracker
              }
            >

              {[
                {
                  step: 1,
                  label: "Submitted",
                },
                {
                  step: 2,
                  label: "In Progress",
                },
                {
                  step: 3,
                  label: "Resolved",
                },
              ].map((item) => {

                const active =
                  getStatusStep(
                    selectedComplaint.status
                  ) >= item.step;

                return (
                  <div
                    key={item.step}
                    style={{
                      ...styles.modalStep,
                      opacity: active
                        ? 1
                        : 0.4,
                    }}
                  >
                    <div
                      style={
                        styles.modalStepCircle
                      }
                    >
                      {active
                        ? "✓"
                        : item.step}
                    </div>

                    <span>
                      {item.label}
                    </span>
                  </div>
                );
              })}

            </div>

            {/* MODAL DETAILS */}

            <div
              style={
                styles.modalDetails
              }
            >

              <div
                style={
                  styles.detailRow
                }
              >
                <span>
                  👤 Name
                </span>

                <strong>
                  {selectedComplaint.name}
                </strong>
              </div>

              <div
                style={
                  styles.detailRow
                }
              >
                <span>
                  📧 Email
                </span>

                <strong>
                  {selectedComplaint.email}
                </strong>
              </div>

              <div
                style={
                  styles.detailRow
                }
              >
                <span>
                  📂 Category
                </span>

                <strong>
                  {selectedComplaint.category}
                </strong>
              </div>

              <div
                style={
                  styles.descriptionBox
                }
              >

                <span>
                  📝 Description
                </span>

                <p>
                  {selectedComplaint.description}
                </p>

              </div>

            </div>

            {/* ADMIN MODAL ACTION */}

            {role === "ADMIN" && (

              <div
                style={
                  styles.modalActions
                }
              >

                <select
                  value={normalizeStatus(
                    selectedComplaint.status
                  )}
                  onChange={(e) =>
                    handleUpdateStatus(
                      selectedComplaint.id,
                      e.target.value
                    )
                  }
                  style={
                    styles.statusSelect
                  }
                >

                  <option value="PENDING">
                    PENDING
                  </option>

                  <option value="IN_PROGRESS">
                    IN_PROGRESS
                  </option>

                  <option value="RESOLVED">
                    RESOLVED
                  </option>

                </select>

                <button
                  onClick={() =>
                    handleDeleteComplaint(
                      selectedComplaint.id
                    )
                  }
                  style={
                    styles.deleteButton
                  }
                >
                  🗑️ Delete
                </button>

              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = {

  // ====================================================
  // LOGIN
  // ====================================================

  loginPage: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background:
      "linear-gradient(135deg, #eff6ff, #f5f3ff)",
    padding: "20px",
    boxSizing: "border-box",
    fontFamily:
      "Arial, Helvetica, sans-serif",
  },

  loginCard: {
    width: "460px",
    maxWidth: "100%",
    padding: "42px",
    background: "#ffffff",
    borderRadius: "22px",
    boxShadow:
      "0 20px 50px rgba(0,0,0,0.12)",
    boxSizing: "border-box",
  },

  logoCircle: {
    width: "78px",
    height: "78px",
    margin:
      "0 auto 18px",
    borderRadius: "50%",
    background: "#e8f0ff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "38px",
  },

  loginTitle: {
    textAlign: "center",
    margin:
      "0 0 8px",
    color: "#1f2937",
    fontSize: "29px",
    fontWeight: "800",
  },

  loginSubtitle: {
    textAlign: "center",
    color: "#6b7280",
    fontSize: "15px",
    marginBottom: "28px",
  },

  label: {
    display: "block",
    marginBottom: "8px",
    marginTop: "17px",
    color: "#374151",
    fontSize: "14px",
    fontWeight: "700",
  },

  input: {
    width: "100%",
    padding: "13px 14px",
    border:
      "1px solid #d1d5db",
    borderRadius: "9px",
    fontSize: "15px",
    outline: "none",
    boxSizing: "border-box",
    background: "#ffffff",
  },

  textarea: {
    width: "100%",
    padding: "13px 14px",
    border:
      "1px solid #d1d5db",
    borderRadius: "9px",
    fontSize: "15px",
    outline: "none",
    boxSizing: "border-box",
    resize: "vertical",
    fontFamily:
      "Arial, Helvetica, sans-serif",
  },

  loginButton: {
    width: "100%",
    marginTop: "26px",
    padding: "14px",
    border: "none",
    borderRadius: "9px",
    background: "#2563eb",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: "700",
    cursor: "pointer",
  },

  registerButton: {
    width: "100%",
    marginTop: "12px",
    padding: "12px",
    border:
      "1px solid #2563eb",
    borderRadius: "9px",
    background: "#ffffff",
    color: "#2563eb",
    fontSize: "14px",
    fontWeight: "700",
    cursor: "pointer",
  },

  secondaryButton: {
    width: "100%",
    marginTop: "12px",
    padding: "12px",
    border:
      "1px solid #d1d5db",
    borderRadius: "9px",
    background: "#ffffff",
    color: "#374151",
    fontSize: "14px",
    fontWeight: "700",
    cursor: "pointer",
  },

  message: {
    textAlign: "center",
    marginTop: "17px",
    fontWeight: "700",
    fontSize: "14px",
  },

  loginInfo: {
    textAlign: "center",
    marginTop: "20px",
    color: "#9ca3af",
    fontSize: "12px",
  },

  // ====================================================
  // DASHBOARD
  // ====================================================

  dashboard: {
    minHeight: "100vh",
    background: "#f4f7fb",
    fontFamily:
      "Arial, Helvetica, sans-serif",
  },

  header: {
    background: "#ffffff",
    minHeight: "78px",
    padding:
      "14px 40px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    boxShadow:
      "0 2px 12px rgba(0,0,0,0.08)",
    boxSizing: "border-box",
    gap: "20px",
  },

  brandArea: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  headerIcon: {
    fontSize: "34px",
  },

  headerTitle: {
    margin: 0,
    color: "#1f2937",
    fontSize: "23px",
  },

  headerSubtitle: {
    margin:
      "4px 0 0",
    color: "#6b7280",
    fontSize: "12px",
  },

  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },

  headerUser: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    color: "#4b5563",
    fontSize: "13px",
    fontWeight: "600",
  },

  userIcon: {
    fontSize: "16px",
  },

  roleBadge: {
    padding:
      "8px 12px",
    borderRadius: "20px",
    fontSize: "11px",
    fontWeight: "800",
  },

  logoutButton: {
    padding:
      "10px 18px",
    border: "none",
    borderRadius: "8px",
    background: "#dc2626",
    color: "#ffffff",
    fontWeight: "700",
    cursor: "pointer",
  },

  mainContainer: {
    maxWidth: "1150px",
    margin: "0 auto",
    padding:
      "30px 20px",
    boxSizing: "border-box",
  },

  welcomeSection: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    marginBottom: "25px",
  },

  welcomeTitle: {
    margin: 0,
    color: "#111827",
    fontSize: "27px",
  },

  welcomeText: {
    margin:
      "7px 0 0",
    color: "#6b7280",
    fontSize: "14px",
  },

  dateBox: {
    background: "#ffffff",
    padding:
      "12px 18px",
    borderRadius: "10px",
    boxShadow:
      "0 3px 12px rgba(0,0,0,0.06)",
    textAlign: "right",
  },

  dateLabel: {
    color: "#9ca3af",
    fontSize: "10px",
    fontWeight: "800",
  },

  dateValue: {
    color: "#2563eb",
    fontWeight: "800",
    fontSize: "14px",
    marginTop: "3px",
  },

  alert: {
    padding:
      "13px 16px",
    borderRadius: "9px",
    marginBottom: "20px",
    fontWeight: "600",
    textAlign: "center",
    fontSize: "14px",
  },

  // ====================================================
  // STATS
  // ====================================================

  statsGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(4, 1fr)",
    gap: "16px",
    marginBottom: "25px",
  },

  statCard: {
    background: "#ffffff",
    borderRadius: "13px",
    padding: "20px",
    display: "flex",
    alignItems: "center",
    gap: "15px",
    boxShadow:
      "0 4px 15px rgba(0,0,0,0.06)",
  },

  statIcon: {
    fontSize: "29px",
  },

  statLabel: {
    margin: 0,
    color: "#6b7280",
    fontSize: "12px",
  },

  statNumber: {
    margin:
      "5px 0 0",
    color: "#111827",
    fontSize: "25px",
  },

  // ====================================================
  // ADMIN
  // ====================================================

  adminBanner: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    background: "#f5f3ff",
    border:
      "1px solid #ddd6fe",
    borderRadius: "13px",
    padding:
      "18px 20px",
    marginBottom: "25px",
  },

  adminBannerIcon: {
    fontSize: "34px",
  },

  adminBannerTitle: {
    margin: 0,
    color: "#5b21b6",
    fontSize: "19px",
  },

  adminBannerText: {
    margin:
      "5px 0 0",
    color: "#6d28d9",
    fontSize: "14px",
  },

  // ====================================================
  // SECTION
  // ====================================================

  sectionCard: {
    background: "#ffffff",
    borderRadius: "15px",
    padding: "28px",
    marginBottom: "25px",
    boxShadow:
      "0 4px 18px rgba(0,0,0,0.06)",
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    marginBottom: "20px",
  },

  sectionTitle: {
    margin: 0,
    color: "#1f2937",
    fontSize: "21px",
  },

  sectionDescription: {
    margin:
      "5px 0 0",
    color: "#6b7280",
    fontSize: "13px",
  },

  sectionEmoji: {
    fontSize: "32px",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns:
      "1fr 1fr",
    gap: "18px",
  },

  characterInfo: {
    textAlign: "right",
    color: "#9ca3af",
    fontSize: "11px",
    marginTop: "5px",
  },

  submitButton: {
    marginTop: "22px",
    width: "100%",
    padding: "14px",
    border: "none",
    borderRadius: "9px",
    background: "#2563eb",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: "700",
    cursor: "pointer",
  },

  refreshButton: {
    padding:
      "10px 16px",
    border: "none",
    borderRadius: "8px",
    background: "#2563eb",
    color: "#ffffff",
    fontWeight: "700",
    cursor: "pointer",
  },

  // ====================================================
  // FILTERS
  // ====================================================

  filterBox: {
    display: "grid",
    gridTemplateColumns:
      "2fr 1fr 1fr 1fr auto",
    gap: "10px",
    marginBottom: "12px",
  },

  searchInput: {
    width: "100%",
    padding:
      "11px 13px",
    border:
      "1px solid #d1d5db",
    borderRadius: "8px",
    fontSize: "14px",
    boxSizing: "border-box",
    outline: "none",
  },

  filterSelect: {
    width: "100%",
    padding:
      "11px 10px",
    border:
      "1px solid #d1d5db",
    borderRadius: "8px",
    background: "#ffffff",
    fontSize: "13px",
    outline: "none",
  },

  clearButton: {
    padding:
      "10px 15px",
    border:
      "1px solid #d1d5db",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#374151",
    fontWeight: "600",
    cursor: "pointer",
  },

  resultInfo: {
    color: "#6b7280",
    fontSize: "12px",
    marginBottom: "18px",
  },

  // ====================================================
  // COMPLAINT GRID
  // ====================================================

  complaintGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(2, 1fr)",
    gap: "18px",
  },

  complaintCard: {
    border:
      "1px solid #e5e7eb",
    borderRadius: "12px",
    padding: "20px",
    background: "#fafafa",
    transition:
      "transform 0.2s ease",
  },

  complaintHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "10px",
    marginBottom: "15px",
  },

  complaintNumber: {
    color: "#6b7280",
    fontSize: "11px",
    fontWeight: "700",
  },

  complaintCategory: {
    margin:
      "5px 0 0",
    color: "#111827",
    fontSize: "18px",
  },

  statusBadge: {
    padding:
      "6px 10px",
    borderRadius: "20px",
    fontSize: "10px",
    fontWeight: "800",
    whiteSpace: "nowrap",
  },

  pendingBadge: {
    background: "#fef3c7",
    color: "#92400e",
  },

  progressBadge: {
    background: "#dbeafe",
    color: "#1e40af",
  },

  resolvedBadge: {
    background: "#dcfce7",
    color: "#166534",
  },

  // ====================================================
  // STATUS TRACKER
  // ====================================================

  statusTracker: {
    position: "relative",
    display: "flex",
    justifyContent: "space-between",
    margin:
      "22px 5px 25px",
  },

  trackerLine: {
    position: "absolute",
    top: "16px",
    left: "15%",
    right: "15%",
    height: "2px",
    background: "#d1d5db",
    zIndex: 0,
  },

  trackerItem: {
    position: "relative",
    zIndex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
    width: "33%",
  },

  trackerCircle: {
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "14px",
    background: "#ffffff",
    border:
      "2px solid #d1d5db",
    boxSizing: "border-box",
  },

  trackerActive: {
    border:
      "2px solid #2563eb",
    background: "#eff6ff",
  },

  trackerInactive: {
    opacity: 0.65,
  },

  trackerLabel: {
    fontSize: "10px",
    color: "#4b5563",
    textAlign: "center",
  },

  // ====================================================
  // DETAILS
  // ====================================================

  complaintDetails: {
    color: "#4b5563",
    fontSize: "13px",
    lineHeight: "1.6",
  },

  complaintDetails : {
    margin:
      "6px 0",
  },

  detailsButton: {
    width: "100%",
    marginTop: "14px",
    padding: "10px",
    border:
      "1px solid #2563eb",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#2563eb",
    fontWeight: "700",
    cursor: "pointer",
  },

  cardActions: {
    display: "flex",
    gap: "10px",
    marginTop: "12px",
  },

  statusSelect: {
    flex: 1,
    padding: "9px",
    border:
      "1px solid #d1d5db",
    borderRadius: "7px",
    background: "#ffffff",
    fontSize: "12px",
  },

  deleteButton: {
    padding:
      "9px 13px",
    border: "none",
    borderRadius: "7px",
    background: "#dc2626",
    color: "#ffffff",
    fontWeight: "700",
    cursor: "pointer",
  },

  // ====================================================
  // EMPTY
  // ====================================================

  emptyState: {
    textAlign: "center",
    padding:
      "45px 20px",
    color: "#6b7280",
  },

  emptyIcon: {
    fontSize: "45px",
  },

  loadingIcon: {
    fontSize: "35px",
  },

  emptyTitle: {
    color: "#374151",
    marginBottom: "5px",
  },

  emptyText: {
    margin: 0,
  },

  emptyButton: {
    marginTop: "15px",
    padding:
      "10px 18px",
    border: "none",
    borderRadius: "8px",
    background: "#2563eb",
    color: "#ffffff",
    fontWeight: "700",
    cursor: "pointer",
  },

  // ====================================================
  // MODAL
  // ====================================================

  modalOverlay: {
    position: "fixed",
    inset: 0,
    background:
      "rgba(15,23,42,0.55)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    zIndex: 1000,
    boxSizing: "border-box",
  },

  modalCard: {
    width: "650px",
    maxWidth: "100%",
    maxHeight: "90vh",
    overflowY: "auto",
    background: "#ffffff",
    borderRadius: "18px",
    padding: "28px",
    boxSizing: "border-box",
    boxShadow:
      "0 25px 60px rgba(0,0,0,0.25)",
  },

  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "20px",
    marginBottom: "20px",
  },

  modalTitle: {
    margin:
      "5px 0 0",
    color: "#111827",
    fontSize: "25px",
  },

  closeButton: {
    width: "34px",
    height: "34px",
    border: "none",
    borderRadius: "50%",
    background: "#f3f4f6",
    color: "#374151",
    fontSize: "17px",
    cursor: "pointer",
  },

  modalStatus: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding:
      "13px 15px",
    background: "#f9fafb",
    borderRadius: "9px",
    marginBottom: "20px",
    color: "#6b7280",
    fontSize: "13px",
    fontWeight: "600",
  },
      modalTracker: {
    display: "flex",
    justifyContent: "space-between",
    margin:
      "20px 0 25px",
  },

  modalStep: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "7px",
    fontSize: "12px",
    fontWeight: "600",
    color: "#374151",
  },

  modalStepCircle: {
    width: "34px",
    height: "34px",
    borderRadius: "50%",
    background: "#eff6ff",
    color: "#2563eb",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "800",
  },

  modalDetails: {
    borderTop:
      "1px solid #e5e7eb",
    paddingTop: "15px",
  },

  detailRow: { 
    display: "flex",
    justifyContent: "space-between",
    gap: "20px",
    padding:
      "11px 0",
    borderBottom:
      "1px solid #f3f4f6",
    fontSize: "13px",
    color: "#6b7280",
  },

  descriptionBox: {
    marginTop: "18px",
    padding: "15px",
    background: "#f9fafb",
    borderRadius: "10px",
    color: "#374151",
    fontSize: "13px",
  },

  modalActions: {
    display: "flex",
    gap: "10px",
    marginTop: "22px",
  },

  // ====================================================
  // FOOTER
  // ====================================================

  footer: {
    textAlign: "center",
    padding: "25px",
    color: "#9ca3af",
    fontSize: "12px",
  },
};

export default App;