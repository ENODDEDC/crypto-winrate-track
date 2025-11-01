let trades = [];

// Update UI with current stats
function updateStats() {
  const wins = trades.filter(t => t.result === 'win').length;
  const losses = trades.filter(t => t.result === 'loss').length;
  const total = trades.length;
  const winRate = total > 0 ? ((wins / total) * 100).toFixed(1) : 0;
  
  document.getElementById('winRate').textContent = `${winRate}%`;
  document.getElementById('wins').textContent = wins;
  document.getElementById('losses').textContent = losses;
  document.getElementById('total').textContent = total;
}

// Load trades on startup
async function loadTrades() {
  const data = await window.electronAPI.getTrades();
  trades = data.trades || [];
  updateStats();
}

// Add trade
async function addTrade(result) {
  const data = await window.electronAPI.addTrade(result);
  trades = data.trades || [];
  updateStats();
  
  // Visual feedback
  const btn = result === 'win' ? document.getElementById('winBtn') : document.getElementById('lossBtn');
  btn.style.transform = 'scale(0.95)';
  setTimeout(() => {
    btn.style.transform = '';
  }, 100);
}

// Clear all trades
async function clearTrades() {
  if (confirm('Clear all trading history?')) {
    const data = await window.electronAPI.clearTrades();
    trades = data.trades || [];
    updateStats();
  }
}

// Toggle pin/sticky
let isPinned = false;
async function togglePin() {
  isPinned = !isPinned;
  await window.electronAPI.setAlwaysOnTop(isPinned);
  const pinBtn = document.getElementById('pinBtn');
  if (isPinned) {
    pinBtn.classList.add('active');
  } else {
    pinBtn.classList.remove('active');
  }
}

// Toggle auto-launch
let autoLaunch = false;
async function toggleAutoLaunch() {
  autoLaunch = !autoLaunch;
  await window.electronAPI.setAutoLaunch(autoLaunch);
  const autoLaunchBtn = document.getElementById('autoLaunchBtn');
  if (autoLaunch) {
    autoLaunchBtn.classList.add('active');
  } else {
    autoLaunchBtn.classList.remove('active');
  }
}

// Load initial states
async function loadInitialStates() {
  isPinned = await window.electronAPI.getAlwaysOnTop();
  autoLaunch = await window.electronAPI.getAutoLaunch();
  
  const pinBtn = document.getElementById('pinBtn');
  const autoLaunchBtn = document.getElementById('autoLaunchBtn');
  
  if (isPinned) {
    pinBtn.classList.add('active');
  }
  
  if (autoLaunch) {
    autoLaunchBtn.classList.add('active');
  }
}

// Calendar functionality
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
let isExpanded = false;

async function toggleCalendar() {
  isExpanded = !isExpanded;
  const mainPanel = document.getElementById('mainPanel');
  const calendarPanel = document.getElementById('calendarPanel');
  const btn = document.getElementById('showMoreBtn');
  
  if (isExpanded) {
    // Expand window and show calendar
    await window.electronAPI.resizeWindow(700, 600);
    mainPanel.style.display = 'none';
    calendarPanel.classList.add('expanded');
    btn.textContent = '←';
    btn.title = 'Back to main view';
    btn.classList.add('active');
    renderCalendar();
  } else {
    // Collapse window and show main panel
    await window.electronAPI.resizeWindow(320, 520);
    mainPanel.style.display = 'flex';
    calendarPanel.classList.remove('expanded');
    btn.textContent = '📅';
    btn.title = 'Show calendar view';
    btn.classList.remove('active');
  }
}

function getDailyStats(year, month, day) {
  const startOfDay = new Date(year, month, day, 0, 0, 0).getTime();
  const endOfDay = new Date(year, month, day, 23, 59, 59).getTime();
  
  const dayTrades = trades.filter(t => {
    return t.timestamp >= startOfDay && t.timestamp <= endOfDay;
  });
  
  const wins = dayTrades.filter(t => t.result === 'win').length;
  const total = dayTrades.length;
  const winRate = total > 0 ? ((wins / total) * 100).toFixed(0) : null;
  
  return { wins, total, winRate };
}

function renderCalendar() {
  const grid = document.getElementById('calendarGrid');
  const title = document.getElementById('calendarTitle');
  
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  
  title.textContent = `${monthNames[currentMonth]} ${currentYear}`;
  
  grid.innerHTML = '';
  
  // Day headers
  const dayHeaders = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  dayHeaders.forEach(day => {
    const header = document.createElement('div');
    header.className = 'calendar-day-header';
    header.textContent = day;
    grid.appendChild(header);
  });
  
  // Get first day of month and total days
  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const today = new Date();
  
  // Empty cells before first day
  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement('div');
    empty.className = 'calendar-day empty';
    grid.appendChild(empty);
  }
  
  // Days of month
  for (let day = 1; day <= daysInMonth; day++) {
    const dayCell = document.createElement('div');
    dayCell.className = 'calendar-day';
    
    const stats = getDailyStats(currentYear, currentMonth, day);
    
    const dayNumber = document.createElement('div');
    dayNumber.className = 'day-number';
    dayNumber.textContent = day;
    dayCell.appendChild(dayNumber);
    
    if (stats.winRate !== null) {
      const winRate = document.createElement('div');
      winRate.className = 'day-winrate';
      winRate.textContent = `${stats.winRate}%`;
      dayCell.appendChild(winRate);
      
      // Color code based on win rate
      if (stats.winRate >= 60) {
        dayCell.classList.add('high-winrate');
      } else if (stats.winRate >= 40) {
        dayCell.classList.add('medium-winrate');
      } else {
        dayCell.classList.add('low-winrate');
      }
    }
    
    // Highlight today
    if (day === today.getDate() && 
        currentMonth === today.getMonth() && 
        currentYear === today.getFullYear()) {
      dayCell.classList.add('today');
    }
    
    grid.appendChild(dayCell);
  }
}

function changeMonth(delta) {
  currentMonth += delta;
  if (currentMonth > 11) {
    currentMonth = 0;
    currentYear++;
  } else if (currentMonth < 0) {
    currentMonth = 11;
    currentYear--;
  }
  renderCalendar();
}

// Event listeners
document.getElementById('winBtn').addEventListener('click', () => addTrade('win'));
document.getElementById('lossBtn').addEventListener('click', () => addTrade('loss'));
document.getElementById('clearBtn').addEventListener('click', clearTrades);
document.getElementById('pinBtn').addEventListener('click', togglePin);
document.getElementById('autoLaunchBtn').addEventListener('click', toggleAutoLaunch);
document.getElementById('showMoreBtn').addEventListener('click', toggleCalendar);
document.getElementById('prevMonth').addEventListener('click', () => changeMonth(-1));
document.getElementById('nextMonth').addEventListener('click', () => changeMonth(1));
document.getElementById('closeBtn').addEventListener('click', () => window.electronAPI.closeApp());
document.getElementById('minimizeBtn').addEventListener('click', () => window.electronAPI.minimizeApp());

// Initialize
loadTrades();
loadInitialStates();
