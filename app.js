// =====================================================
//  MY PLANNER - app.js
//  Everything the page *does* lives in this file.
// =====================================================


// =====================================================
//  SAVING AND LOADING (localStorage)
//  localStorage is a small storage box inside your browser.
//  It can only hold text, so we turn our lists into text
//  with JSON.stringify, and back into lists with JSON.parse.
// =====================================================

function loadList(name, startingList) {
    const saved = localStorage.getItem(name);
    // If nothing has been saved yet, use the starting list (or an empty one)
    return saved ? JSON.parse(saved) : (startingList || []);
}

function saveList(name, list) {
    localStorage.setItem(name, JSON.stringify(list));
}

// A simple way to give each new thing its own unique id number
function makeId() {
    return Date.now() + Math.floor(Math.random() * 1000);
}

// The event types you start with. You can change them in Settings.
const DEFAULT_TYPES = [
    { id: 1, name: "Class", color: "#3b82f6" },
    { id: 2, name: "Cheer", color: "#e0457b" },
    { id: 3, name: "Clubs", color: "#8e6bd8" },
    { id: 4, name: "Other", color: "#6b7280" }
];

// Our data. (The names "todos" and "goals" are kept so nothing
// you already saved gets lost.)
// A daily task looks like     { text: "Buy milk", done: false }
// A project/exam looks like   { title: "Chem exam", start: "2026-12-07", date: "2026-12-18" }
//    (start = the day you added it, date = the due date)
// An event looks like         { id: 123, date: "2026-12-08", title: "Bio", start: "09:00", end: "10:15", typeId: 1,
//                               repeat: "weekly", days: [1, 3], until: "2027-05-30", skip: ["2026-12-25"] }
//    repeat = "none", "daily", "weekly" or "monthly"
//    days   = which weekdays for "weekly" (0 = Sunday ... 6 = Saturday)
//    until  = last day it repeats ("" = forever)
//    skip   = single days you deleted from a repeating event
// A category looks like       { id: 1, name: "Class", color: "#3b82f6" }
let todos = loadList("todos");
let goals = loadList("goals");
let events = loadList("events");
let types = loadList("types", DEFAULT_TYPES);


// =====================================================
//  DATE HELPERS (used by several parts below)
// =====================================================

const today = new Date();

// Make a date into "YYYY-MM-DD" text, the same shape the date inputs use,
// so we can compare dates easily.
// Note: JavaScript counts months from 0 (January = 0, December = 11).
function toDateText(year, month, day) {
    const mm = String(month + 1).padStart(2, "0"); // 3 -> "04"
    const dd = String(day).padStart(2, "0");       // 7 -> "07"
    return year + "-" + mm + "-" + dd;
}

const todayText = toDateText(today.getFullYear(), today.getMonth(), today.getDate());

// Turn "2026-12-31" into something friendlier like "31 Dec 2026"
function prettyDate(dateText, options) {
    // Adding "T00:00" makes the browser read it as local time, not UTC
    const date = new Date(dateText + "T00:00");
    return date.toLocaleDateString(undefined, options || { day: "numeric", month: "short", year: "numeric" });
}

// How many days from one date to another? (negative = the second is earlier)
function daysBetween(fromText, toText) {
    const from = new Date(fromText + "T00:00");
    const to = new Date(toText + "T00:00");
    const oneDay = 24 * 60 * 60 * 1000; // milliseconds in a day
    return Math.round((to - from) / oneDay);
}

// How many days from today until a date? (negative = in the past)
function daysUntil(dateText) {
    return daysBetween(todayText, dateText);
}

// Find a type by its id. If it was deleted, fall back to plain grey.
function findType(typeId) {
    const found = types.find(function (t) { return t.id === typeId; });
    return found || { id: 0, name: "No category", color: "#9ca3af" };
}

// Show an event's times, e.g. "09:00–10:15", "09:00" or "" (no time)
function eventTimes(ev) {
    if (ev.start && ev.end) {
        return ev.start + "–" + ev.end;
    }
    return ev.start || "";
}

// ----- Updating things saved by an older version of this planner -----
// Older projects/exams had no "start" day, so we count from today.
goals.forEach(function (goal) {
    if (!goal.start) {
        goal.start = todayText;
    }
});
saveList("goals", goals);

// Older events had one "time". That becomes the start time.
events.forEach(function (ev) {
    if (ev.time && !ev.start) {
        ev.start = ev.time;
    }
});
saveList("events", events);


// =====================================================
//  SWITCHING BETWEEN SECTIONS
// =====================================================

const navButtons = document.querySelectorAll(".nav-btn");
const pages = document.querySelectorAll(".page");

navButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        // Which section does this button want? (from data-section="...")
        const sectionId = button.dataset.section;

        // Remove "active" from every button and every section...
        navButtons.forEach(function (b) { b.classList.remove("active"); });
        pages.forEach(function (p) { p.classList.remove("active"); });

        // ...then add it back only to the clicked button and its section.
        button.classList.add("active");
        document.getElementById(sectionId).classList.add("active");
    });
});


// =====================================================
//  DAILY TASKS
// =====================================================

const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoList = document.getElementById("todo-list");

// Draw the whole list on the page from the "todos" array
function showTodos() {
    todoList.innerHTML = ""; // clear what's there first

    todos.forEach(function (todo, index) {
        // Build: <li> [checkbox] <span>text</span> [Delete] </li>
        const li = document.createElement("li");
        if (todo.done) {
            li.classList.add("done");
        }

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = todo.done;
        checkbox.addEventListener("change", function () {
            todo.done = checkbox.checked; // remember ticked / unticked
            saveList("todos", todos);
            showTodos();
        });

        const span = document.createElement("span");
        span.textContent = todo.text; // textContent is safe: it never runs code

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-btn";
        deleteBtn.addEventListener("click", function () {
            todos.splice(index, 1); // remove 1 item at this position
            saveList("todos", todos);
            showTodos();
        });

        li.appendChild(checkbox);
        li.appendChild(span);
        li.appendChild(deleteBtn);
        todoList.appendChild(li);
    });
}

// When you press Add (or Enter in the text box)
todoForm.addEventListener("submit", function (event) {
    event.preventDefault(); // stop the form from reloading the page

    const text = todoInput.value.trim(); // trim removes extra spaces
    if (text === "") {
        return; // don't add empty tasks
    }

    todos.push({ text: text, done: false });
    saveList("todos", todos);
    todoInput.value = ""; // empty the box ready for the next one
    showTodos();
});


// =====================================================
//  PROJECTS & EXAMS
//  Each one has a title, a due date, a countdown badge, and a
//  countdown bar that fills in one box for each day that passes.
//  The bar is green, turns yellow when 3 days or less are left,
//  and red once the due date has passed.
// =====================================================

const goalForm = document.getElementById("goal-form");
const goalTitleInput = document.getElementById("goal-title");
const goalDateInput = document.getElementById("goal-date");
const goalList = document.getElementById("goal-list");

// The most boxes a bar can have, so long projects still fit on screen.
// If a project is longer than this, each box stands for a few days.
const MAX_BOXES = 60;

// Is this project "ok" (green), "warning" (yellow) or "late" (red)?
function urgency(goal) {
    const days = daysUntil(goal.date);
    if (days < 0) {
        return "late";
    }
    if (days <= 3) {
        return "warning";
    }
    return "ok";
}

// Work out the countdown words, e.g. "12 days left"
function countdownText(goal) {
    const days = daysUntil(goal.date);
    if (days < 0) {
        const late = -days;
        return late + (late === 1 ? " day" : " days") + " overdue";
    }
    if (days === 0) {
        return "Due today!";
    }
    if (days === 1) {
        return "1 day left";
    }
    return days + " days left";
}

// Build the countdown bar for one project
function makeCountdownBar(goal) {
    const bar = document.createElement("div");
    // e.g. class="progress-blocks warning" so the CSS can colour it
    bar.className = "progress-blocks " + urgency(goal);

    // Total days from the day you added it to the due date (at least 1)
    const totalDays = Math.max(1, daysBetween(goal.start, goal.date));
    // Days that have already gone by (can't be less than 0)
    const daysPassed = Math.max(0, daysBetween(goal.start, todayText));

    // Usually 1 box = 1 day. For very long projects, 1 box = a few days.
    const daysPerBox = Math.ceil(totalDays / MAX_BOXES);
    const boxCount = Math.ceil(totalDays / daysPerBox);
    const filledCount = Math.min(boxCount, Math.floor(daysPassed / daysPerBox));

    for (let i = 1; i <= boxCount; i++) {
        const box = document.createElement("div");
        box.className = "block";
        if (i <= filledCount) {
            box.classList.add("filled");
        }
        bar.appendChild(box);
    }
    return bar;
}

function showGoals() {
    goalList.innerHTML = "";

    // Show the closest due date first. slice() makes a copy so we
    // don't change the saved order.
    const sorted = goals.slice().sort(function (a, b) {
        return a.date.localeCompare(b.date);
    });

    sorted.forEach(function (goal) {
        // The outer box for this project
        const card = document.createElement("div");
        card.className = "goal-card";

        // Top row: title on the left, date on the right
        const top = document.createElement("div");
        top.className = "goal-top";

        const title = document.createElement("strong");
        title.textContent = goal.title;

        const date = document.createElement("span");
        date.className = "goal-date";
        date.textContent = "Due " + prettyDate(goal.date);

        top.appendChild(title);
        top.appendChild(date);

        // The countdown badge, coloured to match the bar
        const badge = document.createElement("span");
        const level = urgency(goal);
        badge.className = "countdown " + (level === "late" ? "overdue" : level === "warning" ? "soon" : "ok");
        badge.textContent = countdownText(goal);

        // Bottom row: when it was added on the left, Delete on the right
        const controls = document.createElement("div");
        controls.className = "goal-controls";

        const added = document.createElement("span");
        added.textContent = "Added " + prettyDate(goal.start);

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-btn";
        deleteBtn.addEventListener("click", function () {
            // Remove this exact project from the real (unsorted) list
            goals.splice(goals.indexOf(goal), 1);
            saveList("goals", goals);
            showGoals();
            showCalendar(); // the due date should vanish from the calendar too
        });

        controls.appendChild(added);
        controls.appendChild(deleteBtn);

        card.appendChild(top);
        card.appendChild(badge);
        card.appendChild(makeCountdownBar(goal));
        card.appendChild(controls);
        goalList.appendChild(card);
    });
}

goalForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const title = goalTitleInput.value.trim();
    const date = goalDateInput.value; // looks like "2026-12-31"
    if (title === "" || date === "") {
        return;
    }

    // start = today, so the countdown bar begins empty
    goals.push({ title: title, start: todayText, date: date });
    saveList("goals", goals);
    goalTitleInput.value = "";
    goalDateInput.value = "";
    showGoals();
    showCalendar(); // so the new deadline appears on the calendar
});


// =====================================================
//  CALENDAR (drawn by hand, no library needed)
// =====================================================

const monthTitle = document.getElementById("month-title");
const calendarDays = document.getElementById("calendar-days");
const typeLegend = document.getElementById("type-legend");

// Which month we're looking at. Start on the current month.
let viewYear = today.getFullYear();
let viewMonth = today.getMonth();

// Does this event happen on this date? Handles repeating events.
// (Dates written as "YYYY-MM-DD" text can be compared with < and >.)
function happensOn(ev, dateText) {
    const repeat = ev.repeat || "none";

    if (repeat === "none") {
        return ev.date === dateText;
    }
    // A repeating event never shows before its first day...
    if (dateText < ev.date) {
        return false;
    }
    // ...or after its "until" day...
    if (ev.until && dateText > ev.until) {
        return false;
    }
    // ...or on a day you deleted just that one repeat.
    if (ev.skip && ev.skip.includes(dateText)) {
        return false;
    }

    const date = new Date(dateText + "T00:00");
    const firstDate = new Date(ev.date + "T00:00");

    if (repeat === "daily") {
        return true;
    }
    if (repeat === "weekly") {
        // getDay() gives 0 = Sunday ... 6 = Saturday
        return ev.days.includes(date.getDay());
    }
    if (repeat === "monthly") {
        // Same day number each month, e.g. every 15th
        return date.getDate() === firstDate.getDate();
    }
    return false;
}

// Describe how an event repeats, e.g. "every Mon, Wed"
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function repeatText(ev) {
    if (ev.repeat === "daily") {
        return "every day";
    }
    if (ev.repeat === "weekly") {
        return "every " + ev.days.map(function (d) { return DAY_NAMES[d]; }).join(", ");
    }
    if (ev.repeat === "monthly") {
        return "every month on the " + new Date(ev.date + "T00:00").getDate() + daySuffix(new Date(ev.date + "T00:00").getDate());
    }
    return "";
}

// 1 -> "st", 2 -> "nd", 3 -> "rd", 4 -> "th", 11 -> "th", 21 -> "st" ...
function daySuffix(n) {
    if (n >= 11 && n <= 13) {
        return "th";
    }
    if (n % 10 === 1) { return "st"; }
    if (n % 10 === 2) { return "nd"; }
    if (n % 10 === 3) { return "rd"; }
    return "th";
}

// Get all events on one date, sorted by start time (events with no time go first)
function eventsOn(dateText) {
    return events
        .filter(function (e) { return happensOn(e, dateText); })
        .sort(function (a, b) { return (a.start || "").localeCompare(b.start || ""); });
}

function showCalendar() {
    calendarDays.innerHTML = "";

    // Heading, e.g. "December 2026"
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    monthTitle.textContent = firstOfMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });

    // What weekday does the 1st fall on? (0 = Sunday ... 6 = Saturday)
    const startWeekday = firstOfMonth.getDay();

    // How many days in this month? Day 0 of NEXT month = last day of this month.
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    // 1) Blank squares so the 1st lines up under the right weekday
    for (let i = 0; i < startWeekday; i++) {
        const empty = document.createElement("div");
        empty.className = "day empty";
        calendarDays.appendChild(empty);
    }

    // 2) One square per day
    for (let day = 1; day <= daysInMonth; day++) {
        const cell = document.createElement("div");
        cell.className = "day";
        cell.textContent = day;

        const cellText = toDateText(viewYear, viewMonth, day);

        if (cellText === todayText) {
            cell.classList.add("today");
        }

        // Coloured labels for each event on this day
        eventsOn(cellText).forEach(function (ev) {
            const type = findType(ev.typeId);
            const label = document.createElement("span");
            label.className = "day-item";
            label.style.background = categoryColor(type);
            // A ↻ symbol in front of repeating events
            label.textContent = (ev.repeat && ev.repeat !== "none" ? "↻ " : "") + ev.title;
            label.title = (eventTimes(ev) ? eventTimes(ev) + " " : "") + ev.title + " (" + type.name + ")";
            cell.appendChild(label);
        });

        // Dashed labels for any project or exam due on this day
        goals.forEach(function (goal) {
            if (goal.date === cellText) {
                const label = document.createElement("span");
                label.className = "day-item deadline";
                label.textContent = "Due: " + goal.title;
                label.title = goal.title + " (" + countdownText(goal) + ")";
                cell.appendChild(label);
            }
        });

        // Clicking the day opens the pop-up for that date
        cell.addEventListener("click", function () {
            openDayModal(cellText);
        });

        calendarDays.appendChild(cell);
    }

    showLegend();
}

// The colour key under the calendar
function showLegend() {
    typeLegend.innerHTML = "";
    types.forEach(function (type) {
        const item = document.createElement("span");
        const dot = document.createElement("span");
        dot.className = "dot";
        dot.style.background = categoryColor(type);
        item.appendChild(dot);
        item.appendChild(document.createTextNode(type.name));
        typeLegend.appendChild(item);
    });
}

document.getElementById("prev-month").addEventListener("click", function () {
    viewMonth = viewMonth - 1;
    if (viewMonth < 0) {   // went back past January
        viewMonth = 11;
        viewYear = viewYear - 1;
    }
    showCalendar();
});

document.getElementById("next-month").addEventListener("click", function () {
    viewMonth = viewMonth + 1;
    if (viewMonth > 11) {  // went forward past December
        viewMonth = 0;
        viewYear = viewYear + 1;
    }
    showCalendar();
});


// =====================================================
//  POP-UP WINDOW FOR ONE DAY (the "modal")
// =====================================================

const dayModal = document.getElementById("day-modal");
const modalTitle = document.getElementById("modal-title");
const modalEvents = document.getElementById("modal-events");
const eventForm = document.getElementById("event-form");
const eventTitleInput = document.getElementById("event-title");
const eventStartInput = document.getElementById("event-start");
const eventEndInput = document.getElementById("event-end");
const eventTypeSelect = document.getElementById("event-type");
const eventRepeatSelect = document.getElementById("event-repeat");
const repeatDaysBox = document.getElementById("repeat-days");
const repeatDayChecks = repeatDaysBox.querySelectorAll("input[type=checkbox]");
const repeatUntilRow = document.getElementById("repeat-until-row");
const eventUntilInput = document.getElementById("event-until");

// Show or hide the repeat options to match the "Repeats" menu
function updateRepeatOptions() {
    const repeat = eventRepeatSelect.value;
    // Weekday boxes only make sense for "Every week"
    repeatDaysBox.classList.toggle("hidden", repeat !== "weekly");
    // "Until" only makes sense if it repeats at all
    repeatUntilRow.classList.toggle("hidden", repeat === "none");
}

eventRepeatSelect.addEventListener("change", updateRepeatOptions);

// Untick every weekday, then tick the weekday of the day you clicked
function resetRepeatOptions() {
    eventRepeatSelect.value = "none";
    eventUntilInput.value = "";
    const weekday = new Date(modalDate + "T00:00").getDay();
    repeatDayChecks.forEach(function (box) {
        box.checked = Number(box.value) === weekday;
    });
    updateRepeatOptions();
}

// Remembers which date the pop-up is showing
let modalDate = null;

function openDayModal(dateText) {
    modalDate = dateText;
    modalTitle.textContent = prettyDate(dateText, { weekday: "long", day: "numeric", month: "long" });
    fillTypeDropdown();
    resetRepeatOptions();
    showModalEvents();
    dayModal.classList.remove("hidden"); // show it
    eventTitleInput.focus();             // put the cursor in the text box
}

function closeDayModal() {
    dayModal.classList.add("hidden");    // hide it
    eventTitleInput.value = "";
    eventStartInput.value = "";
    eventEndInput.value = "";
}

// Put the event types into the dropdown menu
function fillTypeDropdown() {
    eventTypeSelect.innerHTML = "";
    types.forEach(function (type) {
        const option = document.createElement("option");
        option.value = type.id;
        option.textContent = type.name;
        eventTypeSelect.appendChild(option);
    });
}

// List the events already on this day, each with a Delete button
function showModalEvents() {
    modalEvents.innerHTML = "";
    const dayEvents = eventsOn(modalDate);

    if (dayEvents.length === 0) {
        const li = document.createElement("li");
        li.className = "hint";
        li.textContent = "Nothing planned yet.";
        modalEvents.appendChild(li);
    }

    dayEvents.forEach(function (ev) {
        const type = findType(ev.typeId);
        const li = document.createElement("li");

        const dot = document.createElement("span");
        dot.className = "dot";
        dot.style.background = categoryColor(type);

        const text = document.createElement("span");
        text.className = "event-text";
        text.textContent = (eventTimes(ev) ? eventTimes(ev) + "  " : "") + ev.title + "  ·  " + type.name;
        if (ev.repeat && ev.repeat !== "none") {
            text.textContent += "  ·  ↻ " + repeatText(ev);
        }

        li.appendChild(dot);
        li.appendChild(text);

        // Deletes the whole event (every repeat, if it repeats)
        function deleteAll() {
            events = events.filter(function (e) { return e.id !== ev.id; });
            saveList("events", events);
            showModalEvents();
            showCalendar();
        }

        if (ev.repeat && ev.repeat !== "none") {
            // Repeating events get two buttons: just this day, or all of them
            const thisDayBtn = document.createElement("button");
            thisDayBtn.textContent = "Delete this day";
            thisDayBtn.className = "delete-btn small";
            thisDayBtn.addEventListener("click", function () {
                ev.skip = ev.skip || [];
                ev.skip.push(modalDate); // remember to skip this one day
                saveList("events", events);
                showModalEvents();
                showCalendar();
            });

            const allBtn = document.createElement("button");
            allBtn.textContent = "Delete all";
            allBtn.className = "delete-btn small";
            allBtn.addEventListener("click", function () {
                if (confirm("Delete every repeat of \"" + ev.title + "\"?")) {
                    deleteAll();
                }
            });

            li.appendChild(thisDayBtn);
            li.appendChild(allBtn);
        } else {
            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.className = "delete-btn";
            deleteBtn.addEventListener("click", deleteAll);
            li.appendChild(deleteBtn);
        }

        modalEvents.appendChild(li);
    });
}

eventForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const title = eventTitleInput.value.trim();
    if (title === "") {
        return;
    }

    const start = eventStartInput.value; // "" if left empty
    const end = eventEndInput.value;
    // "09:00" < "10:15" works because the times are written the same way
    if (start && end && end < start) {
        alert("The end time is before the start time.");
        return;
    }

    // Which weekdays are ticked? Turn the ticked boxes into numbers like [1, 3]
    const repeat = eventRepeatSelect.value;
    const days = [];
    repeatDayChecks.forEach(function (box) {
        if (box.checked) {
            days.push(Number(box.value));
        }
    });
    if (repeat === "weekly" && days.length === 0) {
        alert("Tick at least one day of the week for it to repeat on.");
        return;
    }
    const until = eventUntilInput.value; // "" means it repeats forever
    if (until && until < modalDate) {
        alert("The \"until\" date is before the event starts.");
        return;
    }

    events.push({
        id: makeId(),
        date: modalDate,           // the first day it happens
        title: title,
        start: start,
        end: end,
        typeId: Number(eventTypeSelect.value),    // dropdown values are text, so turn into a number
        repeat: repeat,
        days: days,
        until: until,
        skip: []
    });
    saveList("events", events);

    // Clear the boxes but keep the same type picked, handy for adding several
    eventTitleInput.value = "";
    eventStartInput.value = "";
    eventEndInput.value = "";
    resetRepeatOptions();
    eventTitleInput.focus();

    showModalEvents();
    showCalendar();
});

// Three ways to close the pop-up: the × button, clicking the dark
// area outside the box, or pressing the Escape key.
document.getElementById("modal-close").addEventListener("click", closeDayModal);

dayModal.addEventListener("click", function (event) {
    if (event.target === dayModal) { // only the dark area, not the box itself
        closeDayModal();
    }
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        closeDayModal();
    }
});


// =====================================================
//  CATEGORIES PAGE (classes, clubs, anything: names + colours)
// =====================================================

const typeList = document.getElementById("type-list");
const typeForm = document.getElementById("type-form");
const typeNameInput = document.getElementById("type-name");
const typeColorInput = document.getElementById("type-color");

function showTypes() {
    typeList.innerHTML = "";

    // Show the hint and fade the new-category colour picker if the theme is choosing colours
    document.getElementById("type-color-hint").classList.toggle("hidden", !useThemeShades());
    typeColorInput.disabled = useThemeShades();

    types.forEach(function (type) {
        const li = document.createElement("li");

        // A colour picker so you can change the colour any time
        const colorPicker = document.createElement("input");
        colorPicker.type = "color";
        colorPicker.value = categoryColor(type);
        // While the theme picks the colours, you can't change them here
        colorPicker.disabled = useThemeShades();
        colorPicker.addEventListener("input", function () {
            type.color = colorPicker.value;
            saveList("types", types);
            showCalendar(); // recolour the calendar straight away
        });

        const name = document.createElement("span");
        name.className = "type-name";
        name.textContent = type.name;

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-btn";
        deleteBtn.addEventListener("click", function () {
            if (!confirm("Delete the category \"" + type.name + "\"? Its events will turn grey.")) {
                return;
            }
            types = types.filter(function (t) { return t.id !== type.id; });
            saveList("types", types);
            showTypes();
            showCalendar();
        });

        li.appendChild(colorPicker);
        li.appendChild(name);
        li.appendChild(deleteBtn);
        typeList.appendChild(li);
    });
}

typeForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = typeNameInput.value.trim();
    if (name === "") {
        return;
    }

    types.push({ id: makeId(), name: name, color: typeColorInput.value });
    saveList("types", types);
    typeNameInput.value = "";
    showTypes();
    showCalendar();
});


// =====================================================
//  SETTINGS: COLOUR THEMES
//  The colours for each theme live in style.css.
//  Here we just put data-theme="..." on the <body> and save the choice.
// =====================================================

// Each theme has a main colour (for its button) and a list of shades.
// Category 1 gets the 1st shade, category 2 the 2nd, and so on.
// If you have more categories than shades, it starts again from the 1st.
const THEMES = [
    { id: "blue", name: "blue", color: "#4a6cf7",
      shades: ["#4a6cf7", "#1e3fa8", "#3b82f6", "#2c4fd6", "#5a8dee", "#163a8a"] },
    { id: "pink", name: "pink", color: "#e0457b",
      shades: ["#e0457b", "#9c1b4f", "#c2185b", "#f0628f", "#7a1240", "#d4628f"] },
    { id: "lavender", name: "lavender", color: "#8e6bd8",
      shades: ["#8e6bd8", "#5b3fa8", "#a77fe8", "#6d4fc2", "#432c85", "#9a7ad0"] },
    { id: "green", name: "green", color: "#2f8f5b",
      shades: ["#2f8f5b", "#1b5e3a", "#4caf7a", "#237045", "#5c9e6e", "#144a2d"] },
    { id: "night", name: "night", color: "#20232e",
      shades: ["#5f80e8", "#8a6fe0", "#4a68c9", "#7c9cff", "#6b5bc4", "#3f5bb5"] }
];

// Is the "Colour my categories in shades of the theme" box ticked?
// (It starts ticked. We only save "off" when you untick it.)
function useThemeShades() {
    return localStorage.getItem("themeShades") !== "off";
}

// The colour to show for a category
function categoryColor(type) {
    // Deleted categories stay grey
    if (type.id === 0 || !useThemeShades()) {
        return type.color; // the colour you picked yourself
    }
    const themeId = localStorage.getItem("theme") || "classic";
    const theme = THEMES.find(function (t) { return t.id === themeId; }) || THEMES[0];
    const position = types.indexOf(type);                     // 0 for the 1st category, 1 for the 2nd...
    return theme.shades[position % theme.shades.length];       // % wraps back to the start
}

const themeShadesToggle = document.getElementById("theme-shades-toggle");
themeShadesToggle.checked = useThemeShades();
themeShadesToggle.addEventListener("change", function () {
    localStorage.setItem("themeShades", themeShadesToggle.checked ? "on" : "off");
    showCalendar(); // recolour everything
    showTypes();
});

const themeChoices = document.getElementById("theme-choices");

function applyTheme(themeId) {
    document.body.dataset.theme = themeId; // sets data-theme="pink" etc.
    localStorage.setItem("theme", themeId);
    showThemeButtons();
    showCalendar(); // so the categories switch to the new theme's shades
    showTypes();
}

function showThemeButtons() {
    themeChoices.innerHTML = "";
    const current = localStorage.getItem("theme") || "classic";

    THEMES.forEach(function (theme) {
        const btn = document.createElement("button");
        btn.className = "theme-btn";
        btn.textContent = theme.name;
        btn.style.background = theme.color; // each button shows its own colour
        if (theme.id === current) {
            btn.classList.add("chosen");
        }
        btn.addEventListener("click", function () {
            applyTheme(theme.id);
        });
        themeChoices.appendChild(btn);
    });
}


// =====================================================
//  WELCOME POP-UP AND YOUR NAME
//  The first time the page opens there's no name saved, so we show
//  the welcome pop-up. Once you type your name it's saved in
//  localStorage, so the pop-up never shows again.
// =====================================================

const plannerTitle = document.getElementById("planner-title");
const welcomeModal = document.getElementById("welcome-modal");
const welcomeForm = document.getElementById("welcome-form");
const welcomeNameInput = document.getElementById("welcome-name");
const renameForm = document.getElementById("rename-form");
const renameInput = document.getElementById("rename-input");

// Put the name in the big heading, e.g. "Kate's Planner"
function showName() {
    const name = localStorage.getItem("userName");
    if (name) {
        plannerTitle.textContent = name + "'s planner";
        document.title = name + "'s planner"; // the browser tab too
        renameInput.value = name;
    }
}

// When you type your name in the welcome pop-up and press the button
welcomeForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const name = welcomeNameInput.value.trim();
    if (name === "") {
        return;
    }
    localStorage.setItem("userName", name); // remember it for next time
    welcomeModal.classList.add("hidden");   // close the pop-up
    showName();
});

// Changing your name later, from the Settings tab
renameForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const name = renameInput.value.trim();
    if (name === "") {
        return;
    }
    localStorage.setItem("userName", name);
    showName();
});

// Is this the first visit? (no name saved yet)
if (!localStorage.getItem("userName")) {
    welcomeModal.classList.remove("hidden"); // show the welcome pop-up
    welcomeNameInput.focus();
} else {
    showName();
}


// =====================================================
//  START UP: draw everything once when the page opens
// =====================================================
applyTheme(localStorage.getItem("theme") || "classic");
showTodos();
showGoals();
showCalendar();
showTypes();
