// State Management
const state = {
  appointments: [],
  filters: {
    patientQuery: '',
    doctorQuery: '',
    dateFrom: '',
    dateTo: ''
  },

  calendar: {
  year: new Date().getFullYear(),
  month: new Date().getMonth(),
  day: new Date().getDate()
},
  currentView: 'dashboard',
  editingId: null
};

// localStorage keys
const STORAGE_KEY = 'appointments';
const DOCTORS_DEFAULT = [
  { id: 1, name: 'James Marry' },
  { id: 2, name: 'Dr. Sarah Johnson' },
  { id: 3, name: 'Dr. Ahmed Khan' },
  { id: 4, name: 'Dr. Emily Davis' }
];

// Initialize App
function init() {
  loadAppointments();

  // Restore the last opened view (Dashboard or Calendar)
  const savedView = localStorage.getItem("currentView");
  if (savedView) {
    state.currentView = savedView;
  }

  setupEventListeners();
  renderView();
}

// ===== Storage =====
function loadAppointments() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    state.appointments = data ? JSON.parse(data) : [];
  } catch (error) {
    console.warn('localStorage unavailable, using in-memory only:', error);
    state.appointments = [];
  }
}

function saveAppointments() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.appointments));
  } catch (error) {
    console.warn('Failed to save appointments:', error);
  }
}

// ===== Event Listeners =====
function setupEventListeners() {
  // Header
  document.getElementById('bookAppointmentBtn').addEventListener('click', () => openModal('create'));
  document.getElementById('sidebarToggle').addEventListener('click', toggleSidebar);

  // Sidebar Navigation
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const view = e.currentTarget.dataset.view;
      switchView(view);
    });
  });

  // Dashboard Filters
  document.getElementById('patientSearchInput').addEventListener('input', (e) => {
    state.filters.patientQuery = e.target.value.toLowerCase();
  });

  document.getElementById('doctorSearchInput').addEventListener('input', (e) => {
    state.filters.doctorQuery = e.target.value.toLowerCase();
  });

  document.getElementById('dateFromInput').addEventListener('change', (e) => {
    state.filters.dateFrom = e.target.value;
  });

  document.getElementById('dateToInput').addEventListener('change', (e) => {
    state.filters.dateTo = e.target.value;
  });

  document.getElementById('filterUpdateBtn').addEventListener('click', () => {
    renderDashboard();
  });

  // Calendar Controls
  document.getElementById('prevMonthBtn').addEventListener('click', () => {
    state.calendar.month--;
    if (state.calendar.month < 0) {
      state.calendar.month = 11;
      state.calendar.year--;
    }
    renderCalendar();
  });

  document.getElementById('nextMonthBtn').addEventListener('click', () => {
    state.calendar.month++;
    if (state.calendar.month > 11) {
      state.calendar.month = 0;
      state.calendar.year++;
    }
    renderCalendar();
  });

  document.getElementById('todayBtn').addEventListener('click', () => {
    const today = new Date();
    state.calendar.year = today.getFullYear();
    state.calendar.month = today.getMonth();
    renderCalendar();
  });

  // Month Default

document.getElementById("monthSelect").addEventListener("change", (e) => {
  if (e.target.value === "") {
    return;
  }
  state.calendar.month = Number(e.target.value);
  renderCalendar();
});

  // Modal
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  document.getElementById('modalCancelBtn').addEventListener('click', closeModal);
  document.getElementById('appointmentForm').addEventListener('submit', handleFormSubmit);
}

// ===== View Management =====
function switchView(view) {
  state.currentView = view;
  localStorage.setItem("currentView", view);

  // Update nav active state
  // Update nav active state
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });

  // Hide/show view sections
  document.querySelectorAll('.view').forEach(section => {
    section.style.display = section.dataset.view === view ? 'block' : 'none';
  });

  // Close sidebar on mobile if open
  const sidebar = document.getElementById('sidebar');
  if (window.innerWidth < 768) {
    sidebar.classList.remove('active');
  }

  // Render appropriate view
  renderView();
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const container = document.querySelector('.app-container');
  const toggleBtn = document.getElementById('sidebarToggle');

  sidebar.classList.toggle('collapsed');
  container.classList.toggle('sidebar-collapsed');

  // Update button text based on state
    if (sidebar.classList.contains('collapsed')) {
    toggleBtn.innerHTML = '<img src="images/chevrons-right.png" alt="">';
  } else {
    toggleBtn.innerHTML = '<img src="images/chevrons-left.png" alt="">';
  }
}


function renderView() {

  // Update active sidebar button
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === state.currentView);
  });

  // Show the correct section
  document.querySelectorAll('.view').forEach(section => {
    section.style.display =
      section.dataset.view === state.currentView ? 'block' : 'none';
  });

  // Render the selected view
  if (state.currentView === 'dashboard') {
    renderDashboard();
  } else {
    renderCalendar();
  }
}

// ===== Dashboard Rendering =====
function renderDashboard() {
  const filtered = getFilteredAppointments();
  const tbody = document.getElementById('appointmentTableBody');
  tbody.innerHTML = '';

  if (filtered.length === 0) {
    // Add empty rows to match Figma design
    for (let i = 0; i < 5; i++) {
      const row = document.createElement('tr');
      row.classList.add('empty-row');
      row.innerHTML = `
        <td>&nbsp;</td>
        <td>&nbsp;</td>
        <td>&nbsp;</td>
        <td>&nbsp;</td>
        <td>&nbsp;</td>
        <td>&nbsp;</td>
        <td>&nbsp;</td>
      `;
      tbody.appendChild(row);
    }
    return;
  }

  filtered.forEach(apt => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${escapeHtml(apt.patientName)}</td>
      <td>${escapeHtml(apt.doctorName)}</td>
      <td>${escapeHtml(apt.hospitalName)}</td>
      <td>${escapeHtml(apt.specialty)}</td>
      <td>${formatDate(apt.date)}</td>
      <td>${formatTime(apt.time)}</td>
      <td>
        <div class="action-icons">
          <button class="action-btn edit" title="Edit" data-id="${apt.id}">
            <img src="images/pen-line.png" alt="Edit">
          </button>
          <button class="action-btn delete" title="Delete" data-id="${apt.id}">
          <img src="images/trash-2.png" alt="Delete">
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });

  tbody.querySelectorAll('.edit').forEach(btn => {
  btn.addEventListener('click', () => {
    openModal('edit', btn.dataset.id);
  });
});

tbody.querySelectorAll('.delete').forEach(btn => {
  btn.addEventListener('click', () => {
    deleteAppointment(btn.dataset.id);
  });
});
}

function getFilteredAppointments() {
  return state.appointments.filter(apt => {
    const matchPatient = apt.patientName.toLowerCase().includes(state.filters.patientQuery);
    const matchDoctor = apt.doctorName.toLowerCase().includes(state.filters.doctorQuery);

    let matchDate = true;
    if (state.filters.dateFrom) {
      matchDate = apt.date >= state.filters.dateFrom;
    }
    if (state.filters.dateTo) {
      matchDate = matchDate && apt.date <= state.filters.dateTo;
    }

    return matchPatient && matchDoctor && matchDate;
  });
}

// ===== Calendar Rendering =====
function renderCalendar() {
  const { year, month } = state.calendar;
  document.getElementById("monthSelect").value = month;
  const grid = document.getElementById('calendarGrid');
  grid.innerHTML = '';

  // Set header and doctor name
 
  const monthYearElement = document.getElementById('calendarMonthYear');
  const today = new Date();
  monthYearElement.textContent = `${getMonthName(month)} ${state.calendar.day}, ${year}`;

  // Get the doctor with the earliest appointment date
  
  let doctorDisplay = 'Calendar';
  if (state.appointments.length > 0) {
    // Sort by date and get the first (earliest) appointment
    const sortedByDate = [...state.appointments].sort((a, b) => {
      return new Date(a.date) - new Date(b.date);
    });
    doctorDisplay = sortedByDate[0].doctorName;
  }
  document.getElementById('doctorNameDisplay').textContent = doctorDisplay;

  // Day headers
  const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  dayNames.forEach(day => {
    const header = document.createElement('div');
    header.classList.add('calendar-day-header');
    header.textContent = day;
    grid.appendChild(header);
  });

  // Get first day of month and number of days
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Previous month days (grayed out)
  for (let i = firstDay - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const dayElement = createDayElement(day, true, year, month - 1);
    grid.appendChild(dayElement);
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const dayElement = createDayElement(day, false, year, month);
    grid.appendChild(dayElement);
  }

  // Next month days (grayed out)
  const remainingCells = 42 - (firstDay + daysInMonth);
  for (let day = 1; day <= remainingCells; day++) {
    const dayElement = createDayElement(day, true, year, month + 1);
    grid.appendChild(dayElement);
  }
}

function createDayElement(day, isOtherMonth, year, month) {
  // Normalize month
  let normalizedMonth = month;
  let normalizedYear = year;
  if (normalizedMonth < 0) {
    normalizedMonth = 11;
    normalizedYear--;
  } else if (normalizedMonth > 11) {
    normalizedMonth = 0;
    normalizedYear++;
  }

  const dayElement = document.createElement('div');
  dayElement.classList.add('calendar-day');
  if (isOtherMonth) {
    dayElement.classList.add('other-month');
  }

  const dayNumber = document.createElement('div');
  dayNumber.classList.add('calendar-day-number');
  dayNumber.textContent = day;
  dayElement.appendChild(dayNumber);

  // Get appointments for this day
  const dateStr = formatDateForStorage(normalizedYear, normalizedMonth, day);
  const dayAppointments = state.appointments.filter(apt => apt.date === dateStr);

  const appointmentsDiv = document.createElement('div');
  appointmentsDiv.classList.add('calendar-appointments');

  dayAppointments.forEach(apt => {
    const block = document.createElement('div');
    block.classList.add('appointment-block');
    block.innerHTML = `

    //   <span class="appointment-block-text">${escapeHtml(apt.patientName)} (${formatTime(apt.time)})</span>
    //   <div class="appointment-block-actions">
    //     <button class="appointment-block-action edit" title="Edit" data-id="${apt.id}">
    //     <img src="images/pen-line.png" alt="Edit">
    //     </button>
    //     <button class="appointment-block-action delete" title="Delete" data-id="${apt.id}">
    //      <img src="images/trash-2.png" alt="Delete">
    //     </button>
    //     <button class="appointment-block-action file" title="Add Reason" data-id="${apt.id}">
    //       <img src="images/file-plus-corner.png" alt="Add Reason">
    //     </button>
    //   </div>
    // `;


//     appointmentsDiv.appendChild(block);

block.innerHTML = `
  <div class="appointment-details">

    <div class="appointment-row">
      <img src="images/person-running-solid-full.svg" alt="" class="appointment-icon">
      <span class="patient-name">${escapeHtml(apt.patientName)}
      <span class="appointment-status">(Arrived)</span>

      <span class="appointment-time">${formatTime(apt.time)}</span>
    </div>

  </div>

  <div class="appointment-block-actions">
    <button class="appointment-block-action edit" title="Edit" data-id="${apt.id}">
      <img src="images/pen-line.png" alt="Edit">
    </button>

    <button class="appointment-block-action delete" title="Delete" data-id="${apt.id}">
      <img src="images/trash-2.png" alt="Delete">
    </button>

    <button class="appointment-block-action file" title="Add Reason" data-id="${apt.id}">
      <img src="images/file-plus-corner.png" alt="Add Reason">
    </button>
  </div>
`;

appointmentsDiv.appendChild(block);
  });

  dayElement.appendChild(appointmentsDiv);

  // Edit button
appointmentsDiv.querySelectorAll('.edit').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    openModal('edit', btn.dataset.id);
  });
});

// File button

appointmentsDiv.querySelectorAll('.file').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();

    // Open the appointment in edit mode
    openModal('edit', btn.dataset.id);

    // Focus the Reason field so the user can type immediately
    setTimeout(() => {
      document.getElementById('reasonField').focus();
    }, 100);
  });
});

// Delete button
appointmentsDiv.querySelectorAll('.delete').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteAppointment(btn.dataset.id);
  });
});

dayElement.addEventListener("click", () => {
  state.calendar.day = day;
  renderCalendar();
});

return dayElement;
}

// ===== Modal Management =====
function openModal(mode, appointmentId = null) {
  const modal = document.getElementById('modalOverlay');
  const form = document.getElementById('appointmentForm');

  // Clear form and errors
  form.reset();
  clearFormErrors();

  if (mode === 'edit' && appointmentId) {
    state.editingId = appointmentId;
    const apt = state.appointments.find(a => a.id === appointmentId);
    if (apt) {
      document.getElementById('patientNameField').value = apt.patientName;
      document.getElementById('doctorNameField').value = apt.doctorName;
      document.getElementById('hospitalNameField').value = apt.hospitalName;
      document.getElementById('specialtyField').value = apt.specialty;
      document.getElementById('dateField').value = apt.date;
      document.getElementById('timeField').value = apt.time;
      document.getElementById('reasonField').value = apt.reason;
    }
  } else {
    state.editingId = null;
  }

  modal.classList.add('active');
  modal.style.display = 'flex';
}

function closeModal() {
  const modal = document.getElementById('modalOverlay');
  modal.classList.remove('active');
  modal.style.display = 'none';
  state.editingId = null;
}

function handleFormSubmit(e) {
  e.preventDefault();

  // Get form values
  const patientName = document.getElementById('patientNameField').value.trim();
  const doctorName = document.getElementById('doctorNameField').value.trim();
  const hospitalName = document.getElementById('hospitalNameField').value.trim();
  const specialty = document.getElementById('specialtyField').value.trim();
  const date = document.getElementById('dateField').value.trim();
  const time = document.getElementById('timeField').value.trim();
  const reason = document.getElementById('reasonField').value.trim();

  // Validate
  if (!validateForm(patientName, doctorName, hospitalName, specialty, date, time)) {
    return;
  }

  // Save appointment
  if (state.editingId) {
    // Update existing
    const idx = state.appointments.findIndex(a => a.id === state.editingId);
    if (idx !== -1) {
      state.appointments[idx] = {
        ...state.appointments[idx],
        patientName,
        doctorName,
        hospitalName,
        specialty,
        date,
        time,
        reason
      };
    }
  } else {
    // Create new
    state.appointments.push({
      id: generateId(),
      patientName,
      doctorName,
      hospitalName,
      specialty,
      date,
      time,
      reason
    });
  }

  saveAppointments();
  closeModal();
  renderView();
}

function validateForm(patientName, doctorName, hospitalName, specialty, date, time) {
  let isValid = true;
  const errors = {
    patientName: '',
    doctorName: '',
    hospitalName: '',
    specialty: '',
    date: '',
    time: ''
  };

  if (!patientName) {
    errors.patientName = 'Patient Name is required';
    isValid = false;
  }

  if (!doctorName) {
    errors.doctorName = 'Doctor Name is required';
    isValid = false;
  }

  if (!hospitalName) {
    errors.hospitalName = 'Hospital Name is required';
    isValid = false;
  }

  if (!specialty) {
    errors.specialty = 'Specialty is required';
    isValid = false;
  }

  if (!date) {
    errors.date = 'Date is required';
    isValid = false;
  }

  if (!time) {
    errors.time = 'Time is required';
    isValid = false;
  }

  if (!isValid) {
    displayFormErrors(errors);
  }

  return isValid;
}

function displayFormErrors(errors) {
  Object.entries(errors).forEach(([field, message]) => {
    const errorEl = document.getElementById(`${field}Error`);
    const inputEl = document.getElementById(`${field}Field`);

    if (message) {
      errorEl.textContent = message;
      errorEl.classList.add('show');
      inputEl.classList.add('error');
    }
  });

  // Focus first error field
  const firstErrorField = Object.keys(errors).find(field => errors[field]);
  if (firstErrorField) {
    document.getElementById(`${firstErrorField}Field`).focus();
  }
}

function clearFormErrors() {
  document.querySelectorAll('.error-message').forEach(el => {
    el.textContent = '';
    el.classList.remove('show');
  });

  document.querySelectorAll('.form-input').forEach(el => {
    el.classList.remove('error');
  });
}

// ===== Appointment Management =====
function deleteAppointment(appointmentId) {
  if (confirm('Are you sure you want to delete this appointment?')) {
    state.appointments = state.appointments.filter(apt => apt.id !== appointmentId);
    saveAppointments();
    renderView();
  }
}

// ===== Utility Functions =====
function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function getMonthName(monthIndex) {
  const months = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  return months[monthIndex];
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
}

function formatTime(timeStr) {
  if (!timeStr) return '';
  const [hours, minutes] = timeStr.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minutes} ${ampm}`;
}

function formatDateForStorage(year, month, day) {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// Start app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
