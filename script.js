// Function to get the current user from localStorage
function getLoggedInUser() {
  const userRole = localStorage.getItem('loggedInUser');
  if (userRole === "student") {
    return { role: "student", id: "1", name: "Rahul" };
  } else if (userRole === "tutor") {
    return { role: "tutor", id: "2", name: "Ms. Priya" };
  }
  return null;
}

// Function to handle logout
function handleLogout() {
  localStorage.removeItem('loggedInUser');
  window.location.href = "login.html";
}

// Function to update the page based on user role
function updatePageForUser(user) {
  const tutorList = document.getElementById("tutor-list");
  const studentList = document.getElementById("student-list");
  const sessionList = document.getElementById("session-list");
  const containerTitle = document.querySelector(".container h2");

  if (user && user.role === "student") {
    if (sessionList) {
      containerTitle.textContent = "My Upcoming Sessions";
      loadSessions(user.id, "student");
    }
    if (tutorList) {
      containerTitle.textContent = "Available Tutors";
      loadTutors();
    }
    if (studentList) {
      studentList.innerHTML = "<p>Student list is hidden for this view.</p>";
      containerTitle.textContent = "Tutors";
    }
  } else if (user && user.role === "tutor") {
    if (sessionList) {
      containerTitle.textContent = "My Upcoming Sessions";
      loadSessions(user.id, "tutor");
    }
    if (tutorList) {
      tutorList.innerHTML = "<p>Tutor list is hidden for this view.</p>";
      containerTitle.textContent = "My Sessions";
    }
    if (studentList) {
      studentList.innerHTML = "<p>Student list is hidden for this view.</p>";
      containerTitle.textContent = "My Sessions";
    }
  } else {
    if (tutorList) loadTutors();
    if (studentList) loadStudents();
    if (sessionList) loadSessions();
  }
}

// Fetch and display tutors
function loadTutors() {
  fetch("http://localhost:3000/tutors")
    .then(res => res.json())
    .then(data => {
      const list = document.getElementById("tutor-list");
      if (!list) return;
      list.innerHTML = "";
      data.forEach(tutor => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = `book.html?tutorId=${tutor.id}`;
        a.textContent = `${tutor.name} - Subject: ${tutor.subject}`;
        li.appendChild(a);
        list.appendChild(li);
      });
    })
    .catch(() => {
      document.getElementById("tutor-list").innerHTML = "<li>Failed to load tutors</li>";
    });
}

// Fetch and display students
function loadStudents() {
  fetch("http://localhost:3000/students")
    .then(res => res.json())
    .then(data => {
      const list = document.getElementById("student-list");
      if (!list) return;
      list.innerHTML = "";
      data.forEach(student => {
        const li = document.createElement("li");
        li.textContent = `${student.name} - Grade: ${student.grade}`;
        list.appendChild(li);
      });
    })
    .catch(() => {
      document.getElementById("student-list").innerHTML = "<li>Failed to load students</li>";
    });
}

// Fetch and display sessions
function loadSessions(userId = null, role = null) {
  Promise.all([
    fetch("http://localhost:3000/sessions").then(res => res.json()),
    fetch("http://localhost:3000/students").then(res => res.json()),
    fetch("http://localhost:3000/tutors").then(res => res.json())
  ])
    .then(([sessions, students, tutors]) => {
      const list = document.getElementById("session-list");
      if (!list) return;

      let filteredSessions = sessions;
      if (userId && role === "student") {
        filteredSessions = sessions.filter(session => session.studentId == userId);
      } else if (userId && role === "tutor") {
        filteredSessions = sessions.filter(session => session.tutorId == userId);
      }

      list.innerHTML = "";
      if (filteredSessions.length === 0) {
        const li = document.createElement("li");
        li.textContent = "No sessions found.";
        list.appendChild(li);
        return;
      }

      filteredSessions.forEach(session => {
        const student = students.find(s => s.id == session.studentId);
        const tutor = tutors.find(t => t.id == session.tutorId);
        const li = document.createElement("li");
        const studentToDisplay = session.studentName || student?.name || "Unknown";
        const subjectToDisplay = session.subject || tutor?.subject || "Unknown";
        li.textContent = `Session: ${studentToDisplay} with ${tutor?.name || "Unknown"} for ${subjectToDisplay} on ${session.date} ${session.time || ""}`;
        list.appendChild(li);
      });
    })
    .catch(() => {
      document.getElementById("session-list").innerHTML = "<li>Failed to load sessions</li>";
    });
}

// Populate dropdowns for booking form
function populateDropdowns() {
  const urlParams = new URLSearchParams(window.location.search);
  const selectedTutorId = urlParams.get('tutorId');

  const studentSelect = document.getElementById("student");
  if (studentSelect) {
    const user = getLoggedInUser();
    if (user && user.role === "student") {
      studentSelect.value = user.name;
    }
  }

  fetch("http://localhost:3000/tutors")
    .then(res => res.json())
    .then(tutors => {
      const tutorSelect = document.getElementById("tutor");
      if (!tutorSelect) return;
      tutorSelect.innerHTML = "";
      tutors.forEach(t => {
        const option = document.createElement("option");
        option.value = t.id;
        option.textContent = t.name;
        if (selectedTutorId && t.id == selectedTutorId) {
          option.selected = true;
        }
        tutorSelect.appendChild(option);
      });
    });
}

// Handle booking form submission
function setupBookingForm() {
  const bookingForm = document.getElementById("booking-form");
  if (!bookingForm) return;

  bookingForm.addEventListener("submit", function(e) {
    e.preventDefault();

    const studentName = document.getElementById("student").value;
    const tutorId = document.getElementById("tutor").value;
    const subject = document.getElementById("subject").value;
    const date = document.getElementById("date").value;
    const time = document.getElementById("time")?.value || "";

    const newSession = {
      studentId: `new-${new Date().getTime()}`,
      studentName: studentName,
      tutorId: +tutorId,
      date: date,
      time: time,
      subject: subject
    };

    fetch("http://localhost:3000/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newSession)
    })
    .then(res => res.json())
    .then(() => {
      alert("Session booked!");
      bookingForm.reset();
      const user = getLoggedInUser();
      if (user) {
        loadSessions(user.id, user.role);
      } else {
        loadSessions();
      }
    })
    .catch(() => alert("Failed to book session."));
  });
}

// Function to handle signup form submission (Student)
function setupSignupForm() {
  const signupForm = document.getElementById("signupForm");
  if (!signupForm) return;

  signupForm.addEventListener("submit", function(e) {
    e.preventDefault();
    
    // Immediate alert and redirect
    localStorage.setItem('loggedInUser', 'student');
    alert("Sign-up successful! You are now logged in.");
    window.location.href = "index.html";

    const name = document.getElementById("name").value;
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    const newUser = {
      id: `user-${new Date().getTime()}`,
      name: name,
      username: username,
      password: password,
      role: "student"
    };

    fetch("http://localhost:3000/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser)
    })
    .then(res => res.json())
    .then(() => {
      // This part will now run silently in the background
    })
    .catch(() => console.error("Sign-up failed. Server error."));
  });
}

// New function to handle tutor signup form submission
function setupTutorSignupForm() {
  const tutorSignupForm = document.getElementById("tutorSignupForm");
  if (!tutorSignupForm) return;

  tutorSignupForm.addEventListener("submit", function(e) {
    e.preventDefault();

    // Immediate alert and redirect
    alert("Registration successful! You are now logged in.");
    window.location.href = "index.html";
    
    const name = document.getElementById("name").value;
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const subject = document.getElementById("subject").value;

    const newTutor = {
      id: `tutor-${new Date().getTime()}`,
      name: name,
      username: username,
      password: password,
      subject: subject
    };

    fetch("http://localhost:3000/tutors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newTutor)
    })
    .then(res => res.json())
    .then(() => {
      localStorage.setItem('loggedInUser', 'tutor');
    })
    .catch(() => {
        // This catch block will still run in the background if the server fails
        console.error("Registration failed. Server error.");
    });
  });
}

// Wait for the DOM to be fully loaded
document.addEventListener("DOMContentLoaded", function() {
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", handleLogout);
  }

  const user = getLoggedInUser();
  if (user) {
    updatePageForUser(user);
    if (user.role === "student") {
        populateDropdowns();
    }
  } else {
    loadTutors();
    loadStudents();
    loadSessions();
    populateDropdowns();
  }
  setupBookingForm();
  setupSignupForm();
  setupTutorSignupForm();
});