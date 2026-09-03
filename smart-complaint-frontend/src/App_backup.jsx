import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API_URL = "http://localhost:8081";

// =====================================================
// JWT ROLE
// =====================================================

function getRoleFromToken(token) {
  try {
    if (!token) return null;

    const payload = JSON.parse(
      atob(
        token
          .split(".")[1]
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

// =====================================================
// NORMALIZE ROLE
// =====================================================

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

// =====================================================
// APP
// =====================================================

function App() {
  // =====================================================
  // AUTH
  // =====================================================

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

  // =====================================================
  // LOGIN / REGISTER
  // =====================================================

  const [showRegister, setShowRegister] = useState(false);

  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] =
    useState("");

  const [loading, setLoading] = useState(false);
  const [registerLoading, setRegisterLoading] =
    useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] =
    useState("success");

  // =====================================================
  // COMPLAINTS
  // =====================================================

  const [complaints, setComplaints] = useState([]);
  const [complaintLoading, setComplaintLoading] =
    useState(false);

  // =====================================================
  // CREATE COMPLAINT
  // =====================================================

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");

  // =====================================================
  // UX FILTERS
  // =====================================================

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState("ALL");

  const [categoryFilter, setCategoryFilter] =
    useState("ALL");

  const [sortOrder, setSortOrder] =
    useState("NEWEST");

  // =====================================================
  // MESSAGE
  // =====================================================

  const showMessage = (
    text,
    type = "success"
  ) => {
    setMessage(text);
    setMessageType(type);

    setTimeout(() => {
      setMessage("");
    }, 3000);
  };

  // =====================================================
  // LOGIN
  // =====================================================

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const response = await axios.post(
        `${API_URL}/auth/login`,
        {
          email: email,
          password: password,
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

      localStorage.setItem("token", token);

      let userRole =
        response.data?.role ||
        response.data?.user?.role ||
        response.data?.userRole;

      if (!userRole) {
        userRole = getRoleFromToken(token);
      }

      userRole = normalizeRole(userRole);

      console.log(
        "Logged in Role:",
        userRole
      );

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
        `Login successful! Role: ${userRole}`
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

  // =====================================================
  // REGISTER
  // =====================================================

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
          role: "CUSTOMER",
        }
      );

      showMessage(
        "Registration successful! Please login."
      );

      setRegisterName("");
      setRegisterEmail("");
      setRegisterPassword("");

      setShowRegister(false);
    } catch (error) {
      console.error(
        "Register Error:",
        error
      );

      if (error.response) {
        showMessage(
          error.response.data?.message ||
            "Registration failed.",
          "error"
        );
      } else {
        showMessage(
          "Unable to connect to the server.",
          "error"
        );
      }
    } finally {
      setRegisterLoading(false);
    }
  };

  // =====================================================
  // FETCH COMPLAINTS
  // =====================================================

  const fetchComplaints = async () => {
    const token =
      localStorage.getItem("token");

    if (!token) {
      return;
    }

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

      console.log(
        "Complaints API:",
        response.data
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

  // =====================================================
  // LOAD DASHBOARD
  // =====================================================

  useEffect(() => {
    if (loggedIn) {
      fetchComplaints();
    }
  }, [loggedIn]);

  // =====================================================
  // VISIBLE COMPLAINTS
  // =====================================================

  const visibleComplaints = useMemo(() => {
    let data = [...complaints];

    // CUSTOMER = OWN COMPLAINTS
    if (role !== "ADMIN") {
      data = data.filter(
        (complaint) =>
          String(
            complaint.email || ""
          ).toLowerCase() ===
          String(
            email || ""
          ).toLowerCase()
      );
    }

    // SEARCH
    if (search.trim()) {
      const query =
        search.toLowerCase().trim();

      data = data.filter(
        (complaint) =>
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
          String(
            complaint.status || "PENDING"
          ).toUpperCase() ===
          statusFilter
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
      const idA = Number(a.id) || 0;
      const idB = Number(b.id) || 0;

      if (sortOrder === "OLDEST") {
        return idA - idB;
      }

      return idB - idA;
    });

    return data;
  }, [
    complaints,
    role,
    email,
    search,
    statusFilter,
    categoryFilter,
    sortOrder,
  ]);

  // =====================================================
  // CREATE COMPLAINT
  // =====================================================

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

    try {
      await axios.post(
        `${API_URL}/complaints`,
        {
          name: name,
          email: email,
          category: category,
          description: description,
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
        "Complaint submitted successfully!"
      );

      setName("");
      setCategory("");
      setDescription("");

      fetchComplaints();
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
    }
  };

  // =====================================================
  // UPDATE STATUS
  // =====================================================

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

    if (!token) {
      showMessage(
        "Please login first.",
        "error"
      );
      return;
    }

    try {
      await axios.put(
        `${API_URL}/complaints/${id}`,
        {
          status: status,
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

      fetchComplaints();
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

  // =====================================================
  // DELETE
  // =====================================================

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

    const token =
      localStorage.getItem("token");

    if (!token) {
      showMessage(
        "Please login first.",
        "error"
      );
      return;
    }

    const confirmed =
      window.confirm(
        "Are you sure you want to delete this complaint?"
      );

    if (!confirmed) {
      return;
    }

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

      fetchComplaints();
    } catch (error) {
      console.error(
        "Delete Complaint Error:",
        error
      );

      showMessage(
        error.response?.data?.message ||
          "Unable to delete complaint.",
        "error"
      );
    }
  };

  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("role");

    setLoggedIn(false);
    setComplaints([]);

    setEmail("");
    setPassword("");

    setName("");
    setCategory("");
    setDescription("");

    setSearch("");
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
    setSortOrder("NEWEST");

    setRole("CUSTOMER");

    setMessage("");
  };

  // =====================================================
  // DASHBOARD COUNTS
  // =====================================================

  const dashboardComplaints =
    role === "ADMIN"
      ? complaints
      : complaints.filter(
          (complaint) =>
            String(
              complaint.email || ""
            ).toLowerCase() ===
            String(
              email || ""
            ).toLowerCase()
        );

  const totalComplaints =
    dashboardComplaints.length;

  const pendingComplaints =
    dashboardComplaints.filter(
      (c) =>
        String(
          c.status || "PENDING"
        ).toUpperCase() ===
        "PENDING"
    ).length;

  const progressComplaints =
    dashboardComplaints.filter(
      (c) =>
        String(
          c.status || ""
        ).toUpperCase() ===
        "IN_PROGRESS"
    ).length;

  const resolvedComplaints =
    dashboardComplaints.filter(
      (c) =>
        String(
          c.status || ""
        ).toUpperCase() ===
        "RESOLVED"
    ).length;

  // =====================================================
  // CLEAR FILTERS
  // =====================================================

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
    setSortOrder("NEWEST");
  };

  // =====================================================
  // LOGIN / REGISTER PAGE
  // =====================================================

  if (!loggedIn) {
    return (
      <div style={styles.loginPage}>
        <div style={styles.loginCard}>

          <div style={styles.logoCircle}>
            🛡️
          </div>

          {!showRegister ? (
            <>
              <h1 style={styles.loginTitle}>
                Smart Complaint Portal
              </h1>

              <p style={styles.loginSubtitle}>
                Login to manage your complaints
              </p>

              <form onSubmit={handleLogin}>

                <label style={styles.label}>
                  Email Address
                </label>

                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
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
                    setPassword(e.target.value)
                  }
                  required
                  style={styles.input}
                />

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    ...styles.loginButton,
                    opacity: loading
                      ? 0.7
                      : 1,
                  }}
                >
                  {loading
                    ? "Logging in..."
                    : "Login"}
                </button>

              </form>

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

              <div style={styles.registerArea}>

                <span
                  style={styles.registerText}
                >
                  Don't have an account?
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setShowRegister(true);
                    setMessage("");
                  }}
                  style={styles.registerButton}
                >
                  Register
                </button>

              </div>

              <p style={styles.loginInfo}>
                Your account role will be
                detected automatically.
              </p>
            </>
          ) : (
            <>
              <h1 style={styles.loginTitle}>
                Create Account
              </h1>

              <p style={styles.loginSubtitle}>
                Register for Smart Complaint
                Portal
              </p>

              <form onSubmit={handleRegister}>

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
                  disabled={registerLoading}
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

              </form>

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

              <div style={styles.registerArea}>

                <span
                  style={styles.registerText}
                >
                  Already have an account?
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setShowRegister(false);
                    setMessage("");
                  }}
                  style={styles.registerButton}
                >
                  Back to Login
                </button>

              </div>
            </>
          )}

        </div>
      </div>
    );
  }

  // =====================================================
  // DASHBOARD
  // =====================================================

  return (
    <div style={styles.dashboard}>

      {/* HEADER */}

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

      {/* MAIN */}

      <main style={styles.mainContainer}>

        {/* WELCOME */}

        <div style={styles.welcomeSection}>

          <div>

            <h2 style={styles.welcomeTitle}>
              {role === "ADMIN"
                ? "Admin Dashboard 🛡️"
                : "Welcome back! 👋"}
            </h2>

            <p style={styles.welcomeText}>
              {role === "ADMIN"
                ? "Manage and monitor all complaints."
                : "Manage and track your complaints from one place."}
            </p>

          </div>

          <div style={styles.userBox}>

            <div style={styles.userEmail}>
              {email}
            </div>

            <div
              style={{
                ...styles.smallRole,
                color:
                  role === "ADMIN"
                    ? "#7c3aed"
                    : "#2563eb",
              }}
            >
              {role}
            </div>

          </div>

        </div>

        {/* MESSAGE */}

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

        {/* STATS */}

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

        {/* ADMIN PANEL */}

        {role === "ADMIN" && (
          <section style={styles.adminBanner}>

            <div style={styles.adminBannerIcon}>
              🛡️
            </div>

            <div>

              <h2
                style={styles.adminBannerTitle}
              >
                Admin Control Panel
              </h2>

              <p
                style={styles.adminBannerText}
              >
                You have administrator access.
                You can view, update and delete
                all complaints.
              </p>

            </div>

          </section>
        )}

        {/* CREATE COMPLAINT */}

        {role !== "ADMIN" && (
          <section style={styles.sectionCard}>

            <div style={styles.sectionHeader}>

              <div>

                <h2 style={styles.sectionTitle}>
                  Submit a Complaint
                </h2>

                <p
                  style={
                    styles.sectionDescription
                  }
                >
                  Tell us about your issue and we
                  will help resolve it.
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
                      setName(e.target.value)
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

              <button
                type="submit"
                style={styles.submitButton}
              >
                Submit Complaint
              </button>

            </form>

          </section>
        )}

        {/* COMPLAINT LIST */}

        <section style={styles.sectionCard}>

          <div style={styles.sectionHeader}>

            <div>

              <h2 style={styles.sectionTitle}>
                {role === "ADMIN"
                  ? "All Complaints"
                  : "My Complaints"}
              </h2>

              <p
                style={
                  styles.sectionDescription
                }
              >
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

          {/* FILTERS */}

          <div style={styles.filterBox}>

            <input
              type="text"
              placeholder="🔎 Search complaints..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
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

          {/* RESULT INFO */}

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

          {/* LOADING */}

          {complaintLoading ? (
            <div style={styles.emptyState}>

              <div style={styles.loadingIcon}>
                ⏳
              </div>

              <h3>
                Loading complaints...
              </h3>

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
                Try changing your filters or
                search.
              </p>

            </div>

          ) : (

            <div style={styles.complaintGrid}>

              {visibleComplaints.map(
                (complaint) => {

                  const status =
                    String(
                      complaint.status ||
                        "PENDING"
                    ).toUpperCase();

                  return (
                    <div
                      key={complaint.id}
                      style={
                        styles.complaintCard
                      }
                    >

                      {/* COMPLAINT HEADER */}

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
                          {status}
                        </span>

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

      {/* FOOTER */}

      <footer style={styles.footer}>
        Smart Complaint Portal • Phase 3
        • Role Based Complaint Management
      </footer>

    </div>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = {

  // =====================================================
  // LOGIN
  // =====================================================

  loginPage: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#f4f7fb",
    padding: "20px",
    boxSizing: "border-box",
    fontFamily:
      "Arial, Helvetica, sans-serif",
  },

  loginCard: {
    width: "450px",
    maxWidth: "100%",
    padding: "45px",
    background: "#ffffff",
    borderRadius: "20px",
    boxShadow:
      "0 15px 40px rgba(0,0,0,0.12)",
    boxSizing: "border-box",
  },

  logoCircle: {
    width: "75px",
    height: "75px",
    margin: "0 auto 18px",
    borderRadius: "50%",
    background: "#e8f0ff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "38px",
  },

  loginTitle: {
    textAlign: "center",
    margin: "0 0 10px",
    color: "#1f2937",
    fontSize: "30px",
    fontWeight: "700",
  },

  loginSubtitle: {
    textAlign: "center",
    color: "#6b7280",
    fontSize: "16px",
    marginBottom: "30px",
  },

  label: {
    display: "block",
    marginBottom: "8px",
    marginTop: "18px",
    color: "#374151",
    fontSize: "15px",
    fontWeight: "600",
  },

  input: {
    width: "100%",
    padding: "13px 14px",
    border: "1px solid #d1d5db",
    borderRadius: "9px",
    fontSize: "16px",
    outline: "none",
    boxSizing: "border-box",
    background: "#ffffff",
  },

  textarea: {
    width: "100%",
    padding: "13px 14px",
    border: "1px solid #d1d5db",
    borderRadius: "9px",
    fontSize: "16px",
    outline: "none",
    boxSizing: "border-box",
    resize: "vertical",
    fontFamily:
      "Arial, Helvetica, sans-serif",
  },

  loginButton: {
    width: "100%",
    marginTop: "28px",
    padding: "14px",
    border: "none",
    borderRadius: "9px",
    background: "#2563eb",
    color: "#ffffff",
    fontSize: "17px",
    fontWeight: "700",
    cursor: "pointer",
  },

  message: {
    textAlign: "center",
    marginTop: "18px",
    fontWeight: "600",
  },

  registerArea: {
    marginTop: "22px",
    textAlign: "center",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "7px",
    flexWrap: "wrap",
  },

  registerText: {
    color: "#6b7280",
    fontSize: "14px",
  },

  registerButton: {
    border: "none",
    background: "transparent",
    color: "#2563eb",
    fontSize: "14px",
    fontWeight: "700",
    cursor: "pointer",
    padding: "4px",
  },

  loginInfo: {
    textAlign: "center",
    marginTop: "22px",
    color: "#9ca3af",
    fontSize: "13px",
  },

  // =====================================================
  // DASHBOARD
  // =====================================================

  dashboard: {
    minHeight: "100vh",
    background: "#f4f7fb",
    fontFamily:
      "Arial, Helvetica, sans-serif",
  },

  header: {
    background: "#ffffff",
    minHeight: "78px",
    padding: "15px 40px",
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
    fontSize: "24px",
  },

  headerSubtitle: {
    margin: "4px 0 0",
    color: "#6b7280",
    fontSize: "13px",
  },

  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  roleBadge: {
    padding: "8px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "700",
  },

  logoutButton: {
    padding: "10px 20px",
    border: "none",
    borderRadius: "8px",
    background: "#dc2626",
    color: "#ffffff",
    fontWeight: "700",
    cursor: "pointer",
  },

  mainContainer: {
    maxWidth: "1100px",
    margin: "0 auto",
    padding: "30px 20px",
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
    margin: "7px 0 0",
    color: "#6b7280",
  },

  userBox: {
    background: "#ffffff",
    padding: "10px 15px",
    borderRadius: "8px",
    boxShadow:
      "0 3px 12px rgba(0,0,0,0.06)",
    textAlign: "right",
  },

  userEmail: {
    color: "#2563eb",
    fontWeight: "600",
  },

  smallRole: {
    fontSize: "11px",
    fontWeight: "700",
    marginTop: "3px",
  },

  alert: {
    padding: "13px 16px",
    borderRadius: "9px",
    marginBottom: "20px",
    fontWeight: "600",
    textAlign: "center",
  },

  // =====================================================
  // STATS
  // =====================================================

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
    fontSize: "30px",
  },

  statLabel: {
    margin: 0,
    color: "#6b7280",
    fontSize: "13px",
  },

  statNumber: {
    margin: "5px 0 0",
    color: "#111827",
    fontSize: "25px",
  },

  // =====================================================
  // ADMIN
  // =====================================================

  adminBanner: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    background: "#f5f3ff",
    border: "1px solid #ddd6fe",
    borderRadius: "13px",
    padding: "18px 20px",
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
    margin: "5px 0 0",
    color: "#6d28d9",
    fontSize: "14px",
  },

  // =====================================================
  // SECTION
  // =====================================================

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
    margin: "5px 0 0",
    color: "#6b7280",
    fontSize: "14px",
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

  submitButton: {
    marginTop: "25px",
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
    padding: "10px 16px",
    border: "none",
    borderRadius: "8px",
    background: "#2563eb",
    color: "#ffffff",
    fontWeight: "700",
    cursor: "pointer",
  },

  // =====================================================
  // FILTER
  // =====================================================

  filterBox: {
    display: "grid",
    gridTemplateColumns:
      "2fr 1fr 1fr 1fr auto",
    gap: "10px",
    marginBottom: "12px",
  },

  searchInput: {
    width: "100%",
    padding: "11px 13px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    fontSize: "14px",
    boxSizing: "border-box",
    outline: "none",
  },

  filterSelect: {
    width: "100%",
    padding: "11px 10px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    background: "#ffffff",
    fontSize: "14px",
    outline: "none",
  },

  clearButton: {
    padding: "10px 15px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#374151",
    fontWeight: "600",
    cursor: "pointer",
  },

  resultInfo: {
    color: "#6b7280",
    fontSize: "13px",
    marginBottom: "18px",
  },

  // =====================================================
  // COMPLAINTS
  // =====================================================

  complaintGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(2, 1fr)",
    gap: "18px",
  },

  complaintCard: {
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    padding: "20px",
    background: "#fafafa",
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
    fontSize: "12px",
    fontWeight: "600",
  },

  complaintCategory: {
    margin: "5px 0 0",
    color: "#111827",
    fontSize: "18px",
  },

  statusBadge: {
    padding: "6px 10px",
    borderRadius: "20px",
    fontSize: "11px",
    fontWeight: "700",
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

  complaintDetails: {
    color: "#4b5563",
    fontSize: "14px",
    lineHeight: "1.5",
  },

  cardActions: {
    display: "flex",
    gap: "10px",
    marginTop: "18px",
  },

  statusSelect: {
    flex: 1,
    padding: "9px",
    border: "1px solid #d1d5db",
    borderRadius: "7px",
    background: "#ffffff",
    fontSize: "13px",
  },

  deleteButton: {
    padding: "9px 13px",
    border: "none",
    borderRadius: "7px",
    background: "#dc2626",
    color: "#ffffff",
    fontWeight: "700",
    cursor: "pointer",
  },

  // =====================================================
  // EMPTY
  // =====================================================

  emptyState: {
    textAlign: "center",
    padding: "45px 20px",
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

  // =====================================================
  // FOOTER
  // =====================================================

  footer: {
    textAlign: "center",
    padding: "20px",
    color: "#9ca3af",
    fontSize: "13px",
  },
};

export default App;